export type AuthstarJwtErrorReason =
  | 'malformed'
  | 'expired'
  | 'signature-invalid'
  | 'unknown-kid'
  | 'wrong-audience'
  | 'wrong-issuer'
  | 'missing-claim'
  | 'key-resolution-failed'
  | 'wrong-algorithm'
  | 'wrong-tenant'

/**
 * A single error type with a discriminated `reason`, not one class per failure mode --
 * lets middleware map failures to HTTP responses (key-resolution-failed -> 503, every
 * other reason -> 401) without a long instanceof chain. The reasons the internal JWT's
 * contract names are those of clients/conformance/README.md; `wrong-audience` and
 * `wrong-issuer` are the session JWT's own.
 */
export class AuthstarJwtError extends Error {
  readonly reason: AuthstarJwtErrorReason

  constructor(reason: AuthstarJwtErrorReason, message: string, options?: { cause?: unknown }) {
    super(message, options)
    this.name = 'AuthstarJwtError'
    this.reason = reason
  }
}
