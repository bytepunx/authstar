import { jwtVerify, decodeProtectedHeader, errors as joseErrors, type JWTVerifyGetKey } from 'jose'
import type { EnrichmentStatus, InternalClaims, SessionClaims } from './types.js'
import { AuthstarJwtError, isAuthstarJwtError } from './errors.js'

// jose's own error `.code` is more stable across versions than `instanceof` against a
// specific exported class -- this is the same reasoning signet-clients' own TypeScript
// package uses elsewhere in this org for mapping a third-party library's errors onto a
// stable, local error surface.
function mapJoseError(err: unknown): AuthstarJwtError {
  // A getKey callback (e.g. perTenantJwksKeyProvider) can throw its own AuthstarJwtError
  // before jose ever gets involved -- pass it through as-is rather than falling into the
  // generic 'malformed' branch below and losing the real reason. It may come from another
  // copy of core, such as the published package beside a framework package's bundled one.
  if (isAuthstarJwtError(err)) {
    return err
  }
  if (err instanceof joseErrors.JWTExpired) {
    return new AuthstarJwtError('expired', 'token has expired', { cause: err })
  }
  if (err instanceof joseErrors.JWTClaimValidationFailed) {
    const reason = err.claim === 'iss' ? 'wrong-issuer' : err.claim === 'aud' ? 'wrong-audience' : 'malformed'
    return new AuthstarJwtError(reason, `claim validation failed: ${err.claim}`, { cause: err })
  }
  if (err instanceof joseErrors.JOSEAlgNotAllowed) {
    return new AuthstarJwtError('wrong-algorithm', 'token algorithm is not ES256', { cause: err })
  }
  if (err instanceof joseErrors.JWSSignatureVerificationFailed) {
    return new AuthstarJwtError('signature-invalid', 'signature verification failed', { cause: err })
  }
  if (err instanceof joseErrors.JWKSNoMatchingKey) {
    return new AuthstarJwtError('unknown-kid', 'no key matches this token\'s kid', { cause: err })
  }
  if (err instanceof joseErrors.JWKSTimeout || err instanceof joseErrors.JWKSInvalid) {
    return new AuthstarJwtError('key-resolution-failed', 'failed to resolve a verification key', { cause: err })
  }
  return new AuthstarJwtError('malformed', err instanceof Error ? err.message : 'invalid token', { cause: err })
}

export interface VerifySessionJwtOptions {
  /** Expected `iss` claim, e.g. "https://acme.authstar.app". */
  issuer: string
  /** Expected `aud` claim -- the tenant slug, e.g. "acme". */
  audience: string
  /**
   * jose's own clock-skew allowance, in seconds. Default 5s. Keep this small: the
   * internal JWT's own 60-second TTL (see InternalClaims's doc comment) means generous
   * skew tolerance meaningfully erodes its already-short validity window.
   */
  clockToleranceSeconds?: number
  /** The time to verify at, such as a conformance vector's. Default: the clock. */
  currentDate?: Date
}

/** Verifies the long-lived `jwt` session cookie. See SessionClaims's doc comment. */
export async function verifySessionJwt(
  token: string,
  getKey: JWTVerifyGetKey,
  options: VerifySessionJwtOptions,
): Promise<SessionClaims> {
  const { payload } = await jwtVerify(token, getKey, {
    issuer: options.issuer,
    audience: options.audience,
    algorithms: ['ES256'],
    clockTolerance: options.clockToleranceSeconds ?? 5,
    currentDate: options.currentDate,
  }).catch((err: unknown) => {
    throw mapJoseError(err)
  })

  if (typeof payload.sub !== 'string' || typeof payload.idp !== 'string' || typeof payload.identityHash !== 'string') {
    throw new AuthstarJwtError('missing-claim', 'session JWT missing a required claim (sub/idp/identityHash)')
  }

  return {
    sub: payload.sub,
    idp: payload.idp as string,
    identityHash: payload.identityHash as string,
    iss: payload.iss as string,
    aud: payload.aud as string,
    iat: payload.iat as number,
    exp: payload.exp as number,
  }
}

export interface VerifyInternalJwtOptions {
  /** See VerifySessionJwtOptions.clockToleranceSeconds -- same default, same reasoning. */
  clockToleranceSeconds?: number
  /** The time to verify at, such as a conformance vector's. Default: the clock. */
  currentDate?: Date
  /**
   * The tenant slug the caller serves. When given, a token whose header `tenant` is
   * another is refused `wrong-tenant`, and one with no `tenant` `missing-claim`, before
   * any key is looked up (clients/conformance/README.md). When left out, any tenant's
   * token whose key `getKey` resolves verifies, as before.
   */
  expectedTenant?: string
}

// Checks what the unverified header decides before any key is looked up: the algorithm,
// and the tenant when the caller names one. Refusing on an unverified value is safe, as
// `kid`-based key choice is: a forged header can only make a token fail. A token whose
// header does not decode is refused as malformed here.
function checkHeader(token: string, expectedTenant: string | undefined): void {
  let header: Record<string, unknown>
  try {
    header = decodeProtectedHeader(token)
  } catch (err) {
    throw new AuthstarJwtError('malformed', err instanceof Error ? err.message : 'invalid token', { cause: err })
  }
  if (header.alg !== 'ES256') {
    throw new AuthstarJwtError('wrong-algorithm', `token algorithm is ${JSON.stringify(header.alg)}, not ES256`)
  }
  if (expectedTenant === undefined) return
  const tenant = header.tenant
  if (typeof tenant !== 'string' || tenant.length === 0) {
    throw new AuthstarJwtError('missing-claim', 'internal JWT header missing tenant claim')
  }
  if (tenant !== expectedTenant) {
    throw new AuthstarJwtError('wrong-tenant', `token is for tenant ${JSON.stringify(tenant)}, not ${JSON.stringify(expectedTenant)}`)
  }
}

/**
 * Verifies the short-lived, upstream-facing internal JWT. See InternalClaims's own
 * doc comment for the enrichmentStatus/fail-open contract -- this function returns a
 * "degraded" token successfully (it's a real, valid, portcullis-signed token), it's the
 * caller's job to decide what a degraded identity is allowed to do.
 *
 * No issuer/audience check here: the internal JWT carries neither claim (confirmed
 * against authstar-middleware's own InternalClaims struct) -- multi-tenancy is
 * entirely the caller's responsibility, via which tenant's `getKey` it supplies.
 */
// Defensive parse, same posture as the `roles`/`permissions` array fallbacks
// below -- a malformed or missing claim degrades to "no memberships" rather
// than throwing, matching this function's own "verify signature, then be
// lenient about payload shape" contract elsewhere.
function parseOrganizationMemberships(value: unknown): InternalClaims['organizationMemberships'] {
  if (!Array.isArray(value)) return []
  return value.filter((m): m is { organizationId: string, roles: string[] } =>
    typeof m === 'object' && m !== null
    && typeof (m as { organizationId?: unknown }).organizationId === 'string'
    && Array.isArray((m as { roles?: unknown }).roles),
  )
}

export async function verifyInternalJwt(
  token: string,
  getKey: JWTVerifyGetKey,
  options: VerifyInternalJwtOptions = {},
): Promise<InternalClaims> {
  checkHeader(token, options.expectedTenant)
  const { payload, protectedHeader } = await jwtVerify(token, getKey, {
    algorithms: ['ES256'],
    clockTolerance: options.clockToleranceSeconds ?? 5,
    currentDate: options.currentDate,
  }).catch((err: unknown) => {
    throw mapJoseError(err)
  })

  if (typeof payload.sub !== 'string' || typeof payload.idp !== 'string' || typeof payload.identityHash !== 'string') {
    throw new AuthstarJwtError('missing-claim', 'internal JWT missing a required claim (sub/idp/identityHash)')
  }
  const enrichmentStatus = payload.enrichmentStatus
  if (enrichmentStatus !== 'ok' && enrichmentStatus !== 'degraded') {
    throw new AuthstarJwtError('missing-claim', 'internal JWT missing or invalid enrichmentStatus claim')
  }
  // Sourced from the *verified* header (ADR 0089) -- read only now, after jwtVerify has
  // already confirmed the signature, not re-trusted from the pre-verification hint
  // perTenantJwksKeyProvider read to pick a key.
  const tenant = (protectedHeader as { tenant?: unknown }).tenant
  if (typeof tenant !== 'string' || tenant.length === 0) {
    throw new AuthstarJwtError('missing-claim', 'internal JWT header missing tenant claim')
  }

  return {
    sub: payload.sub,
    idp: payload.idp as string,
    identityHash: payload.identityHash as string,
    tenant,
    enrichmentStatus: enrichmentStatus as EnrichmentStatus,
    accountId: typeof payload.accountId === 'string' ? payload.accountId : undefined,
    organizationMemberships: parseOrganizationMemberships(payload.organizationMemberships),
    roles: Array.isArray(payload.roles) ? (payload.roles as string[]) : [],
    permissions: Array.isArray(payload.permissions) ? (payload.permissions as string[]) : [],
    usage: payload.usage,
    isNewAccount: typeof payload.isNewAccount === 'boolean' ? payload.isNewAccount : undefined,
    apiKeyId: typeof payload.apiKeyId === 'string' ? payload.apiKeyId : undefined,
    iat: payload.iat as number,
    exp: payload.exp as number,
  }
}
