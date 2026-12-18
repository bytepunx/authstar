import fp from 'fastify-plugin'
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify'
import {
  verifyInternalJwt,
  extractBearerToken,
  isAuthstarJwtError,
  type AuthstarJwtErrorReason,
  type InternalClaims,
  type JWTVerifyGetKey,
} from '@bytepunx/authstar-core'

declare module 'fastify' {
  interface FastifyRequest {
    /**
     * The verified internal JWT's claims, set once auth succeeds. Undefined on any
     * route where `required: false` and no valid token was presented -- always check
     * for its presence rather than assuming it's set, even on a route you expect to be
     * authenticated (a misconfigured `required: false` elsewhere is a config error you
     * want to notice, not a null-deref you want to survive silently).
     */
    authstar?: InternalClaims
  }
}

export interface AuthstarFastifyOptions {
  /**
   * Resolves which tenant's verification key(s) to use for a given request --
   * portcullis's internal JWT carries no `iss`/`aud` in its payload (see
   * @bytepunx/authstar-core's README), so this plugin doesn't infer the tenant itself.
   * A service reached at a tenant-branded host can just return the same
   * `jwksKeyProvider`/`staticKeyProvider` result every time. A service with no such
   * signal (tower/keep/herald: one shared deployment for every tenant) should return
   * the same `perTenantJwksKeyProvider(baseDomain)` instance every time instead -- it
   * resolves the tenant itself, per request, from the token's own header (ADR 0089), so
   * this hook has nothing tenant-specific left to do.
   */
  getKeyForRequest: (request: FastifyRequest) => JWTVerifyGetKey | Promise<JWTVerifyGetKey>
  /**
   * true (default): missing/invalid tokens get a 401 automatically. false: verification
   * failures are swallowed and `request.authstar` is simply left undefined, so routes
   * that mix public and authenticated behavior can check it themselves.
   */
  required?: boolean
  /** Forwarded to verifyInternalJwt -- see its own doc comment. Default 5s. */
  clockToleranceSeconds?: number
  /**
   * The tenant slug a request must carry, forwarded to verifyInternalJwt as
   * `expectedTenant`: a token for another tenant gets a 401 with reason `wrong-tenant`.
   * A service reached at one tenant's host returns that tenant. Left out, or answering
   * undefined, any tenant's token whose key `getKeyForRequest` resolves is accepted, as
   * before.
   */
  expectedTenantForRequest?: (request: FastifyRequest) => string | undefined | Promise<string | undefined>
}

function statusForReason(reason: AuthstarJwtErrorReason): number {
  return reason === 'key-resolution-failed' ? 503 : 401
}

// A 401 names the scheme it wants, as RFC 6750 asks and clients/conformance/README.md's
// middleware answers say; a 503 (keys unreadable) is not a challenge.
async function refuse(reply: FastifyReply, reason: AuthstarJwtErrorReason): Promise<void> {
  const status = statusForReason(reason)
  if (status === 401) reply.header('www-authenticate', 'Bearer')
  await reply.code(status).send({ error: 'unauthorized', reason })
}

const authstarFastifyPlugin: FastifyPluginAsync<AuthstarFastifyOptions> = async (fastify, options) => {
  const required = options.required ?? true

  fastify.decorateRequest('authstar', undefined)

  fastify.addHook('preHandler', async (request, reply) => {
    let token: string
    try {
      token = extractBearerToken(request.headers.authorization)
    } catch (err) {
      if (!required) return
      await refuse(reply, isAuthstarJwtError(err) ? err.reason : 'malformed')
      return
    }

    try {
      const getKey = await options.getKeyForRequest(request)
      const expectedTenant = await options.expectedTenantForRequest?.(request)
      request.authstar = await verifyInternalJwt(token, getKey, {
        clockToleranceSeconds: options.clockToleranceSeconds,
        expectedTenant,
      })
    } catch (err) {
      if (!required) return
      await refuse(reply, isAuthstarJwtError(err) ? err.reason : 'malformed')
    }
  })
}

export default fp(authstarFastifyPlugin, {
  name: '@bytepunx/authstar-fastify',
})
