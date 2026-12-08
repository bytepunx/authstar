import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import buildApp from '../../src/lib/build-app.js'
import buildInMemoryConsequent from '../lib/in-memory-consequent.js'
import { createInternalJwtFixture, bearer, type InternalJwtFixture } from '../lib/internal-jwt.js'

// Behavior tier: the token-tenant rule (ADR 0089, S-0098). build-app.ts
// verifies the internal JWT with the key of the tenant its own protected
// header names, so a token signed for one tenant verifies on any route.
// requirePermission, herald's one gate, refuses a token whose `tenant` is
// not the route's `:tenantSlug` with the generic 403, before the grant
// check.
//
// Each case sends the same grant twice to a `globex` route: once in a token
// for `globex`, which the gate lets through, and once in a token for `acme`,
// which it refuses. No handler behind the gate answers 403 of its own, so
// "not 403" is the gate letting the request through.

const ROUTE_TENANT = 'globex'
const OTHER_TENANT = 'acme'

interface FamilyCase {
  family: string
  url: string
  grant: string
}

const cases: FamilyCase[] = [
  { family: 'communication types', url: `/tenants/${ROUTE_TENANT}/communication-types`, grant: 'communication-types:manage' },
  { family: 'communications', url: `/tenants/${ROUTE_TENANT}/communications`, grant: 'communications:read' },
  { family: 'opt-outs', url: `/tenants/${ROUTE_TENANT}/opt-outs/contact-1`, grant: 'opt-outs:manage' },
  { family: 'sending config', url: `/tenants/${ROUTE_TENANT}/sending-config`, grant: 'sending-config:manage' },
  { family: 'suppressions', url: `/tenants/${ROUTE_TENANT}/suppressions`, grant: 'suppressions:manage' },
  { family: 'templates', url: `/tenants/${ROUTE_TENANT}/communication-types/welcome/templates`, grant: 'communication-types:manage' },
]

describe('token tenant -- a token for another tenant is refused', () => {
  let app: FastifyInstance
  let jwt: InternalJwtFixture

  beforeEach(async () => {
    const consequent = await buildInMemoryConsequent()
    jwt = await createInternalJwtFixture()
    app = await buildApp({ consequent, authstarGetKey: jwt.getKey })
  })

  afterEach(async () => {
    await app.close()
  })

  for (const c of cases) {
    describe(c.family, () => {
      it(`answers 403 to a token for another tenant holding ${c.grant}`, async () => {
        const token = await jwt.signToken({ tenant: OTHER_TENANT, permissions: [c.grant] })
        const response = await app.inject({ method: 'GET', url: c.url, headers: bearer(token) })
        expect(response.statusCode).toBe(403)
        expect(response.json()).toEqual({ error: 'forbidden' })
      })

      it(`lets the same grant through in a token for the route's tenant`, async () => {
        const token = await jwt.signToken({ tenant: ROUTE_TENANT, permissions: [c.grant] })
        const response = await app.inject({ method: 'GET', url: c.url, headers: bearer(token) })
        expect(response.statusCode).not.toBe(403)
      })
    })
  }
})
