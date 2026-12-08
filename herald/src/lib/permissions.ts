import type { preHandlerHookHandler, FastifyRequest } from 'fastify'
import type { InternalClaims } from '@bytepunx/authstar-fastify'

// Permission-enforcement middleware (Story 006, ADR 0018/0030/0051) --
// identical mechanism to tower's own `src/lib/permissions.ts` (Story 014),
// not reinvented here. No herald-specific exemption -- herald has no
// account/identity model of its own (ADR 0070 is a tower-only concept).
//
// Tenant rule (ADR 0089, S-0098): build-app.ts verifies the internal JWT
// with the key of the tenant its own protected header names, so a token
// signed for tenant A verifies on any route. `requirePermission` first
// refuses a token whose `tenant` is not the route's `:tenantSlug`, with the
// same generic 403 -- the check tower's, keep's, and chronicle's gates make
// too.

/** Whether the verified token was minted for the route's tenant. */
export function isTokenForTenant(claims: InternalClaims | undefined, tenantSlug: string | undefined): claims is InternalClaims {
  return claims !== undefined && tenantSlug !== undefined && claims.tenant === tenantSlug
}

/** The verified claims when the token is for the route's tenant, else undefined. */
function claimsForRoute(request: FastifyRequest): InternalClaims | undefined {
  const { tenantSlug } = request.params as { tenantSlug?: string }
  return isTokenForTenant(request.authstar, tenantSlug) ? request.authstar : undefined
}

/**
 * `requirePermission('sending-config:manage')` as a route `preHandler`.
 * Fails closed on every non-`ok` case with one generic 403 -- no
 * distinction between "no token", "invalid token", "degraded token", and
 * "valid token, wrong grant".
 *
 * `enrichmentStatus: "degraded"` is treated as no permissions *regardless*
 * of what `permissions` actually contains -- portcullis never fabricates
 * grants for a degraded token, but this still doesn't trust an empty array
 * alone as "correctly checked and denied": a token that somehow isn't
 * `"ok"` is denied on that basis first, array contents second. A token for
 * another tenant is refused before either.
 */
export function requirePermission(grant: string): preHandlerHookHandler {
  return async (request, reply) => {
    const claims = claimsForRoute(request)
    const authorized = claims?.enrichmentStatus === 'ok' && claims.permissions.includes(grant)
    if (!authorized) {
      return reply.code(403).send({ error: 'forbidden' })
    }
  }
}
