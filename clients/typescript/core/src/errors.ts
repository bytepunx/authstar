const REASONS = [
  'malformed',
  'expired',
  'signature-invalid',
  'unknown-kid',
  'wrong-audience',
  'wrong-issuer',
  'missing-claim',
  'key-resolution-failed',
  'wrong-algorithm',
  'wrong-tenant',
] as const

export type AuthstarJwtErrorReason = (typeof REASONS)[number]

const REASON_SET: ReadonlySet<unknown> = new Set(REASONS)

// A global symbol, so that every copy of core -- this package, and the copy each
// framework package bundles -- brands its errors with the same key.
const BRAND = Symbol.for('@bytepunx/authstar-core/AuthstarJwtError')

/**
 * Whether `err` is an AuthstarJwtError from any copy of core: one carrying core's brand,
 * or, for a copy that predates the brand (core 2.1.0 and earlier), one named
 * `AuthstarJwtError` whose `reason` is an AuthstarJwtErrorReason.
 */
export function isAuthstarJwtError(err: unknown): err is AuthstarJwtError {
  if (typeof err !== 'object' || err === null) return false
  const candidate = err as { [BRAND]?: unknown; name?: unknown; reason?: unknown }
  if (candidate[BRAND] === true) return REASON_SET.has(candidate.reason)
  return candidate.name === 'AuthstarJwtError' && REASON_SET.has(candidate.reason)
}

/**
 * A single error type with a discriminated `reason`, not one class per failure mode --
 * lets middleware map failures to HTTP responses (key-resolution-failed -> 503, every
 * other reason -> 401) without a long instanceof chain. The reasons the internal JWT's
 * contract names are those of clients/conformance/README.md; `wrong-audience` and
 * `wrong-issuer` are the session JWT's own.
 *
 * `instanceof AuthstarJwtError` holds for an error from any copy of core, as
 * isAuthstarJwtError decides, because each framework package bundles its own copy.
 */
export class AuthstarJwtError extends Error {
  readonly reason: AuthstarJwtErrorReason

  constructor(reason: AuthstarJwtErrorReason, message: string, options?: { cause?: unknown }) {
    super(message, options)
    this.name = 'AuthstarJwtError'
    this.reason = reason
  }

  static [Symbol.hasInstance](value: unknown): boolean {
    // A subclass keeps the ordinary prototype-chain check.
    if (this !== AuthstarJwtError) return Function.prototype[Symbol.hasInstance].call(this, value)
    return isAuthstarJwtError(value)
  }
}

Object.defineProperty(AuthstarJwtError.prototype, BRAND, { value: true })
