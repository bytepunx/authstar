import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import buildApp from '../../src/lib/build-app.js'
import buildInMemoryConsequent from '../lib/in-memory-consequent.js'
import { createSpyPublisher, createSpySignetAdmin, createDeterministicIds } from '../lib/fakes.js'
import { startEntitlementConsumer, type ChannelLike, type ConsumedMessage, type EntitlementLogger } from '../../src/lib/entitlement-consumer.js'
import type { ConsequentApi } from '../../src/lib/consequent-types.js'
import type { ProvisioningConfig } from '../../src/routes/provisioning.js'

// End-to-end tier: the full journey this project set out to make real --
// tenant provisioning (ADR 0067) -> the first admin's login/enrollment via
// identity resolution + invite redemption (ADR 0027/0028, Story 007) ->
// claims enrichment reflecting the granted role (ADR 0001/0003) -> a
// keep-originated entitlement event granting a further role, reflected on
// the very next enrichment call (ADR 0038). All through the HTTP surface
// (except the entitlement publish, simulated via a fake RabbitMQ channel
// exactly like the behavior-tier consumer test), no external dependencies.
// A tenant-scoped grant, a scope ADR-0109 retired, is then logged as
// malformed, acked, and grants nothing.

function fakeChannel() {
  let onMessage: ((msg: ConsumedMessage | null) => void) | undefined
  const acked: ConsumedMessage[] = []
  const nacked: ConsumedMessage[] = []
  const channel: ChannelLike = {
    async consume(_queue, cb) { onMessage = cb; return {} },
    ack(msg) { acked.push(msg) },
    nack(msg) { nacked.push(msg) },
  }
  function deliver(routingKey: string, payload: unknown) {
    onMessage!({ content: Buffer.from(JSON.stringify(payload), 'utf8'), fields: { routingKey } })
  }
  return { channel, deliver, acked, nacked }
}
function spyLogger() {
  const warnings: Array<{ fields: Record<string, unknown>, msg: string }> = []
  const log: EntitlementLogger = { warn(fields, msg) { warnings.push({ fields, msg }) } }
  return { log, warnings }
}
async function flush() {
  await new Promise((resolve) => setTimeout(resolve, 0))
  await new Promise((resolve) => setTimeout(resolve, 0))
}

const provisioningConfig: ProvisioningConfig = {
  selfServiceEnabled: false,
  operatorToken: 'op-secret',
  defaultProvider: { name: 'dex', clientId: 'c1', discoveryUrl: 'https://dex/.well-known', scope: ['openid'] },
  defaultProviderClientSecret: 'secret',
  adminUpstreamBase: 'http://web:3000',
}

describe('tenant provisioning -> first-admin login -> enrichment -> entitlement update, end to end', () => {
  let app: FastifyInstance
  let consequent: ConsequentApi

  beforeEach(async () => {
    consequent = await buildInMemoryConsequent()
    app = await buildApp({
      consequent,
      signetAdmin: createSpySignetAdmin(),
      publisher: createSpyPublisher(),
      ids: createDeterministicIds(),
      provisioningConfig,
    })
  })

  afterEach(async () => {
    await app.close()
  })

  it('walks the whole journey', async () => {
    // 1. Provision the tenant -- creates tenant/provider/_admin application,
    // pushes secrets, issues the first-admin invite.
    const create = await app.inject({
      method: 'POST',
      url: '/tenants',
      headers: { authorization: 'Bearer op-secret' },
      payload: { slug: 'acme', name: 'Acme', domain: 'acme.test', adminEmail: 'admin@acme.test' },
    })
    expect(create.statusCode).toBe(201)

    // The invite token is deterministic (tenant+adminContactId, ADR 0093 --
    // never the raw email) per `provisioning.ts` -- recompute it the same
    // way to redeem it, exactly as the real invite-sent email's link would
    // encode it.
    const { createHash } = await import('node:crypto')
    const tenantState = (await consequent.fetch('tenant', 'acme'))!.state as unknown as { adminContactId: string }
    const token = createHash('sha256').update(`acme:${tenantState.adminContactId}:admin-invite`).digest('hex').slice(0, 40)

    // 2. First admin logs in via portcullis's OIDC flow -> identity
    // resolution, redeeming the invite in the same call.
    const resolve = await app.inject({
      method: 'POST',
      url: '/identities/resolve',
      payload: {
        tenant: 'acme', idp: 'dex', identityHashes: ['admin-identity-hash'], email: 'admin@acme.test',
        redeem: { type: 'invite', token },
      },
    })
    expect(resolve.statusCode).toBe(200)
    const { accountId, isNewAccount, redeemed } = resolve.json()
    expect(isNewAccount).toBe(true)
    expect(redeemed).toBe(true)

    // 3. portcullis calls /enrich on every subsequent proxied request --
    // the admin's full tenant permission set landed as grantedRoles is
    // empty here (Story 012's invite grants *permissions*, not *roles*,
    // for the elevated bootstrap case) but the account itself is allowed.
    const enrich1 = await app.inject({
      method: 'POST',
      url: '/enrich',
      payload: { tenant: 'acme', idp: 'dex', identityHash: 'admin-identity-hash', email: '', application: '_admin' },
    })
    expect(enrich1.statusCode).toBe(200)
    expect(enrich1.json().outcome).toBe('allow')
    expect(enrich1.json().accountId).toBe(accountId)

    // 4. keep grants a paid-tier role via its entitlement.* publish --
    // tower's consumer translates it into a real grant on the account.
    const { channel, deliver, acked, nacked } = fakeChannel()
    const { log, warnings } = spyLogger()
    await startEntitlementConsumer(channel, 'q', { consequent, log })
    deliver('entitlement.role-granted', {
      tenant: 'acme', scope: { account: accountId }, sequence: 1,
      role: { name: 'pro', scope: 'tenant' },
    })
    await flush()

    // 5. The very next enrichment call reflects the new role -- no portcullis
    // token refresh/relogin needed for tower's own view to be current.
    const enrich2 = await app.inject({
      method: 'POST',
      url: '/enrich',
      payload: { tenant: 'acme', idp: 'dex', identityHash: 'admin-identity-hash', email: '', application: '_admin' },
    })
    expect(enrich2.json().grantedRoles).toEqual(['pro'])
    expect(warnings).toHaveLength(0)

    // 6. A tenant-scoped grant names neither an account nor an organization
    // (ADR-0109): the consumer logs it once as malformed, naming the event
    // and its scope, acks it rather than requeueing it, and grants nothing.
    deliver('entitlement.role-granted', {
      tenant: 'acme', scope: { tenant: 'acme' }, sequence: 2,
      role: { name: 'enterprise', scope: 'tenant' },
    })
    await flush()

    expect(warnings).toHaveLength(1)
    expect(warnings[0].fields).toEqual({ event: 'role-granted', scope: { tenant: 'acme' } })
    expect(acked).toHaveLength(2)
    expect(nacked).toHaveLength(0)

    const enrich3 = await app.inject({
      method: 'POST',
      url: '/enrich',
      payload: { tenant: 'acme', idp: 'dex', identityHash: 'admin-identity-hash', email: '', application: '_admin' },
    })
    expect(enrich3.json().grantedRoles).toEqual(['pro'])
  })
})
