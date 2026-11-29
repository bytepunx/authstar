import type { FastifyInstance, FastifyPluginAsync } from 'fastify'
import { jsonPatchAppend, jsonPatchRemove, jsonPatchTest } from '@bytepunx/signet-client'
import { randomEcPrivateKeyPem, randomSecret } from '../lib/tenant-keys.js'
import { isOperatorRequest } from '../lib/operator-auth.js'
import { recordedKeyGenerations, type KeyGeneration, type KeyGenerationsField, type TenantState } from '../actors/tenant_actor.js'

// `POST /operator/tenants/{tenantSlug}/rotate-keys` -- ADR 0080/0088,
// design/stories/tower/011-tenant-management-and-key-rotation.md.
//
// Operator-only, cross-tenant -- no tenant-scoped equivalent (ADR 0080's own
// framing: this is an operator/infrastructure concern, not a tenant-admin
// action, even though it acts on one tenant's keys). Uses the same
// `Authorization: Bearer` operator-token check every operator route uses
// (`isOperatorRequest`, ADR 0021/0045) -- steward's client sends this for
// every operator call (`steward/src/lib/server/backend-client.ts`); an
// earlier version of this route checked a bespoke `x-operator-token` header
// steward never sends, which meant this route 403'd on every real call.
//
// Each requested key type is generated and pushed independently -- a
// failure partway through (e.g. session succeeds, internal's signet push
// times out) is reported per-key, not rolled back; there is nothing to roll
// back to, since each key type's push is already its own independent signet
// write with no cross-key transaction.
//
// Versioning: each new generation's `version` is a Unix-seconds timestamp,
// not a read-then-increment counter. It is guaranteed higher than any
// previously-issued version (clock strictly advances), and
// `EcKeyGenerations`/`IdentityHashKeys` on the portcullis side only ever
// compare versions by ordering, never by exact value. Retention is never
// judged by `version` (provisioning writes identity-hash generation 1 with
// version 1), only by `effectiveFrom`.
//
// Pruning generations past their retention window, at rotation time, per
// ADR 0080/0088. Tower never reads portcullis's config: signet refuses
// GetServiceConfig on the workload listener tower dials (I-0025). It prunes
// from the record of the generations it wrote, kept on the tenant actor
// (ADR 0116).

const rotateKeysParamsSchema = {
  type: 'object',
  required: ['tenantSlug'],
  properties: { tenantSlug: { type: 'string' } },
} as const

const rotateKeysBodySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['keys'],
  properties: {
    keys: {
      type: 'array',
      minItems: 1,
      items: { type: 'string', enum: ['session', 'internal', 'identity-hash'] },
      uniqueItems: true,
    },
  },
} as const

type RotatableKey = 'session' | 'internal' | 'identity-hash'
interface RotateKeysBody {
  keys: RotatableKey[]
}

interface RotationResult {
  key: RotatableKey
  version: number
  effectiveFrom: string
}

interface RotationFailure {
  key: RotatableKey
  error: string
}

const GENERATIONS_FIELD: Record<RotatableKey, KeyGenerationsField> = {
  session: 'sessionKeyGenerations',
  internal: 'internalKeyGenerations',
  'identity-hash': 'identityHashKeyGenerations',
}

// Internal keys have no cookie -- ADR 0088's fixed 300s buffer (60s token TTL
// plus clock skew), not a config-derived value. Session/identity-hash
// retention instead follows the tenant's own cookie.maxAge (ADR 0080/0028).
const INTERNAL_KEY_RETENTION_SECONDS = 300

function retentionSecondsFor(key: RotatableKey, tenant: TenantState): number {
  if (key === 'internal') return INTERNAL_KEY_RETENTION_SECONDS
  return tenant.cookie.maxAge
}

async function fetchTenant(app: FastifyInstance, tenantSlug: string): Promise<TenantState | null> {
  const instance = await app.consequent.fetch('tenant', tenantSlug)
  const state = instance?.state as unknown as TenantState | undefined
  return state?.createdAt ? state : null
}

// The recorded generations past their retention window, with their index in
// the record. A generation is past retention once the generation after it
// took effect longer ago than the window (ADR 0116): until then a cookie or
// token signed under it may still be presented. The last (current)
// generation has none after it, so it is never pruned.
function staleGenerations(generations: KeyGeneration[], retentionSeconds: number, nowMs: number): Array<{ generation: KeyGeneration, index: number }> {
  const cutoffMs = nowMs - retentionSeconds * 1000
  return generations
    .map((generation, index) => ({ generation, index }))
    .filter(({ index }) => index < generations.length - 1 && Date.parse(generations[index + 1].effectiveFrom) < cutoffMs)
}

// Removes the recorded generations past their retention window. Each removal
// is paired with a `test` (RFC 6902 section 4.6) of the generation the record
// holds at that index: if portcullis's document differs from the record (a
// generation tower did not write, or a concurrent change), the whole patch
// fails atomically and the record is left as it was, instead of removing the
// wrong index. Removed in descending index order so earlier indices stay
// valid as later ones are spliced out. The record follows only once signet
// accepted the patch.
async function pruneStaleGenerations(app: FastifyInstance, tenant: TenantState, key: RotatableKey): Promise<void> {
  const field = GENERATIONS_FIELD[key]
  const stale = staleGenerations(recordedKeyGenerations(tenant, field), retentionSecondsFor(key, tenant), Date.now())
    .sort((a, b) => b.index - a.index)
  if (stale.length === 0) return

  const path = `/tenants/${tenant.slug}/${field}`
  await app.signetAdmin.patchConfig(
    'portcullis',
    stale.flatMap(({ generation, index }) => [
      jsonPatchTest(`${path}/${index}`, generation),
      jsonPatchRemove(`${path}/${index}`),
    ]),
  )
  await app.consequent.handle(tenant.slug, 'tenant.prune-key-generations', {
    field,
    versions: stale.map(({ generation }) => generation.version),
  })
}

async function rotateOne(app: FastifyInstance, tenantSlug: string, key: RotatableKey): Promise<RotationResult> {
  const version = Math.floor(Date.now() / 1000)
  const effectiveFrom = new Date(version * 1000).toISOString()

  switch (key) {
    case 'session':
      await app.signetAdmin.pushSecret('portcullis', `tenant-${tenantSlug}-session-key-${version}`, randomEcPrivateKeyPem())
      await app.signetAdmin.patchConfig('portcullis', [
        jsonPatchAppend(`/tenants/${tenantSlug}/sessionKeyGenerations`, { version, effectiveFrom }),
      ])
      break
    case 'internal':
      await app.signetAdmin.pushSecret('portcullis', `tenant-${tenantSlug}-internal-key-${version}`, randomEcPrivateKeyPem())
      await app.signetAdmin.patchConfig('portcullis', [
        jsonPatchAppend(`/tenants/${tenantSlug}/internalKeyGenerations`, { version, effectiveFrom }),
      ])
      break
    case 'identity-hash':
      await app.signetAdmin.pushSecret('portcullis', `tenant-${tenantSlug}-identity-hash-key-${version}`, randomSecret())
      await app.signetAdmin.patchConfig('portcullis', [
        jsonPatchAppend(`/tenants/${tenantSlug}/identityHashKeyGenerations`, { version, effectiveFrom }),
      ])
      break
  }

  // A tenant tower never created has no actor to record on; its rotation
  // still goes to signet, but nothing is recorded and nothing pruned.
  const tenant = await fetchTenant(app, tenantSlug)
  if (!tenant) return { key, version, effectiveFrom }

  // Recorded only once the append succeeded, so the record never names a
  // generation portcullis does not hold.
  await app.consequent.handle(tenantSlug, 'tenant.record-key-generation', {
    field: GENERATIONS_FIELD[key], version, effectiveFrom,
  })

  // Pruning is a follow-up cleanup step on an already-succeeded rotation --
  // the new key is live either way, so a prune failure (e.g. the `test`
  // guard tripping on a document that differs from the record) is logged
  // and swallowed rather than reported as a rotation failure.
  try {
    const recorded = await fetchTenant(app, tenantSlug)
    if (recorded) await pruneStaleGenerations(app, recorded, key)
  } catch (err) {
    app.log.error({ err, tenantSlug, key }, 'pruning past-retention key generations failed')
  }

  return { key, version, effectiveFrom }
}

const rotateKeysRoutes: FastifyPluginAsync = async function (app: FastifyInstance) {
  app.post(
    '/operator/tenants/:tenantSlug/rotate-keys',
    { schema: { params: rotateKeysParamsSchema, body: rotateKeysBodySchema } },
    async (request, reply) => {
      if (!isOperatorRequest(request.headers, app.provisioningConfig.operatorToken)) {
        return reply.code(403).send({ error: 'operator bearer token required' })
      }

      const { tenantSlug } = request.params as { tenantSlug: string }
      const { keys } = request.body as RotateKeysBody

      const rotated: RotationResult[] = []
      const failed: RotationFailure[] = []
      for (const key of keys) {
        try {
          rotated.push(await rotateOne(app, tenantSlug, key))
        } catch (err) {
          failed.push({ key, error: err instanceof Error ? err.message : String(err) })
        }
      }

      const status = failed.length === 0 ? 200 : rotated.length === 0 ? 502 : 207
      return reply.code(status).send({ rotated, failed })
    },
  )
}

export default rotateKeysRoutes
