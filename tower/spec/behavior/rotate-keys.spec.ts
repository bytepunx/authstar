import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createPrivateKey } from 'node:crypto'
import { jsonPatchAdd } from '@bytepunx/signet-client'
import type { FastifyInstance } from 'fastify'
import buildApp from '../../src/lib/build-app.js'
import buildInMemoryConsequent from '../lib/in-memory-consequent.js'
import { createSpySignetAdmin } from '../lib/fakes.js'
import type { ProvisioningConfig } from '../../src/routes/provisioning.js'
import type { ConsequentApi } from '../../src/lib/consequent-types.js'
import type { KeyGeneration, KeyGenerationsField, TenantState } from '../../src/actors/tenant_actor.js'

// Behavior tier for `POST /operator/tenants/{tenantSlug}/rotate-keys`
// (ADR 0080/0088, design/stories/tower/011). `signetAdmin` is the spy fake
// (see spec/lib/fakes.ts) -- no real signet, but real assertions on exactly
// what would have been pushed/patched.

const provisioningConfig: ProvisioningConfig = {
  selfServiceEnabled: false,
  baseDomain: 'authstar.test',
  operatorToken: 'op-secret',
  defaultProvider: { name: 'dex', clientId: 'client-1', discoveryUrl: 'https://dex.example/.well-known', scope: ['openid'] },
  defaultProviderClientSecret: 'provider-secret-value',
}

describe('POST /operator/tenants/:tenantSlug/rotate-keys', () => {
  let app: FastifyInstance
  let consequent: ConsequentApi
  let signetAdmin: ReturnType<typeof createSpySignetAdmin>

  beforeEach(async () => {
    consequent = await buildInMemoryConsequent()
    await consequent.handle('acme', 'tenant.create', { slug: 'acme', name: 'Acme', cookieDomain: 'acme.authstar.app', createdBy: 'test' })
    signetAdmin = createSpySignetAdmin()
    // Seeds the tenant document a real provisioning flow would already have
    // created (ADR 0080's version-1 legacy generation baseline) -- appending
    // to `.../sessionKeyGenerations/-` (RFC 6902) requires the array to
    // already exist at that path, same as real signet's PatchServiceConfig.
    await signetAdmin.patchConfig('portcullis', [
      jsonPatchAdd('/tenants/acme', {
        cookie: { maxAge: 604_800 },
        sessionKeyGenerations: [],
        internalKeyGenerations: [],
        identityHashKeyGenerations: [],
      }),
    ])
    signetAdmin.patchCalls.length = 0 // seeding isn't part of what tests assert on
    app = await buildApp({ consequent, signetAdmin, provisioningConfig })
  })

  afterEach(async () => {
    await app.close()
  })

  it('rejects without a valid operator token', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/operator/tenants/acme/rotate-keys',
      payload: { keys: ['session'] },
    })
    expect(response.statusCode).toBe(403)
    expect(signetAdmin.calls).toHaveLength(0)
  })

  it('rejects the old x-operator-token header -- steward never sends it, only Authorization: Bearer', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/operator/tenants/acme/rotate-keys',
      headers: { 'x-operator-token': 'op-secret' },
      payload: { keys: ['session'] },
    })
    expect(response.statusCode).toBe(403)
  })

  it('rejects an empty keys array', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/operator/tenants/acme/rotate-keys',
      headers: { authorization: 'Bearer op-secret' },
      payload: { keys: [] },
    })
    expect(response.statusCode).toBe(400)
  })

  it('rejects an unknown key type', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/operator/tenants/acme/rotate-keys',
      headers: { authorization: 'Bearer op-secret' },
      payload: { keys: ['bogus'] },
    })
    expect(response.statusCode).toBe(400)
  })

  it('rotates a session key: pushes a real EC keypair and patches the generations array', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/operator/tenants/acme/rotate-keys',
      headers: { authorization: 'Bearer op-secret' },
      payload: { keys: ['session'] },
    })

    expect(response.statusCode).toBe(200)
    const body = response.json()
    expect(body.rotated).toHaveLength(1)
    expect(body.rotated[0].key).toBe('session')
    expect(body.failed).toHaveLength(0)

    expect(signetAdmin.calls).toHaveLength(1)
    const pushed = signetAdmin.calls[0]
    expect(pushed.targetService).toBe('portcullis')
    // Versioned name (not the legacy "tenant-acme-session-key") -- version 1
    // is always the pre-existing legacy secret, rotation always produces >1.
    expect(pushed.key).toMatch(/^tenant-acme-session-key-\d+$/)
    expect(pushed.key).not.toBe('tenant-acme-session-key')

    // Real PKCS8 P-256 EC private key, matching provisioning's own keys --
    // portcullis's EcKeyPair::from_pem_bytes needs real key material.
    const parsed = createPrivateKey(pushed.value)
    expect(parsed.asymmetricKeyType).toBe('ec')
    expect((parsed.asymmetricKeyDetails as { namedCurve?: string }).namedCurve).toBe('prime256v1')

    expect(signetAdmin.patchCalls).toHaveLength(1)
    const patch = signetAdmin.patchCalls[0]
    expect(patch.targetService).toBe('portcullis')
    expect(patch.operations).toHaveLength(1)
    expect(patch.operations[0].op).toBe('add')
    expect(patch.operations[0].path).toBe('/tenants/acme/sessionKeyGenerations/-')
    const value = patch.operations[0].value as { version: number, effectiveFrom: string }
    expect(typeof value.version).toBe('number')
    expect(new Date(value.effectiveFrom).toISOString()).toBe(value.effectiveFrom)
    // The pushed secret's version suffix and the patched generation's
    // version must be the exact same number -- otherwise the generation
    // entry would point at a secret name that doesn't exist.
    expect(pushed.key).toBe(`tenant-acme-session-key-${value.version}`)
  })

  it('rotates internal and identity-hash keys independently in one call', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/operator/tenants/acme/rotate-keys',
      headers: { authorization: 'Bearer op-secret' },
      payload: { keys: ['internal', 'identity-hash'] },
    })

    expect(response.statusCode).toBe(200)
    expect(signetAdmin.calls).toHaveLength(2)
    expect(signetAdmin.patchCalls).toHaveLength(2)

    const internalPush = signetAdmin.calls.find((c) => c.key.startsWith('tenant-acme-internal-key-'))!
    const internalKey = createPrivateKey(internalPush.value)
    expect(internalKey.asymmetricKeyType).toBe('ec')

    const identityHashPush = signetAdmin.calls.find((c) => c.key.startsWith('tenant-acme-identity-hash-key-'))!
    // Identity-hash key is opaque HMAC-style bytes, not an EC key -- same
    // distinction provisioning.spec.ts already asserts for the initial one.
    expect(identityHashPush.value).not.toContain('BEGIN')

    const identityHashPatch = signetAdmin.patchCalls.find((c) =>
      c.operations[0].path === '/tenants/acme/identityHashKeyGenerations/-',
    )
    expect(identityHashPatch).toBeTruthy()
    const internalPatch = signetAdmin.patchCalls.find((c) =>
      c.operations[0].path === '/tenants/acme/internalKeyGenerations/-',
    )
    expect(internalPatch).toBeTruthy()
  })

  it('rotating all three key types in one call produces three independent generations', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/operator/tenants/acme/rotate-keys',
      headers: { authorization: 'Bearer op-secret' },
      payload: { keys: ['session', 'internal', 'identity-hash'] },
    })

    expect(response.statusCode).toBe(200)
    expect(response.json().rotated).toHaveLength(3)
    expect(signetAdmin.calls).toHaveLength(3)
    expect(signetAdmin.patchCalls).toHaveLength(3)
  })

  it('records the generation it appended on the tenant', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/operator/tenants/acme/rotate-keys',
      headers: { authorization: 'Bearer op-secret' },
      payload: { keys: ['session'] },
    })

    expect(response.statusCode).toBe(200)
    const [rotated] = response.json().rotated as Array<{ version: number, effectiveFrom: string }>
    expect(await recorded('sessionKeyGenerations')).toEqual([{ version: rotated.version, effectiveFrom: rotated.effectiveFrom }])
    expect(await recorded('internalKeyGenerations')).toEqual([])
  })

  // Tower never reads portcullis's config (I-0025, ADR 0116): the prune
  // cases seed the tenant's record and the fake's document alike, as tower
  // would have written them, and read the document back with peekConfig.
  describe('pruning past-retention generations from the tenant record (ADR 0116)', () => {
    const at = (secondsAgo: number) => new Date(Date.now() - secondsAgo * 1000).toISOString()

    async function seed(field: KeyGenerationsField, generations: KeyGeneration[], document: KeyGeneration[] = generations) {
      for (const generation of generations) {
        await consequent.handle('acme', 'tenant.record-key-generation', { field, ...generation })
      }
      await signetAdmin.patchConfig('portcullis', [jsonPatchAdd(`/tenants/acme/${field}`, document)])
      signetAdmin.patchCalls.length = 0
    }

    async function rotate(key: string) {
      return app.inject({
        method: 'POST',
        url: '/operator/tenants/acme/rotate-keys',
        headers: { authorization: 'Bearer op-secret' },
        payload: { keys: [key] },
      })
    }

    function documentGenerations(field: KeyGenerationsField): KeyGeneration[] {
      const config = signetAdmin.peekConfig('portcullis') as { tenants: { acme: Record<string, KeyGeneration[]> } }
      return config.tenants.acme[field]
    }

    // I-0025: the old prune read portcullis's config with GetServiceConfig,
    // which signet refuses on the workload listener, so no rotation ever
    // pruned. The fake, like signet there, offers no read.
    it('prunes a recorded stale generation with no config read', async () => {
      expect('getConfig' in signetAdmin).toBe(false)
      const stale = { version: 100, effectiveFrom: at(1_400_000) }
      const superseding = { version: 200, effectiveFrom: at(700_000) }
      await seed('sessionKeyGenerations', [stale, superseding])

      const response = await rotate('session')

      expect(response.statusCode).toBe(200)
      // One patch for the rotation's own append, a second for the prune's test+remove.
      expect(signetAdmin.patchCalls).toHaveLength(2)
      const prunePatch = signetAdmin.patchCalls[1]
      expect(prunePatch.operations.map((op) => op.op)).toEqual(['test', 'remove'])
      expect(prunePatch.operations[0]).toMatchObject({ path: '/tenants/acme/sessionKeyGenerations/0', value: stale })

      const [rotated] = response.json().rotated as KeyGeneration[]
      const expected = [superseding, { version: rotated.version, effectiveFrom: rotated.effectiveFrom }]
      expect(documentGenerations('sessionKeyGenerations')).toEqual(expected)
      expect(await recorded('sessionKeyGenerations')).toEqual(expected)
    })

    it('judges retention by when the next generation took effect, not by a generation\'s own age or version', async () => {
      // Old and with a tiny version, but superseded only 100s ago: a cookie
      // signed under it a moment before then must still verify.
      const superseded = { version: 1, effectiveFrom: at(10_000_000) }
      const current = { version: 2, effectiveFrom: at(100) }
      await seed('sessionKeyGenerations', [superseded, current])

      const response = await rotate('session')

      expect(response.statusCode).toBe(200)
      expect(signetAdmin.patchCalls).toHaveLength(1)
      expect(documentGenerations('sessionKeyGenerations').slice(0, 2)).toEqual([superseded, current])
      expect(await recorded('sessionKeyGenerations')).toHaveLength(3)
    })

    it('never prunes the current generation, regardless of age', async () => {
      const ancient = { version: 1, effectiveFrom: at(10_000_000) }
      await seed('sessionKeyGenerations', [ancient])

      // Rotating internal keys doesn't touch the session generations at all.
      const response = await rotate('internal')

      expect(response.statusCode).toBe(200)
      expect(documentGenerations('sessionKeyGenerations')).toEqual([ancient])
      expect(await recorded('sessionKeyGenerations')).toEqual([ancient])
    })

    it('prunes internal key generations using the fixed 300s window, ignoring a much larger cookie.maxAge', async () => {
      await consequent.handle('acme', 'tenant.update', { cookie: { maxAge: 999_999_999 } })
      const stale = { version: 100, effectiveFrom: at(1_000) }
      const superseding = { version: 200, effectiveFrom: at(400) }
      await seed('internalKeyGenerations', [stale, superseding])

      const response = await rotate('internal')

      expect(response.statusCode).toBe(200)
      expect(signetAdmin.patchCalls).toHaveLength(2)
      expect(documentGenerations('internalKeyGenerations').map((g) => g.version)).not.toContain(stale.version)
      expect((await recorded('internalKeyGenerations')).map((g) => g.version)).not.toContain(stale.version)
      expect(documentGenerations('internalKeyGenerations')).toHaveLength(2)
    })

    it('leaves the document and the record as they were when the document differs from the record', async () => {
      const stale = { version: 100, effectiveFrom: at(1_400_000) }
      const superseding = { version: 200, effectiveFrom: at(700_000) }
      // A generation tower did not write sits where the record expects `stale`.
      const foreign = { version: 50, effectiveFrom: at(1_500_000) }
      await seed('sessionKeyGenerations', [stale, superseding], [foreign, superseding])

      const response = await rotate('session')

      // The rotation itself succeeded; only its prune failed, and was logged.
      expect(response.statusCode).toBe(200)
      expect(signetAdmin.patchCalls).toHaveLength(1)
      const [rotated] = response.json().rotated as KeyGeneration[]
      const appended = { version: rotated.version, effectiveFrom: rotated.effectiveFrom }
      expect(documentGenerations('sessionKeyGenerations')).toEqual([foreign, superseding, appended])
      expect(await recorded('sessionKeyGenerations')).toEqual([stale, superseding, appended])
    })

    it('does not issue a second patch when nothing is stale', async () => {
      const response = await rotate('identity-hash')

      expect(response.statusCode).toBe(200)
      expect(signetAdmin.patchCalls).toHaveLength(1)
    })
  })

  async function recorded(field: KeyGenerationsField): Promise<KeyGeneration[]> {
    return ((await consequent.fetch('tenant', 'acme'))!.state as unknown as TenantState).keyGenerations[field]
  }
})
