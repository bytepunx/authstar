import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import buildApp from '../../src/lib/build-app.js'
import buildInMemoryConsequent from '../lib/in-memory-consequent.js'
import { createInternalJwtFixture, bearer, type InternalJwtFixture, type InternalTokenOverrides } from '../lib/internal-jwt.js'
import type { ConsequentApi } from '../../src/lib/consequent-types.js'

// Behavior tier: the token-tenant rule (ADR 0089, S-0098). build-app.ts
// verifies the internal JWT with the key of the tenant its own protected
// header names, so a token signed for one tenant verifies on any route.
// Every gate in src/lib/permissions.ts, and createOrganization's inline
// check, refuses a token whose `tenant` is not the route's `:tenantSlug`
// with the generic 403, before any grant, membership, or self check.
//
// Each case sends the same claims twice to a `globex` route: once in a
// token for `globex`, which the gate lets through, and once in a token for
// `acme`, which it refuses. No handler behind these gates answers 403 of
// its own, so "not 403" is the gate letting the request through.

const ROUTE_TENANT = 'globex'
const OTHER_TENANT = 'acme'
const ORG = 'org-1'
const SELF = 'acct-1'

interface GateCase {
  gate: string
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  url: string
  payload?: Record<string, unknown>
  claims: InternalTokenOverrides
}

const cases: GateCase[] = [
  {
    gate: 'requirePermission',
    method: 'GET',
    url: `/tenants/${ROUTE_TENANT}/organizations`,
    claims: { accountId: SELF, permissions: ['accounts:manage'] },
  },
  {
    gate: 'requireSelfOrPermission',
    method: 'GET',
    url: `/tenants/${ROUTE_TENANT}/accounts/${SELF}`,
    claims: { accountId: SELF, permissions: ['accounts:manage'] },
  },
  {
    gate: 'requireOrganizationMember',
    method: 'GET',
    url: `/tenants/${ROUTE_TENANT}/organizations/${ORG}`,
    claims: { accountId: SELF, organizationMemberships: [{ organizationId: ORG, roles: ['member'] }] },
  },
  {
    gate: 'requireOrganizationManager',
    method: 'DELETE',
    url: `/tenants/${ROUTE_TENANT}/organizations/${ORG}/members/acct-2/roles/member`,
    claims: { accountId: SELF, organizationMemberships: [{ organizationId: ORG, roles: ['manager', 'member'] }] },
  },
  {
    gate: 'requireSelfOrOrganizationManager',
    method: 'DELETE',
    url: `/tenants/${ROUTE_TENANT}/organizations/${ORG}/members/${SELF}`,
    claims: { accountId: SELF, organizationMemberships: [{ organizationId: ORG, roles: ['member'] }] },
  },
  {
    gate: 'requireSelf',
    method: 'DELETE',
    url: `/tenants/${ROUTE_TENANT}/organizations/${ORG}/members/${SELF}/successor`,
    claims: { accountId: SELF, organizationMemberships: [{ organizationId: ORG, roles: ['manager', 'member'] }] },
  },
  {
    gate: 'requireAppRole',
    method: 'GET',
    url: `/tenants/${ROUTE_TENANT}/applications/app1/api-keys`,
    claims: { accountId: SELF, permissions: ['accounts:manage'] },
  },
  {
    gate: 'createOrganization (inline)',
    method: 'POST',
    url: `/tenants/${ROUTE_TENANT}/organizations`,
    payload: { name: 'Globex Corp' },
    claims: { accountId: SELF },
  },
]

describe('token tenant -- a token for another tenant is refused (ADR 0089)', () => {
  let app: FastifyInstance
  let consequent: ConsequentApi
  let jwt: InternalJwtFixture

  beforeEach(async () => {
    consequent = await buildInMemoryConsequent()
    jwt = await createInternalJwtFixture()
    app = await buildApp({ consequent, authstarGetKey: jwt.getKey })

    await consequent.handle(ROUTE_TENANT, 'tenant.create', { slug: ROUTE_TENANT, name: 'Globex', cookieDomain: `${ROUTE_TENANT}.authstar.app`, createdBy: 't' })
    await consequent.handle(SELF, 'account.create', { accountId: SELF, tenant: ROUTE_TENANT, contactId: `${SELF}-contact` })
    await consequent.handle(ORG, 'organization.create', { organizationId: ORG, tenant: ROUTE_TENANT, name: 'Globex Corp' })
  })

  afterEach(async () => {
    await app.close()
  })

  async function send(c: GateCase, tenant: string) {
    const headers = bearer(await jwt.signToken({ ...c.claims, tenant }))
    return app.inject({ method: c.method, url: c.url, headers, payload: c.payload })
  }

  for (const c of cases) {
    describe(c.gate, () => {
      it('refuses a token for another tenant with the generic 403', async () => {
        const response = await send(c, OTHER_TENANT)

        expect(response.statusCode).toBe(403)
        expect(response.json()).toEqual({ error: 'forbidden' })
      })

      it('lets the same claims through in a token for the route\'s tenant', async () => {
        const response = await send(c, ROUTE_TENANT)

        expect(response.statusCode).not.toBe(403)
      })
    })
  }

  it('answers a token for the route\'s tenant as before: the account read returns the account', async () => {
    const response = await send(cases[1], ROUTE_TENANT)

    expect(response.statusCode).toBe(200)
    expect(response.json().accountId).toBe(SELF)
  })

  it('answers a token for the route\'s tenant as before: organization creation returns 201', async () => {
    const response = await send(cases[7], ROUTE_TENANT)

    expect(response.statusCode).toBe(201)
  })
})
