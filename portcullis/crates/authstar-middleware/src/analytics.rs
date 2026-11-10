//! Fire-and-forget analytics dispatch to lookout (design/stories/proxy/020-analytics-event-ingestion.md,
//! ADR 0035, ADR 0058).
//!
//! Portcullis posts each auth-funnel event to lookout's `POST /events`
//! (design/stories/lookout/001-ingestion-contract.md) in lookout's ingestion shape: `tenant`,
//! `application`, `eventType`, `identityHash` only when a session is known, and the type's own
//! fields. Never an IP address and never an `accountId`.
//!
//! The post runs on its own spawned task and is never awaited by the request that emitted it,
//! so a slow, refusing, or absent lookout never delays or changes a response. A failure is
//! logged at `debug` and dropped: analytics is best-effort by design (Story 020).
//!
//! Lookout is reached over plain in-cluster HTTP with the same `http_client` keep's webhook
//! forwarding uses; lookout terminates no SPIFFE mTLS today.

use std::time::Duration;

use serde::Serialize;
use serde_json::{Map, Value};

/// How long one post to lookout may take before it is dropped. It bounds the background task
/// only; no request ever waits on it.
pub const EMIT_TIMEOUT: Duration = Duration::from_secs(2);

/// ADR 0058's coarse failure category for `auth.login-failed`. Never the raw provider error.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum LoginFailureReason {
    StateMismatch,
    PkceMissing,
    TokenExchangeFailed,
    UserinfoFailed,
    IncompleteProfile,
}

/// One server-side auth-funnel event, with the fields ADR 0058 gives its type.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum AuthEvent {
    /// A session was issued at the OAuth2 callback.
    LoginSucceeded { idp: String },
    /// The callback failed for one of ADR 0058's reasons.
    LoginFailed {
        idp: String,
        reason: LoginFailureReason,
    },
    /// Tower's login-time resolution created a new account (`isNewAccount: true`).
    SignupCompleted { idp: String },
    /// The user logged out.
    Logout,
}

impl AuthEvent {
    /// The event's `eventType` as lookout and chronicle name it.
    pub fn event_type(&self) -> &'static str {
        match self {
            AuthEvent::LoginSucceeded { .. } => "auth.login-succeeded",
            AuthEvent::LoginFailed { .. } => "auth.login-failed",
            AuthEvent::SignupCompleted { .. } => "auth.signup-completed",
            AuthEvent::Logout => "auth.logout",
        }
    }

    fn type_fields(&self, body: &mut Map<String, Value>) {
        match self {
            AuthEvent::LoginSucceeded { idp } | AuthEvent::SignupCompleted { idp } => {
                body.insert("idp".into(), Value::String(idp.clone()));
            }
            AuthEvent::LoginFailed { idp, reason } => {
                body.insert("idp".into(), Value::String(idp.clone()));
                body.insert(
                    "reason".into(),
                    serde_json::to_value(reason).unwrap_or(Value::Null),
                );
            }
            AuthEvent::Logout => {}
        }
    }
}

/// Where an event happened and who it was about, as portcullis resolved it.
#[derive(Debug, Clone, Copy)]
pub struct EventContext<'a> {
    pub tenant: &'a str,
    pub application: &'a str,
    /// The session's identity hash, or `None` when no session is known: the field is then left
    /// out of the body entirely, never sent as null.
    pub identity_hash: Option<&'a str>,
}

/// Builds the JSON body lookout's `POST /events` takes for `event` in `ctx`.
pub fn event_body(ctx: EventContext<'_>, event: &AuthEvent) -> Value {
    let mut body = Map::new();
    body.insert("tenant".into(), Value::String(ctx.tenant.to_string()));
    body.insert(
        "application".into(),
        Value::String(ctx.application.to_string()),
    );
    body.insert(
        "eventType".into(),
        Value::String(event.event_type().to_string()),
    );
    if let Some(hash) = ctx.identity_hash {
        body.insert("identityHash".into(), Value::String(hash.to_string()));
    }
    event.type_fields(&mut body);
    Value::Object(body)
}

/// Posts auth-funnel events to lookout without the caller waiting.
#[derive(Clone)]
pub struct AnalyticsEmitter {
    client: reqwest::Client,
    events_url: Option<String>,
    timeout: Duration,
}

impl AnalyticsEmitter {
    /// An emitter posting to `{lookout_base_url}/events`; an empty base URL makes it disabled.
    pub fn new(client: reqwest::Client, lookout_base_url: &str) -> Self {
        let base = lookout_base_url.trim_end_matches('/');
        Self {
            client,
            events_url: (!base.is_empty()).then(|| format!("{base}/events")),
            timeout: EMIT_TIMEOUT,
        }
    }

    /// An emitter that sends nothing, for a bundle with no `lookoutUpstream`.
    pub fn disabled() -> Self {
        Self::new(reqwest::Client::new(), "")
    }

    /// Whether a lookout upstream is configured.
    pub fn is_enabled(&self) -> bool {
        self.events_url.is_some()
    }

    /// Posts `event` to lookout on a spawned task and returns at once. A disabled emitter sends
    /// nothing. Must be called inside a tokio runtime.
    pub fn emit(&self, ctx: EventContext<'_>, event: AuthEvent) {
        let Some(url) = self.events_url.clone() else {
            return;
        };
        let event_type = event.event_type();
        let tenant = ctx.tenant.to_string();
        let body = event_body(ctx, &event);
        let request = self.client.post(url).timeout(self.timeout).json(&body);
        tokio::spawn(async move {
            match request.send().await {
                Ok(resp) if resp.status().is_success() => {}
                Ok(resp) => {
                    tracing::debug!(
                        component = "analytics",
                        tenant = %tenant,
                        event_type,
                        status = resp.status().as_u16(),
                        "lookout rejected analytics event"
                    );
                }
                Err(err) => {
                    tracing::debug!(
                        component = "analytics",
                        tenant = %tenant,
                        event_type,
                        err = %err,
                        "analytics event not delivered to lookout"
                    );
                }
            }
        });
    }
}

impl std::fmt::Debug for AnalyticsEmitter {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("AnalyticsEmitter")
            .field("events_url", &self.events_url)
            .field("timeout", &self.timeout)
            .finish()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn ctx(identity_hash: Option<&str>) -> EventContext<'_> {
        EventContext {
            tenant: "acme",
            application: "app",
            identity_hash,
        }
    }

    #[test]
    fn login_succeeded_carries_idp_and_identity_hash() {
        let body = event_body(
            ctx(Some("h1")),
            &AuthEvent::LoginSucceeded { idp: "dex".into() },
        );
        assert_eq!(
            body,
            json!({
                "tenant": "acme",
                "application": "app",
                "eventType": "auth.login-succeeded",
                "identityHash": "h1",
                "idp": "dex",
            })
        );
    }

    #[test]
    fn login_failed_carries_a_snake_case_reason() {
        let body = event_body(
            ctx(None),
            &AuthEvent::LoginFailed {
                idp: "dex".into(),
                reason: LoginFailureReason::TokenExchangeFailed,
            },
        );
        assert_eq!(body["eventType"], "auth.login-failed");
        assert_eq!(body["reason"], "token_exchange_failed");
        assert!(body.get("identityHash").is_none());
    }

    #[test]
    fn every_reason_serializes_to_an_adr_0058_category() {
        let all = [
            (LoginFailureReason::StateMismatch, "state_mismatch"),
            (LoginFailureReason::PkceMissing, "pkce_missing"),
            (LoginFailureReason::TokenExchangeFailed, "token_exchange_failed"),
            (LoginFailureReason::UserinfoFailed, "userinfo_failed"),
            (LoginFailureReason::IncompleteProfile, "incomplete_profile"),
        ];
        for (reason, name) in all {
            assert_eq!(serde_json::to_value(reason).unwrap(), json!(name));
        }
    }

    #[test]
    fn logout_without_a_session_has_no_identity_hash_and_no_idp() {
        let body = event_body(ctx(None), &AuthEvent::Logout);
        assert_eq!(
            body,
            json!({ "tenant": "acme", "application": "app", "eventType": "auth.logout" })
        );
    }

    #[test]
    fn signup_completed_names_its_type() {
        let body = event_body(
            ctx(Some("h1")),
            &AuthEvent::SignupCompleted { idp: "dex".into() },
        );
        assert_eq!(body["eventType"], "auth.signup-completed");
        assert_eq!(body["idp"], "dex");
    }

    #[test]
    fn an_empty_base_url_disables_the_emitter() {
        assert!(!AnalyticsEmitter::new(reqwest::Client::new(), "").is_enabled());
        assert!(AnalyticsEmitter::new(reqwest::Client::new(), "http://lookout:3000/").is_enabled());
    }
}
