// Client-reportable event types this deployment allows through the
// client-facing ingestion path (design/stories/lookout/001-ingestion-contract.md:
// "an allowlisted set of client-reportable event types, not arbitrary
// free-form event names/data"). Lookout has no per-tenant config of its own
// (ADR 0035), so in a real deployment this would be signet-delivered
// config rather than a literal here -- hardcoded for now since no such
// config story exists yet; swapping the source doesn't change any
// validation logic in the route itself (buildApp accepts an override for
// exactly this reason).
export const CLIENT_EVENT_ALLOWLIST: ReadonlySet<string> = new Set([
  'client.page-view',
  'client.button-click',
  'client.form-submit',
  'client.error',
])

// Hard cap on the client-reported `payload` field, enforced by rejecting
// outright, never truncating (Story 001).
export const CLIENT_PAYLOAD_MAX_BYTES = 4096

export function isClientEventType(eventType: string): boolean {
  return eventType.startsWith('client.')
}

// Server-side `auth.*` event types portcullis dispatches (ADR 0035, ADR 0058),
// the same names chronicle recognizes (`chronicle/src/lib/types.ts`). An
// `auth.*` type outside this set is refused rather than stored as an event
// no report reads. buildApp accepts an override, as for the client set.
export const SERVER_AUTH_EVENT_ALLOWLIST: ReadonlySet<string> = new Set([
  'auth.login-succeeded',
  'auth.login-failed',
  'auth.logout',
  'auth.invite-redeemed',
  'auth.signup-completed',
])

// The `auth.*` types that must name the identity provider (ADR 0058).
export const AUTH_EVENT_TYPES_REQUIRING_IDP: ReadonlySet<string> = new Set([
  'auth.login-succeeded',
  'auth.login-failed',
])

// The only `auth.*` type that carries a `reason` (ADR 0058).
export const LOGIN_FAILED_EVENT_TYPE = 'auth.login-failed'

// ADR 0058's coarse failure categories, mapped from Story 006's error table;
// never the raw provider error.
export const LOGIN_FAILURE_REASONS = [
  'state_mismatch',
  'pkce_missing',
  'token_exchange_failed',
  'userinfo_failed',
  'incomplete_profile',
] as const

export function isAuthEventType(eventType: string): boolean {
  return eventType.startsWith('auth.')
}

// The ADR 0058 rule an `auth.*` event breaks, or undefined when it keeps them
// all: its type is on the allowlist, `idp` is present where required, and
// `reason` appears on `auth.login-failed` only. The reason's value is checked
// by the route's schema against LOGIN_FAILURE_REASONS.
export function authEventViolation(
  event: { eventType: string; idp?: string; reason?: string },
  allowlist: ReadonlySet<string>,
): string | undefined {
  if (!allowlist.has(event.eventType)) {
    return `unrecognized auth event type: ${event.eventType}`
  }
  if (AUTH_EVENT_TYPES_REQUIRING_IDP.has(event.eventType) && event.idp === undefined) {
    return `${event.eventType} requires idp`
  }
  if (event.reason !== undefined && event.eventType !== LOGIN_FAILED_EVENT_TYPE) {
    return `reason is allowed only on ${LOGIN_FAILED_EVENT_TYPE}, not ${event.eventType}`
  }
  return undefined
}
