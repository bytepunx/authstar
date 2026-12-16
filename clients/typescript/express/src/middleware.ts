import type { NextFunction, Request, RequestHandler, Response } from 'express'
import {
  verifyInternalJwt,
  extractBearerToken,
  AuthstarJwtError,
  type AuthstarJwtErrorReason,
  type InternalClaims,
  type JWTVerifyGetKey,
} from '@bytepunx/authstar-core'

declare global {
  // Express's 4 and 5 types alike build their Request on this global namespace's.
  namespace Express {
    interface Request {
      /**
       * The verified internal JWT's claims, set once auth succeeds. Undefined where
       * `required: false` and no valid token was presented: check for it rather than
       * assume it is set.
       */
      authstar?: InternalClaims
    }
  }
}

/** Options for authstarExpress, the same as the Fastify plugin's. */
export interface AuthstarExpressOptions {
  /**
   * Resolves which tenant's verification key(s) to use for a request. A service at one
   * tenant's host returns the same `jwksKeyProvider`/`staticKeyProvider` result every
   * time; a service shared by every tenant returns the same
   * `perTenantJwksKeyProvider(resolveDomain)` instance, which picks the tenant from the
   * token's own header (ADR 0089).
   */
  getKeyForRequest: (request: Request) => JWTVerifyGetKey | Promise<JWTVerifyGetKey>
  /**
   * true (default): a missing or refused token is answered 401 (503 when the keys cannot
   * be read). false: the request goes on with `request.authstar` left undefined.
   */
  required?: boolean
  /** Forwarded to verifyInternalJwt. Default 5s. */
  clockToleranceSeconds?: number
  /**
   * The tenant slug a request must carry, forwarded to verifyInternalJwt as
   * `expectedTenant`: a token for another tenant gets a 401 with reason `wrong-tenant`.
   * Left out, or answering undefined, any tenant's token whose key resolves is accepted.
   */
  expectedTenantForRequest?: (request: Request) => string | undefined | Promise<string | undefined>
}

function reasonOf(err: unknown): AuthstarJwtErrorReason {
  return err instanceof AuthstarJwtError ? err.reason : 'malformed'
}

// A 401 names the scheme it wants, as RFC 6750 asks and clients/conformance/README.md's
// middleware answers say; a 503 (keys unreadable) is not a challenge.
function refuse(response: Response, reason: AuthstarJwtErrorReason): void {
  const status = reason === 'key-resolution-failed' ? 503 : 401
  if (status === 401) response.setHeader('WWW-Authenticate', 'Bearer')
  response.status(status).json({ error: 'unauthorized', reason })
}

async function authenticate(
  options: AuthstarExpressOptions,
  request: Request,
): Promise<{ claims: InternalClaims } | { reason: AuthstarJwtErrorReason }> {
  let token: string
  try {
    token = extractBearerToken(request.headers.authorization)
  } catch (err) {
    return { reason: reasonOf(err) }
  }
  try {
    const getKey = await options.getKeyForRequest(request)
    const expectedTenant = await options.expectedTenantForRequest?.(request)
    const claims = await verifyInternalJwt(token, getKey, {
      clockToleranceSeconds: options.clockToleranceSeconds,
      expectedTenant,
    })
    return { claims }
  } catch (err) {
    return { reason: reasonOf(err) }
  }
}

/** Express middleware that verifies the internal JWT and sets its claims on `request.authstar`. */
export function authstarExpress(options: AuthstarExpressOptions): RequestHandler {
  const required = options.required ?? true
  // Not an async handler: Express 4 does not catch a rejected promise, so every failure is
  // settled here and handed to next() or answered.
  return (request: Request, response: Response, next: NextFunction): void => {
    authenticate(options, request).then(
      (outcome) => {
        if ('claims' in outcome) {
          request.authstar = outcome.claims
          next()
        } else if (required) {
          refuse(response, outcome.reason)
        } else {
          next()
        }
      },
      (err: unknown) => next(err),
    )
  }
}

/** The verified claims authstarExpress set on the request, or undefined when it set none. */
export function getAuthstarClaims(request: Request): InternalClaims | undefined {
  return request.authstar
}
