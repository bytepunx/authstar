import type { Context, MiddlewareHandler } from 'hono'
import {
  verifyInternalJwt,
  extractBearerToken,
  AuthstarJwtError,
  type AuthstarJwtErrorReason,
  type InternalClaims,
  type JWTVerifyGetKey,
} from '@bytepunx/authstar-core'

/** The context variables authstarHono sets: give them to `new Hono<{ Variables: AuthstarVariables }>()`. */
export type AuthstarVariables = {
  /**
   * The verified internal JWT's claims, set once auth succeeds. Undefined where
   * `required: false` and no valid token was presented: check for it rather than assume
   * it is set.
   */
  authstar?: InternalClaims
}

/** The environment authstarHono's middleware runs in. */
export type AuthstarEnv = { Variables: AuthstarVariables }

/** Options for authstarHono, the same as the Fastify plugin's. */
export interface AuthstarHonoOptions {
  /**
   * Resolves which tenant's verification key(s) to use for a request. A service at one
   * tenant's host returns the same `jwksKeyProvider`/`staticKeyProvider` result every
   * time; a service shared by every tenant returns the same
   * `perTenantJwksKeyProvider(resolveDomain)` instance, which picks the tenant from the
   * token's own header (ADR 0089).
   */
  getKeyForRequest: (c: Context) => JWTVerifyGetKey | Promise<JWTVerifyGetKey>
  /**
   * true (default): a missing or refused token is answered 401 (503 when the keys cannot
   * be read). false: the request goes on with `authstar` left unset in the context.
   */
  required?: boolean
  /** Forwarded to verifyInternalJwt. Default 5s. */
  clockToleranceSeconds?: number
  /**
   * The tenant slug a request must carry, forwarded to verifyInternalJwt as
   * `expectedTenant`: a token for another tenant gets a 401 with reason `wrong-tenant`.
   * Left out, or answering undefined, any tenant's token whose key resolves is accepted.
   */
  expectedTenantForRequest?: (c: Context) => string | undefined | Promise<string | undefined>
}

function reasonOf(err: unknown): AuthstarJwtErrorReason {
  return err instanceof AuthstarJwtError ? err.reason : 'malformed'
}

// A 401 names the scheme it wants, as RFC 6750 asks and clients/conformance/README.md's
// middleware answers say; a 503 (keys unreadable) is not a challenge.
function refuse(c: Context, reason: AuthstarJwtErrorReason): Response {
  const body = { error: 'unauthorized', reason }
  if (reason === 'key-resolution-failed') return c.json(body, 503)
  return c.json(body, 401, { 'WWW-Authenticate': 'Bearer' })
}

async function authenticate(
  options: AuthstarHonoOptions,
  c: Context,
): Promise<{ claims: InternalClaims } | { reason: AuthstarJwtErrorReason }> {
  let token: string
  try {
    token = extractBearerToken(c.req.header('authorization'))
  } catch (err) {
    return { reason: reasonOf(err) }
  }
  try {
    const getKey = await options.getKeyForRequest(c)
    const expectedTenant = await options.expectedTenantForRequest?.(c)
    const claims = await verifyInternalJwt(token, getKey, {
      clockToleranceSeconds: options.clockToleranceSeconds,
      expectedTenant,
    })
    return { claims }
  } catch (err) {
    return { reason: reasonOf(err) }
  }
}

/** Hono middleware that verifies the internal JWT and sets its claims as the context's `authstar`. */
export function authstarHono(options: AuthstarHonoOptions): MiddlewareHandler<AuthstarEnv> {
  const required = options.required ?? true
  return async (c, next) => {
    const outcome = await authenticate(options, c)
    if ('claims' in outcome) {
      c.set('authstar', outcome.claims)
    } else if (required) {
      return refuse(c, outcome.reason)
    }
    await next()
  }
}

/** The verified claims authstarHono set in the context, or undefined when it set none. */
export function getAuthstarClaims(c: Context): InternalClaims | undefined {
  return c.get('authstar') as InternalClaims | undefined
}
