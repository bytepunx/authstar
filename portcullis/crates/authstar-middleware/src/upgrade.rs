//! `/_authstar/upgrade` and its return pages (ADR 0065, ADR 0066): proxied to the
//! installation-wide `web` upstream (`webUpstream`) on the same path, so the browser stays on
//! the host the user came from. Unlike `/oauth2/select` these routes are protected: the caller
//! must wrap [`upgrade_routes`] in [`crate::router::apply_auth_gate`], so a request reaching
//! [`upgrade_handler`] carries the gate's [`ForwardContext`] and its internal JWT, which web uses
//! to call keep's `plan-mappings` and `checkout-sessions` routes.
//!
//! There is no fallback page (ADR 0065): an unreachable web answers 502, a timed-out one 504, as
//! any upstream does (Story 011), and a bundle with no `webUpstream` answers 503. Web's own
//! response, including a 303 to Stripe Checkout and every `Set-Cookie`, reaches the browser
//! unchanged, which is why the forward uses `proxy_http_client` (redirects never followed).

use std::net::SocketAddr;
use std::sync::Arc;
use std::time::Duration;

use axum::body::Body;
use axum::extract::{ConnectInfo, Request, State};
use axum::http::{header, HeaderMap, HeaderName, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use axum::Router;

use crate::context::ForwardContext;
use crate::state::PortcullisState;

/// The hosted upgrade page (`GET` lists plans, `POST` is its form action).
pub const UPGRADE_PATH: &str = "/_authstar/upgrade";
/// Stripe Checkout's `success_url` lands here.
pub const UPGRADE_SUCCESS_PATH: &str = "/_authstar/upgrade/success";
/// Stripe Checkout's `cancel_url` lands here.
pub const UPGRADE_CANCELLED_PATH: &str = "/_authstar/upgrade/cancelled";

/// The largest request body forwarded to web: the page's form posts a plan mapping id, nothing more.
const MAX_BODY_BYTES: usize = 64 * 1024;

const HOP_BY_HOP: &[&str] = &[
    "connection",
    "keep-alive",
    "transfer-encoding",
    "upgrade",
    "proxy-authorization",
    "proxy-authenticate",
    "te",
    "trailers",
];

/// The upgrade routes, unguarded; wrap them in `apply_auth_gate` before merging them.
pub fn upgrade_routes() -> Router<Arc<PortcullisState>> {
    Router::new()
        .route(UPGRADE_PATH, get(upgrade_handler).post(upgrade_handler))
        .route(UPGRADE_SUCCESS_PATH, get(upgrade_handler))
        .route(UPGRADE_CANCELLED_PATH, get(upgrade_handler))
}

/// Forwards the request to `{webUpstream}` on the same path and query, with the gate's internal
/// JWT as `Authorization: Bearer` and the inbound host as `X-Forwarded-Host`.
pub async fn upgrade_handler(State(state): State<Arc<PortcullisState>>, req: Request) -> Response {
    let Some(ctx) = req.extensions().get::<ForwardContext>().cloned() else {
        return error_response(StatusCode::INTERNAL_SERVER_ERROR, "internal server error");
    };
    let Some(web) = state
        .web_upstream
        .as_ref()
        .filter(|w| !w.address.trim().is_empty())
    else {
        return error_response(StatusCode::SERVICE_UNAVAILABLE, "temporarily unavailable");
    };

    let path_and_query = req
        .uri()
        .path_and_query()
        .map(|pq| pq.as_str().to_string())
        .unwrap_or_else(|| req.uri().path().to_string());
    let url = format!("{}{}", web.address.trim_end_matches('/'), path_and_query);

    let client_ip = req
        .extensions()
        .get::<ConnectInfo<SocketAddr>>()
        .map(|ConnectInfo(addr)| addr.ip().to_string());
    let headers = forwarded_headers(req.headers(), &ctx, client_ip);

    let Ok(method) = reqwest::Method::from_bytes(req.method().as_str().as_bytes()) else {
        return error_response(StatusCode::INTERNAL_SERVER_ERROR, "internal server error");
    };
    let body = match axum::body::to_bytes(req.into_body(), MAX_BODY_BYTES).await {
        Ok(b) => b,
        Err(_) => return error_response(StatusCode::PAYLOAD_TOO_LARGE, "request body too large or unreadable"),
    };

    let result = state
        .proxy_http_client
        .request(method, &url)
        .headers(headers)
        .body(body)
        .timeout(Duration::from_secs(web.timeout))
        .send()
        .await;

    match result {
        Ok(resp) => relay_response(resp).await,
        Err(e) if e.is_timeout() => {
            tracing::warn!(
                tenant = %ctx.tenant_slug,
                err = %e,
                "web upstream timed out on upgrade page"
            );
            error_response(StatusCode::GATEWAY_TIMEOUT, "upstream timeout")
        }
        Err(e) => {
            tracing::warn!(
                tenant = %ctx.tenant_slug,
                err = %e,
                "web upstream unreachable on upgrade page"
            );
            error_response(StatusCode::BAD_GATEWAY, "upstream unavailable")
        }
    }
}

fn forwarded_headers(
    inbound: &HeaderMap,
    ctx: &ForwardContext,
    client_ip: Option<String>,
) -> reqwest::header::HeaderMap {
    let mut headers = reqwest::header::HeaderMap::new();
    for (name, value) in inbound {
        let lower = name.as_str();
        if HOP_BY_HOP.contains(&lower) || lower == "authorization" || lower == "host" {
            continue;
        }
        headers.append(name.clone(), value.clone());
    }

    if let Some(token) = &ctx.internal_token {
        if let Ok(value) = HeaderValue::from_str(&format!("Bearer {token}")) {
            headers.insert(header::AUTHORIZATION, value);
        }
    }

    if let Some(host) = inbound.get(header::HOST) {
        headers.insert(HeaderName::from_static("x-forwarded-host"), host.clone());
    }
    // Same fallback as the reverse proxy: TLS ends at the edge in front of portcullis, so the
    // browser's scheme is https unless the edge said otherwise. Web builds Stripe's return URLs
    // from this origin.
    headers
        .entry(HeaderName::from_static("x-forwarded-proto"))
        .or_insert(HeaderValue::from_static("https"));
    if let Some(ip) = client_ip {
        let name = HeaderName::from_static("x-forwarded-for");
        let combined = match headers.get(&name).and_then(|v| v.to_str().ok()) {
            Some(existing) => format!("{existing}, {ip}"),
            None => ip,
        };
        if let Ok(value) = HeaderValue::from_str(&combined) {
            headers.insert(name, value);
        }
    }
    headers
}

async fn relay_response(resp: reqwest::Response) -> Response {
    let status = StatusCode::from_u16(resp.status().as_u16()).unwrap_or(StatusCode::BAD_GATEWAY);
    let mut headers = HeaderMap::new();
    for (name, value) in resp.headers() {
        if HOP_BY_HOP.contains(&name.as_str()) {
            continue;
        }
        // `append`, not `insert`: web may set several cookies in one response.
        headers.append(name.clone(), value.clone());
    }
    let body = match resp.bytes().await {
        Ok(b) => b,
        Err(_) => return error_response(StatusCode::BAD_GATEWAY, "upstream unavailable"),
    };
    let mut response = Response::new(Body::from(body));
    *response.status_mut() = status;
    *response.headers_mut() = headers;
    response
}

fn error_response(status: StatusCode, message: &str) -> Response {
    (
        status,
        [(header::CONTENT_TYPE, "application/json")],
        format!(r#"{{"error":"{message}"}}"#),
    )
        .into_response()
}
