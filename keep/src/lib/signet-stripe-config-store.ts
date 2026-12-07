import { gzipSync } from 'node:zlib'
import { dialWorkloadGitOps, encryptForSecret } from '@bytepunx/signet-client'
import { parsePaymentFailureAttempts, type StripeConfigStore, type TenantStripeConfig } from './stripe-config.js'

// ADR 0052's real wiring for keep's own `stripe-config` route --
// stripe-config.ts's own top-of-file comment calls this "out of scope for
// this pilot slice"; this is that follow-up.
//
// ADR 0103: re-pointed at SPIFFE-mTLS self-service instead of ADR 0052's
// admin bearer token -- signet already authorizes `SyncBundle`/
// `GetSOPSPublicKey` for a caller presenting its own workload SPIFFE
// identity, scoped to that identity's own namespace/service, so keep (which
// only ever writes its own bundle) needs no admin-level credential and no
// `CreatePolicy` grant at all. See Story 009 and ADR 0103 for the full
// writeup.
//
// Unlike tower's `signet-admin.ts` (ADR 0011: a cross-service admin token
// that can push into *other* services' bundles), keep's identity is
// narrowly scoped to its **own** bundle only -- so there is no
// `targetService` parameter here: the namespace and service are keep's own
// bootstrap coordinates (`SIGNET_NAMESPACE`, `SIGNET_SERVICE`), which
// src/server.ts passes in. The archive path is still the full
// `secrets/<namespace>/<service>/<key>.yaml`, as tower's `buildSecretArchive`
// and the chart's hook (`chart/hook/src/provision.ts`) write it: signetd's `ParseSecretPath`
// takes the bundle a secret belongs to from the path, not from the caller's
// identity, and refuses any other depth ("does not match the required
// <namespace>/<service>[/<name>].yaml path depth"), reporting it only in
// `response.errors`. This store used to write `secrets/<key>.yaml`, so every
// PATCH of a tenant's Stripe config answered 500 (I-0048, S-0052).
//
// One push per request: `set()` sends the secret key and the webhook secret
// as two entries of one archive in one SyncBundle, so one PATCH changes
// keep's bundle once and keep's restart-on-bundle-change restarts it once.
// Two pushes changed the bundle twice: a restart on the first could cut the
// request with only the secret key stored, and a second restart minutes
// after the first is one Kubernetes backs off (I-0050). A SyncBundle's
// secret files are added or updated, and the bundle's other secrets stay as
// they are: `integration/README.md` says SyncBundle adds or updates and
// never deletes, and the chart's hook (`chart/hook/src/provision.ts`) pushes
// each service's secrets as one multi-file archive the same way. signet-client's own docs
// call only the *config* path of SyncBundle a full-document replace.
//
// `get()` reads from an in-memory snapshot taken once at process startup
// (the secrets already decoded off the `GetServiceBundle` response
// `src/server.ts` fetches) -- consistent with this codebase's documented
// "no hot-reload" design (see `src/server.ts`'s own top comment): a `set()`
// push changes keep's own bundle, which is exactly the kind of change the
// standard watch/restart-lock loop reacts to by exiting cleanly so the next
// process instance picks up the new secret on its own fresh fetch. `set()`
// also updates the local snapshot optimistically so a `GET` immediately
// following a `PATCH` in the same process (before the bundle watch has had
// a chance to trigger a restart) reflects the just-written value -- keep's
// own PATCH/GET pair is commonly called back-to-back by web's admin UI.
//
// FIXED (was a known gap, carried over verbatim from tower's own
// `signet-admin.ts` before *that* was fixed): this used to push the secret
// value as plaintext YAML inside the archive, not SOPS-encrypted --
// signetd's periodic gitops reconciler tries to SOPS-decrypt every tracked
// secret path regardless of how it arrived, so a plaintext push appeared to
// succeed but silently became permanently unreadable after the next
// reconciliation cycle (bytepunx/signet-clients#49, same bug, same fix:
// `encryptForSecret`, `@bytepunx/signet-client` >=0.6.0). `content` below is
// now always real SOPS ciphertext.
//
// Also now checks `response.errors` (previously discarded entirely) --
// signetd reports a rejected/unrecognised path as a *successful* RPC with
// the problem described in `response.errors`, not as a transport error, so
// checking only `err` missed exactly the same class of silent-no-op bug
// tower's own `pushSecret` had.

function secretKeyName(tenantSlug: string): string {
  return `stripe-secret-key-${tenantSlug}`
}

function webhookSecretKeyName(tenantSlug: string): string {
  return `stripe-webhook-secret-${tenantSlug}`
}

// ADR 0107's `paymentFailureAttempts` is not a secret, but it is stored as
// one more entry of keep's own bundle beside the two Stripe secrets, as its
// decimal string. That is the only store this module writes and the only
// one `src/server.ts` hands back at startup (`initialSecrets`), so the
// setting survives a restart with no second store and no new wiring. Being
// SOPS-encrypted like its neighbours costs nothing; it is never returned
// as a secret, only as a number.
function paymentFailureAttemptsKeyName(tenantSlug: string): string {
  return `stripe-payment-failure-attempts-${tenantSlug}`
}

// Same minimal USTAR-archive-then-gzip approach as tower's `signet-admin.ts`
// `buildSecretArchive` and the chart hook's `chart/hook/src/tar.ts`, one
// header and padded body per entry -- duplicated rather than shared across
// services since these are separate packages with no shared internal
// library between them, and the function is small enough that the
// duplication cost is low compared to introducing a cross-service
// dependency for it. Each entry's content is `encryptForSecret`'s own output
// (real SOPS ciphertext) -- never a raw plaintext value.
function buildSecretArchive(namespace: string, service: string, entries: Array<[string, Uint8Array]>): Buffer {
  const blocks: Buffer[] = []
  for (const [key, content] of entries) {
    const path = `secrets/${namespace}/${service}/${key}.yaml`
    if (Buffer.byteLength(path) > 99) {
      throw new Error(`stripe-config archive path ${path} is longer than USTAR's 99 bytes; shorten the tenant slug or keep's signet namespace`)
    }

    const header = Buffer.alloc(512)
    header.write(path, 0, 'utf8')
    header.write('0000644', 100, 'utf8') // mode
    header.write('0000000', 108, 'utf8') // uid
    header.write('0000000', 116, 'utf8') // gid
    header.write(content.length.toString(8).padStart(11, '0'), 124, 'utf8') // size (octal)
    header.write(Math.floor(Date.now() / 1000).toString(8).padStart(11, '0'), 136, 'utf8') // mtime
    header.write('        ', 148, 'utf8') // checksum placeholder (8 spaces)
    header.write('0', 156, 'utf8') // typeflag: regular file
    header.write('ustar', 257, 'utf8')
    header.write('00', 263, 'utf8')

    let checksum = 0
    for (let i = 0; i < 512; i++) checksum += header[i]
    header.write(checksum.toString(8).padStart(6, '0') + '\0 ', 148, 'utf8')

    blocks.push(header, Buffer.from(content), Buffer.alloc((512 - (content.length % 512)) % 512))
  }
  blocks.push(Buffer.alloc(1024)) // two zero-filled 512-byte end-of-archive blocks

  return gzipSync(Buffer.concat(blocks))
}

export interface SignetStripeConfigStoreOptions {
  address: string
  // SPIFFE trust domain the dialed signet server's presented identity must
  // belong to -- same value keep's own `dialWorkload` bundle-fetch bootstrap
  // in src/server.ts already requires and verifies against.
  trustDomain: string
  // Keep's own signet namespace and service, the bundle every push writes
  // into: the first two segments of `secrets/<namespace>/<service>/<key>.yaml`.
  namespace: string
  service: string
  // Decoded secrets off keep's own `GetServiceBundle` response, fetched
  // once at startup by src/server.ts -- see the file comment above for why
  // this is a one-time snapshot, not a live lookup.
  initialSecrets: Record<string, string>
}

export async function createSignetStripeConfigStore(opts: SignetStripeConfigStoreOptions): Promise<StripeConfigStore> {
  const secrets = new Map<string, string>(Object.entries(opts.initialSecrets))

  // Pushes every entry in one SyncBundle, so keep's bundle changes once.
  async function pushSecrets(entries: Array<[string, string]>): Promise<void> {
    // Dialed per push, never at startup (I-0077): dialWorkloadGitOps binds
    // keep's workload SVID, fetched once per dial with no rotation, to a
    // GitOpsServiceClient over mTLS. A client held from startup presents
    // that SVID after it expires, and signet refuses it with "bad
    // certificate"; a dial per push presents a fresh one. Pushes are rare (an
    // operator setting Stripe config), so the dial costs nothing that matters.
    const connection = await dialWorkloadGitOps({ address: opts.address, trustDomain: opts.trustDomain })
    try {
      const { client } = connection
      // Fetched fresh on every call rather than cached -- a stale cached key
      // would encrypt to a recipient signetd's already rotated away from,
      // same reasoning as tower's own `pushSecret`.
      const sopsKey = await new Promise<string>((resolve, reject) => {
        client.getSopsPublicKey({}, (err, response) => (err ? reject(err) : resolve(response.publicKey)))
      })
      const encrypted: Array<[string, Uint8Array]> = []
      for (const [key, value] of entries) encrypted.push([key, await encryptForSecret(sopsKey, value)])
      const archive = buildSecretArchive(opts.namespace, opts.service, encrypted)
      const keys = entries.map(([key]) => key).join(', ')

      await new Promise<void>((resolve, reject) => {
        const call = client.syncBundle((err, response) => {
          if (err) {
            reject(err)
            return
          }
          if (response.errors.length > 0) {
            reject(new Error(`signet rejected stripe-config push for ${keys}: ${response.errors.join('; ')}`))
          } else {
            resolve()
          }
        })
        call.write({
          header: { secretsPath: 'secrets/', headSha: '', configPath: '' },
        } as never)
        call.write({ data: archive } as never)
        call.end()
      })
    } finally {
      connection.close()
    }
  }

  return {
    async get(tenantSlug: string): Promise<TenantStripeConfig | undefined> {
      const secretKey = secrets.get(secretKeyName(tenantSlug))
      const webhookSecret = secrets.get(webhookSecretKeyName(tenantSlug))
      if (!secretKey || !webhookSecret) return undefined
      return { secretKey, webhookSecret }
    },
    async set(tenantSlug: string, config: TenantStripeConfig): Promise<void> {
      await pushSecrets([
        [secretKeyName(tenantSlug), config.secretKey],
        [webhookSecretKeyName(tenantSlug), config.webhookSecret],
      ])
      secrets.set(secretKeyName(tenantSlug), config.secretKey)
      secrets.set(webhookSecretKeyName(tenantSlug), config.webhookSecret)
    },
    async getPaymentFailureAttempts(tenantSlug: string): Promise<number | undefined> {
      return parsePaymentFailureAttempts(secrets.get(paymentFailureAttemptsKeyName(tenantSlug)))
    },
    async setPaymentFailureAttempts(tenantSlug: string, attempts: number): Promise<void> {
      if (!Number.isInteger(attempts) || attempts < 1) {
        throw new Error(`paymentFailureAttempts for tenant ${tenantSlug} must be an integer of 1 or more, got ${attempts}`)
      }
      const key = paymentFailureAttemptsKeyName(tenantSlug)
      await pushSecrets([[key, String(attempts)]])
      secrets.set(key, String(attempts))
    },
  }
}
