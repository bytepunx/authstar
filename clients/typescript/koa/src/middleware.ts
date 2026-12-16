import type { Context, Middleware, ParameterizedContext } from 'koa'
import {
  verifyInternalJwt,
  extractBearerToken,
  AuthstarJwtError,
  type AuthstarJwtErrorReason,
  type InternalClaims,
  type JWTVerifyGetKey,
} from '@bytepunx/authstar-core'

/** The state authstarKoa sets on `ctx.state`: give it to `new Koa<AuthstarState>()`. */
export type AuthstarState = {
  /**
   * The verified internal JWT's claims, set once auth succeeds. Undefined where
   * `required: false` and no valid token was presented: check for it rather than assume
   * it is set.
   */
  authstar?: InternalClaims
}

/** Options for authstarKoa, the same as the Fastify plugin's. */
export interface AuthstarKoaOptions {
  /**
   * Resolves which tenant's verification key(s) to use for a request. A service at one
   * tenant's host returns the same `jwksKeyProvider`/`staticKeyProvider` result every
   * time; a service shared by every tenant returns the same
   * `perTenantJwksKeyProvider(resolveDomain)` instance, which picks the tenant from the
   * token's own header (ADR 0089).
   */
  getKeyForRequest: (ctx: Context) => JWTVerifyGetKey | Promise<JWTVerifyGetKey>
  /**
   * true (default): a missing or refused token is answered 401 (503 when the keys cannot
   * be read). false: the request goes on with `ctx.state.authstar` left unset.
   */
  required?: boolean
  /** Forwarded to verifyInternalJwt. Default 5s. */
  clockToleranceSeconds?: number
  /**
   * The tenant slug a request must carry, forwarded to verifyInternalJwt as
   * `expectedTenant`: a token for another tenant gets a 401 with reason `wrong-tenant`.
   * Left out, or answering undefined, any tenant's token whose key resolves is accepted.
   */
  expectedTenantForRequest?: (ctx: Context) => string | undefined | Promise<string | undefined>
}

function reasonOf(err: unknown): AuthstarJwtErrorReason {
  return err instanceof AuthstarJwtError ? err.reason : 'malformed'
}

// A 401 names the scheme it wants, as RFC 6750 asks and clients/conformance/README.md's
// middleware answers say; a 503 (keys unreadable) is not a challenge.
function refuse(ctx: Context, reason: AuthstarJwtErrorReason): void {
  const status = reason === 'key-resolution-failed' ? 503 : 401
  if (status === 401) ctx.set('WWW-Authenticate', 'Bearer')
  ctx.status = status
  ctx.body = { error: 'unauthorized', reason }
}

async function authenticate(
  options: AuthstarKoaOptions,
  ctx: Context,
): Promise<{ claims: InternalClaims } | { reason: AuthstarJwtErrorReason }> {
  let token: string
  try {
    token = extractBearerToken(ctx.get('authorization'))
  } catch (err) {
    return { reason: reasonOf(err) }
  }
  try {
    const getKey = await options.getKeyForRequest(ctx)
    const expectedTenant = await options.expectedTenantForRequest?.(ctx)
    const claims = await verifyInternalJwt(token, getKey, {
      clockToleranceSeconds: options.clockToleranceSeconds,
      expectedTenant,
    })
    return { claims }
  } catch (err) {
    return { reason: reasonOf(err) }
  }
}

/** Koa middleware that verifies the internal JWT and sets its claims on `ctx.state.authstar`. */
export function authstarKoa(options: AuthstarKoaOptions): Middleware<AuthstarState> {
  const required = options.required ?? true
  return async (ctx, next) => {
    // Only the authentication outcome is answered here; an error thrown further down the
    // chain by next() propagates to Koa's own error handling untouched.
    const outcome = await authenticate(options, ctx)
    if ('claims' in outcome) {
      ctx.state.authstar = outcome.claims
    } else if (required) {
      refuse(ctx, outcome.reason)
      return
    }
    await next()
  }
}

/** The verified claims authstarKoa set on `ctx.state`, or undefined when it set none. */
export function getAuthstarClaims(ctx: ParameterizedContext<AuthstarState> | Context): InternalClaims | undefined {
  return (ctx.state as AuthstarState).authstar
}
