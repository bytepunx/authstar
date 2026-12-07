import { gunzipSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Behavior tier for `createSignetStripeConfigStore` (ADR 0103 / Story 009):
// verifies the dial re-point from ADR 0052's admin-bearer-token
// `gitOpsClient({ token, plaintext: true })` to ADR 0103's SPIFFE-mTLS
// `dialWorkloadGitOps({ address, trustDomain })` -- keep's own workload SVID
// authenticates the GitOps write directly, no token, no `CreatePolicy`
// grant, since keep only ever writes its own bundle. This module previously
// had no dedicated test coverage of its own (`stripe-config.spec.ts` only
// exercises the fake in-memory store `test-app.ts` wires in its place); this
// file is new, added as part of Story 009's client-library re-point.
//
// `@bytepunx/signet-client` is mocked at the module boundary -- there is no
// DI seam inside `createSignetStripeConfigStore` itself for the dialed
// GitOpsServiceClient (unlike `StripeConfigStore`, which *is* the seam
// higher-level code tests against, per that file's own top comment), so a
// fake `GitOpsServiceClient` bound to the mocked `dialWorkloadGitOps` return
// value is the only way to exercise this module's own push logic in
// isolation.

const getSopsPublicKey = vi.fn()
const syncBundleWrite = vi.fn()
const syncBundleEnd = vi.fn()
let syncBundleCallback: ((err: Error | null, response: { errors: string[] }) => void) | undefined
const syncBundle = vi.fn((callback: (err: Error | null, response: { errors: string[] }) => void) => {
  syncBundleCallback = callback
  return { write: syncBundleWrite, end: syncBundleEnd }
})
const close = vi.fn()

const dialWorkloadGitOps = vi.fn(async () => ({
  client: { getSopsPublicKey, syncBundle } as never,
  close,
}))

const encryptForSecret = vi.fn(async (publicKey: string, value: string | Uint8Array) => Buffer.from(`sops(${publicKey}:${value})`, 'utf8'))

vi.mock('@bytepunx/signet-client', () => ({
  dialWorkloadGitOps: (...args: unknown[]) => dialWorkloadGitOps(...(args as [])),
  encryptForSecret: (...args: [string, string | Uint8Array]) => encryptForSecret(...args),
}))

// Imported after the mock is registered (vi.mock is hoisted above imports by
// vitest regardless of statement order, but kept below for readability).
const { createSignetStripeConfigStore } = await import('../../src/lib/signet-stripe-config-store.js')

function resolveSyncBundleSuccess(): void {
  syncBundleCallback?.(null, { errors: [] })
}

// The tar entry names of every archive the store wrote to syncBundle, one
// list per push, in order: each `data` chunk is a gzipped USTAR archive of
// 512-byte headers, each followed by its padded body, then two zero blocks.
// A header's name is bytes 0..100, NUL-padded; its size is octal at 124..136.
function tarEntryNames(archive: Buffer): string[] {
  const tar = gunzipSync(archive)
  const names: string[] = []
  let offset = 0
  while (offset + 512 <= tar.length && tar[offset] !== 0) {
    const header = tar.subarray(offset, offset + 512)
    names.push(header.subarray(0, 100).toString('utf8').replace(/\0+$/, ''))
    const size = parseInt(header.subarray(124, 136).toString('utf8').replace(/\0.*$/, '').trim(), 8)
    offset += 512 + Math.ceil(size / 512) * 512
  }
  return names
}

function pushedArchives(): string[][] {
  return syncBundleWrite.mock.calls
    .map((call) => call[0] as { data?: Buffer })
    .filter((chunk) => chunk.data !== undefined)
    .map((chunk) => tarEntryNames(chunk.data as Buffer))
}

function pushedPaths(): string[] {
  return pushedArchives().flat()
}

describe('createSignetStripeConfigStore', () => {
  beforeEach(() => {
    getSopsPublicKey.mockReset()
    getSopsPublicKey.mockImplementation((_req: unknown, callback: (err: Error | null, response: { publicKey: string }) => void) => {
      callback(null, { publicKey: 'age1testkey' })
    })
    syncBundleWrite.mockClear()
    syncBundleEnd.mockClear()
    syncBundleCallback = undefined
    syncBundle.mockClear()
    close.mockClear()
    dialWorkloadGitOps.mockClear()
    encryptForSecret.mockClear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('dials nothing when the store is created, I-0077', async () => {
    await createSignetStripeConfigStore({
      address: 'signet.internal:8443',
      trustDomain: 'authstar.example',
      namespace: 'authstar',
      service: 'keep',
      initialSecrets: {},
    })

    expect(dialWorkloadGitOps).not.toHaveBeenCalled()
  })

  it('a push dials via dialWorkloadGitOps with address and trustDomain -- no token field, ADR 0103', async () => {
    const store = await createSignetStripeConfigStore({
      address: 'signet.internal:8443',
      trustDomain: 'authstar.example',
      namespace: 'authstar',
      service: 'keep',
      initialSecrets: {},
    })

    const setPromise = store.setPaymentFailureAttempts('acme', 2)
    await vi.waitFor(() => expect(syncBundle).toHaveBeenCalledTimes(1))
    resolveSyncBundleSuccess()
    await setPromise

    expect(dialWorkloadGitOps).toHaveBeenCalledTimes(1)
    expect(dialWorkloadGitOps).toHaveBeenCalledWith({ address: 'signet.internal:8443', trustDomain: 'authstar.example' })
  })

  // I-0077: dialWorkloadGitOps fetches the workload SVID once per dial, with
  // no rotation. A connection dialed at startup presented that SVID after it
  // expired, and signet refused every later push with "bad certificate".
  it('each push dials afresh, so a push after the first connection\'s SVID expired still succeeds, I-0077', async () => {
    const expiredGetSopsPublicKey = vi.fn((_req: unknown, callback: (err: Error | null, response: { publicKey: string }) => void) => {
      callback(new Error('14 UNAVAILABLE: ssl/tls alert bad certificate'), { publicKey: '' })
    })
    const firstClose = vi.fn()
    let firstUses = 0
    // The first connection works once, then its SVID has expired.
    dialWorkloadGitOps.mockImplementationOnce(async () => ({
      client: {
        getSopsPublicKey: (req: unknown, callback: (err: Error | null, response: { publicKey: string }) => void) =>
          firstUses++ === 0 ? getSopsPublicKey(req, callback) : expiredGetSopsPublicKey(req, callback),
        syncBundle,
      } as never,
      close: firstClose,
    }))

    const store = await createSignetStripeConfigStore({
      address: 'signet.internal:8443',
      trustDomain: 'authstar.example',
      namespace: 'authstar',
      service: 'keep',
      initialSecrets: {},
    })

    const first = store.setPaymentFailureAttempts('acme', 2)
    await vi.waitFor(() => expect(syncBundle).toHaveBeenCalledTimes(1))
    resolveSyncBundleSuccess()
    await first

    const second = store.set('acme', { secretKey: 'sk_live_later', webhookSecret: 'whsec_later' })
    await vi.waitFor(() => expect(syncBundle).toHaveBeenCalledTimes(2))
    resolveSyncBundleSuccess()
    await second

    expect(expiredGetSopsPublicKey).not.toHaveBeenCalled()
    expect(dialWorkloadGitOps).toHaveBeenCalledTimes(2)
    expect(firstClose).toHaveBeenCalledTimes(1)
    await expect(store.get('acme')).resolves.toEqual({ secretKey: 'sk_live_later', webhookSecret: 'whsec_later' })
  })

  it('closes each push\'s connection when the push succeeds, I-0077', async () => {
    const store = await createSignetStripeConfigStore({
      address: 'signet.internal:8443',
      trustDomain: 'authstar.example',
      namespace: 'authstar',
      service: 'keep',
      initialSecrets: {},
    })

    const setPromise = store.set('acme', { secretKey: 'sk_live_new', webhookSecret: 'whsec_new' })
    await vi.waitFor(() => expect(syncBundle).toHaveBeenCalledTimes(1))
    expect(close).not.toHaveBeenCalled()
    resolveSyncBundleSuccess()
    await setPromise

    expect(close).toHaveBeenCalledTimes(1)
  })

  it('closes the push\'s connection when the push fails, I-0077', async () => {
    getSopsPublicKey.mockImplementation((_req: unknown, callback: (err: Error | null, response: { publicKey: string }) => void) => {
      callback(new Error('14 UNAVAILABLE: ssl/tls alert bad certificate'), { publicKey: '' })
    })
    const store = await createSignetStripeConfigStore({
      address: 'signet.internal:8443',
      trustDomain: 'authstar.example',
      namespace: 'authstar',
      service: 'keep',
      initialSecrets: {},
    })

    await expect(store.setPaymentFailureAttempts('acme', 2)).rejects.toThrow(/bad certificate/)
    expect(close).toHaveBeenCalledTimes(1)

    // A rejected syncBundle closes its connection too.
    getSopsPublicKey.mockImplementation((_req: unknown, callback: (err: Error | null, response: { publicKey: string }) => void) => {
      callback(null, { publicKey: 'age1testkey' })
    })
    const setPromise = store.set('acme', { secretKey: 'sk_live_new', webhookSecret: 'whsec_new' })
    await vi.waitFor(() => expect(syncBundle).toHaveBeenCalledTimes(1))
    syncBundleCallback?.(null, { errors: ['path rejected'] })
    await expect(setPromise).rejects.toThrow(/signet rejected stripe-config push/)
    expect(close).toHaveBeenCalledTimes(2)
  })

  it('does not forward a legacy token field even if a caller supplies one -- nothing left to source it from', async () => {
    // Deliberately widen the type to simulate a caller still holding onto
    // the retired `token` option (e.g. mid-migration or stale call site) --
    // `SignetStripeConfigStoreOptions` no longer declares `token` at all, so
    // this can only be constructed via an explicit cast, not accidentally.
    const legacyOpts = {
      address: 'signet.internal:8443',
      trustDomain: 'authstar.example',
      namespace: 'authstar',
      service: 'keep',
      token: 'stale-admin-token-should-be-ignored',
      initialSecrets: {},
    } as unknown as Parameters<typeof createSignetStripeConfigStore>[0]

    const store = await createSignetStripeConfigStore(legacyOpts)
    const setPromise = store.setPaymentFailureAttempts('acme', 2)
    await vi.waitFor(() => expect(syncBundle).toHaveBeenCalledTimes(1))
    resolveSyncBundleSuccess()
    await setPromise

    expect(dialWorkloadGitOps).toHaveBeenCalledWith({ address: 'signet.internal:8443', trustDomain: 'authstar.example' })
    const dialArgs = dialWorkloadGitOps.mock.calls[0]?.[0] as Record<string, unknown>
    expect(dialArgs).not.toHaveProperty('token')
  })

  it('get() reflects initialSecrets before any set()', async () => {
    const store = await createSignetStripeConfigStore({
      address: 'signet.internal:8443',
      trustDomain: 'authstar.example',
      namespace: 'authstar',
      service: 'keep',
      initialSecrets: {
        'stripe-secret-key-acme': 'sk_live_existing',
        'stripe-webhook-secret-acme': 'whsec_existing',
      },
    })

    await expect(store.get('acme')).resolves.toEqual({ secretKey: 'sk_live_existing', webhookSecret: 'whsec_existing' })
  })

  it('set() fetches the SOPS public key, SOPS-encrypts, and pushes via syncBundle -- then get() reflects the update', async () => {
    const store = await createSignetStripeConfigStore({
      address: 'signet.internal:8443',
      trustDomain: 'authstar.example',
      namespace: 'authstar',
      service: 'keep',
      initialSecrets: {},
    })

    const setPromise = store.set('acme', { secretKey: 'sk_live_new', webhookSecret: 'whsec_new' })
    await vi.waitFor(() => expect(syncBundle).toHaveBeenCalledTimes(1))
    resolveSyncBundleSuccess()
    await setPromise

    expect(getSopsPublicKey).toHaveBeenCalledTimes(1)
    expect(encryptForSecret).toHaveBeenCalledWith('age1testkey', 'sk_live_new')
    expect(encryptForSecret).toHaveBeenCalledWith('age1testkey', 'whsec_new')
    // One push: a header chunk then a data chunk before ending the stream.
    expect(syncBundleWrite).toHaveBeenCalledTimes(2)
    expect(syncBundleEnd).toHaveBeenCalledTimes(1)

    await expect(store.get('acme')).resolves.toEqual({ secretKey: 'sk_live_new', webhookSecret: 'whsec_new' })
  })

  // I-0048: signetd refuses a secret path without the
  // <namespace>/<service>/ depth, so keep must write into its own bundle's
  // full path, built from its bootstrap coordinates.
  it('set() pushes each secret to secrets/<namespace>/<service>/<key>.yaml, keep\'s own bundle, I-0048', async () => {
    const store = await createSignetStripeConfigStore({
      address: 'signet.internal:8443',
      trustDomain: 'authstar.example',
      namespace: 's-0052',
      service: 'keep',
      initialSecrets: {},
    })

    const setPromise = store.set('acme', { secretKey: 'sk_test_new', webhookSecret: 'whsec_new' })
    await vi.waitFor(() => expect(syncBundle).toHaveBeenCalledTimes(1))
    resolveSyncBundleSuccess()
    await setPromise

    expect(pushedPaths()).toEqual([
      'secrets/s-0052/keep/stripe-secret-key-acme.yaml',
      'secrets/s-0052/keep/stripe-webhook-secret-acme.yaml',
    ])
  })

  // I-0050: two pushes changed keep's bundle twice for one PATCH, so a
  // restart on the first could cut the request with only the secret key
  // stored. Both secrets go in one archive in one SyncBundle.
  it('set() sends both secrets in one archive in one syncBundle, so keep\'s bundle changes once, I-0050', async () => {
    const store = await createSignetStripeConfigStore({
      address: 'signet.internal:8443',
      trustDomain: 'authstar.example',
      namespace: 's-0063',
      service: 'keep',
      initialSecrets: {},
    })

    const setPromise = store.set('acme', { secretKey: 'sk_test_new', webhookSecret: 'whsec_new' })
    await vi.waitFor(() => expect(syncBundle).toHaveBeenCalledTimes(1))
    resolveSyncBundleSuccess()
    await setPromise

    expect(syncBundle).toHaveBeenCalledTimes(1)
    expect(pushedArchives()).toEqual([
      ['secrets/s-0063/keep/stripe-secret-key-acme.yaml', 'secrets/s-0063/keep/stripe-webhook-secret-acme.yaml'],
    ])
  })

  it('setPaymentFailureAttempts() pushes to secrets/<namespace>/<service>/<key>.yaml too, I-0048', async () => {
    const store = await createSignetStripeConfigStore({
      address: 'signet.internal:8443',
      trustDomain: 'authstar.example',
      namespace: 's-0052',
      service: 'keep-blue',
      initialSecrets: {},
    })

    const setPromise = store.setPaymentFailureAttempts('acme', 3)
    await vi.waitFor(() => expect(syncBundle).toHaveBeenCalledTimes(1))
    resolveSyncBundleSuccess()
    await setPromise

    expect(pushedPaths()).toEqual(['secrets/s-0052/keep-blue/stripe-payment-failure-attempts-acme.yaml'])
  })

  it('set() rejects when signetd reports rejected paths via response.errors, even though the RPC itself succeeded', async () => {
    const store = await createSignetStripeConfigStore({
      address: 'signet.internal:8443',
      trustDomain: 'authstar.example',
      namespace: 'authstar',
      service: 'keep',
      initialSecrets: {},
    })

    const setPromise = store.set('acme', { secretKey: 'sk_live_new', webhookSecret: 'whsec_new' })
    await vi.waitFor(() => expect(syncBundle).toHaveBeenCalledTimes(1))
    syncBundleCallback?.(null, { errors: ['path rejected: secrets/authstar/keep/stripe-secret-key-acme.yaml'] })

    await expect(setPromise).rejects.toThrow(/signet rejected stripe-config push for stripe-secret-key-acme, stripe-webhook-secret-acme/)
  })

  it('a rejected set() leaves get() answering the config keep already had', async () => {
    const store = await createSignetStripeConfigStore({
      address: 'signet.internal:8443',
      trustDomain: 'authstar.example',
      namespace: 'authstar',
      service: 'keep',
      initialSecrets: {
        'stripe-secret-key-acme': 'sk_live_existing',
        'stripe-webhook-secret-acme': 'whsec_existing',
      },
    })

    const setPromise = store.set('acme', { secretKey: 'sk_live_new', webhookSecret: 'whsec_new' })
    await vi.waitFor(() => expect(syncBundle).toHaveBeenCalledTimes(1))
    syncBundleCallback?.(null, { errors: ['path rejected: secrets/authstar/keep/stripe-webhook-secret-acme.yaml'] })
    await expect(setPromise).rejects.toThrow(/signet rejected stripe-config push/)

    await expect(store.get('acme')).resolves.toEqual({ secretKey: 'sk_live_existing', webhookSecret: 'whsec_existing' })
  })

  describe('paymentFailureAttempts (ADR 0107)', () => {
    it('reads undefined for a tenant that never set it', async () => {
      const store = await createSignetStripeConfigStore({
        address: 'signet.internal:8443',
        trustDomain: 'authstar.example',
        namespace: 'authstar',
        service: 'keep',
        initialSecrets: {},
      })

      await expect(store.getPaymentFailureAttempts('acme')).resolves.toBeUndefined()
    })

    it('pushes the threshold to keep\'s own bundle beside the secrets, and a reloaded store reads it back', async () => {
      const store = await createSignetStripeConfigStore({
        address: 'signet.internal:8443',
        trustDomain: 'authstar.example',
        namespace: 'authstar',
        service: 'keep',
        initialSecrets: {},
      })

      const setPromise = store.setPaymentFailureAttempts('acme', 1)
      await vi.waitFor(() => expect(syncBundle).toHaveBeenCalledTimes(1))
      resolveSyncBundleSuccess()
      await setPromise

      expect(encryptForSecret).toHaveBeenCalledWith('age1testkey', '1')
      expect(pushedPaths()).toEqual(['secrets/authstar/keep/stripe-payment-failure-attempts-acme.yaml'])
      await expect(store.getPaymentFailureAttempts('acme')).resolves.toBe(1)

      // A reload: the next process takes the same entry back off keep's bundle at startup.
      const reloaded = await createSignetStripeConfigStore({
        address: 'signet.internal:8443',
        trustDomain: 'authstar.example',
        namespace: 'authstar',
        service: 'keep',
        initialSecrets: { 'stripe-payment-failure-attempts-acme': '1' },
      })
      await expect(reloaded.getPaymentFailureAttempts('acme')).resolves.toBe(1)
      await expect(reloaded.getPaymentFailureAttempts('other')).resolves.toBeUndefined()
    })

    it('ignores a stored value that is not an integer of 1 or more', async () => {
      const store = await createSignetStripeConfigStore({
        address: 'signet.internal:8443',
        trustDomain: 'authstar.example',
        namespace: 'authstar',
        service: 'keep',
        initialSecrets: { 'stripe-payment-failure-attempts-acme': '0', 'stripe-payment-failure-attempts-demo': 'lots' },
      })

      await expect(store.getPaymentFailureAttempts('acme')).resolves.toBeUndefined()
      await expect(store.getPaymentFailureAttempts('demo')).resolves.toBeUndefined()
    })

    it('refuses to push 0 or a fraction', async () => {
      const store = await createSignetStripeConfigStore({
        address: 'signet.internal:8443',
        trustDomain: 'authstar.example',
        namespace: 'authstar',
        service: 'keep',
        initialSecrets: {},
      })

      await expect(store.setPaymentFailureAttempts('acme', 0)).rejects.toThrow(/integer of 1 or more/)
      await expect(store.setPaymentFailureAttempts('acme', 1.5)).rejects.toThrow(/integer of 1 or more/)
      expect(syncBundle).not.toHaveBeenCalled()
    })
  })
})
