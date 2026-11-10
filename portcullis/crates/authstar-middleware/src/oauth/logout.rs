//! Logout (Story 016): clears the `jwt` cookie and redirects to `/`. No server-side session
//! state to invalidate (JWTs stay stateless) — a compromised token remains valid until natural
//! expiry or a `Deny` from tower catches it, an accepted trade-off per ADR 0001/0003.
//!
//! Each logout is posted to lookout as `auth.logout` (Story 020, ADR 0058), fire and forget,
//! carrying the session's identity hash only when the cookie it clears still verifies.

use std::sync::Arc;

use axum::body::Body;
use axum::extract::State;
use axum::http::{header, HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};

use crate::analytics::{AuthEvent, EventContext};
use crate::cookies::{expired_cookie, read_cookie_from_headers};
use crate::jwt::session::verify_session;
use crate::keys::EcKeyPair;
use crate::state::{PortcullisState, TenantRuntime};

const SESSION_COOKIE_NAME: &str = "jwt";

pub async fn logout_handler(
    State(state): State<Arc<PortcullisState>>,
    headers: HeaderMap,
) -> Response {
    let Some(host) = headers.get(header::HOST).and_then(|v| v.to_str().ok()) else {
        return not_found();
    };
    // Accessible without authentication and even with an invalid/expired JWT — works purely off
    // the resolved tenant's cookie path/domain, not off any claim.
    let Some((tenant, application)) = state.resolve_host(host) else {
        return not_found();
    };

    let identity_hash = verified_identity_hash(tenant, &headers);
    state.analytics.emit(
        EventContext {
            tenant: &tenant.slug,
            application: &application.slug,
            identity_hash: identity_hash.as_deref(),
        },
        AuthEvent::Logout,
    );

    let cookie = expired_cookie("jwt", &tenant.cookie.path, Some(&tenant.cookie.domain));

    Response::builder()
        .status(StatusCode::FOUND)
        .header(header::LOCATION, "/")
        .header(header::SET_COOKIE, cookie)
        .body(Body::empty())
        .unwrap()
        .into_response()
}

/// The identity hash of the session cookie being cleared, when it verifies against any of the
/// tenant's in-window session keys; `None` for no cookie, or one that is expired or forged.
fn verified_identity_hash(tenant: &TenantRuntime, headers: &HeaderMap) -> Option<String> {
    let token = read_cookie_from_headers(headers, SESSION_COOKIE_NAME)?;
    let keys: Vec<&EcKeyPair> = tenant.session_keys.all().map(|k| k.as_ref()).collect();
    if keys.is_empty() {
        return None;
    }
    verify_session(&token, &keys, &tenant.jwt.issuer, &tenant.jwt.audience)
        .ok()
        .map(|claims| claims.identity_hash)
}

fn not_found() -> Response {
    (
        StatusCode::NOT_FOUND,
        [(header::CONTENT_TYPE, "application/json")],
        r#"{"error":"not found"}"#,
    )
        .into_response()
}
