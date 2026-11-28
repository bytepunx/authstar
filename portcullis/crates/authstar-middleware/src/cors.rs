//! CORS (Story 019). `OPTIONS` requests are handled locally (never forwarded upstream);
//! non-preflight requests get CORS headers added to the response if their `Origin` matches the
//! resolved application's configured origin(s).
//!
//! A WebSocket handshake (Story 011a) is the one request this layer refuses: a browser sends its
//! cookies on a cross-site handshake and the protocol has no preflight, so an upgrade whose
//! `Origin` is neither in the application's `cors.origin` nor the application's own origin is
//! answered `403` here, before the gate and the upstream (cross-site WebSocket hijacking). An
//! upgrade with no `Origin`, such as a non-browser client's, goes on to the gate.

use std::sync::Arc;

use axum::extract::{Request, State};
use axum::http::{header, HeaderMap, HeaderValue, Method, StatusCode};
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};

use crate::gate::deny_response;
use crate::state::{ApplicationRuntime, PortcullisState};

const ALLOWED_METHODS: &str = "GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS";
const ALLOWED_HEADERS: &str = "Content-Type, Authorization";
const MAX_AGE: &str = "86400";

/// The scheme assumed when the edge sent no `X-Forwarded-Proto`: TLS terminates in front of
/// portcullis, as the proxy's own `X-Forwarded-Proto` fallback assumes.
const DEFAULT_SCHEME: &str = "https";

pub async fn cors_layer(
    State(state): State<Arc<PortcullisState>>,
    req: Request,
    next: Next,
) -> Response {
    let host = req
        .headers()
        .get(header::HOST)
        .and_then(|v| v.to_str().ok())
        .map(|s| s.to_string());

    let origin = req
        .headers()
        .get(header::ORIGIN)
        .and_then(|v| v.to_str().ok())
        .map(|s| s.to_string());

    let application = host.as_deref().and_then(|h| state.resolve_host(h)).map(|(_, app)| app);

    let matched_origin = application
        .and_then(|app| app.cors.as_ref())
        .zip(origin.as_deref())
        .and_then(|(cors, origin)| {
            if cors.origin.matches(origin) {
                Some(origin.to_string())
            } else {
                None
            }
        });

    if is_websocket_upgrade(req.headers()) {
        if let (Some(app), Some(origin)) = (application, origin.as_deref()) {
            let scheme = request_scheme(req.headers());
            if matched_origin.is_none() && !is_own_origin(app, origin, scheme) {
                return deny_response(StatusCode::FORBIDDEN.as_u16());
            }
        }
    }

    if req.method() == Method::OPTIONS {
        let mut response = StatusCode::NO_CONTENT.into_response();
        if let Some(origin) = matched_origin {
            add_cors_headers(response.headers_mut(), &origin);
        }
        return response;
    }

    let mut response = next.run(req).await;
    if let Some(origin) = matched_origin {
        add_cors_headers(response.headers_mut(), &origin);
    }
    response
}

/// Whether the request asks to upgrade to a WebSocket: `Connection` lists `upgrade` and
/// `Upgrade` lists `websocket`, both case-insensitively.
fn is_websocket_upgrade(headers: &HeaderMap) -> bool {
    header_lists(headers, header::CONNECTION, "upgrade")
        && header_lists(headers, header::UPGRADE, "websocket")
}

fn header_lists(headers: &HeaderMap, name: header::HeaderName, token: &str) -> bool {
    headers
        .get_all(name)
        .iter()
        .filter_map(|v| v.to_str().ok())
        .flat_map(|v| v.split(','))
        .any(|t| t.trim().eq_ignore_ascii_case(token))
}

/// The scheme the client used: the edge's `X-Forwarded-Proto`, else `https`.
fn request_scheme(headers: &HeaderMap) -> &str {
    headers
        .get("x-forwarded-proto")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.split(',').next())
        .map(str::trim)
        .filter(|v| !v.is_empty())
        .unwrap_or(DEFAULT_SCHEME)
}

/// Whether `origin` is the application's own: its `server.publicUrl`, or `scheme://host[:port]`
/// for a host in its `hosts` on the request's scheme.
fn is_own_origin(app: &ApplicationRuntime, origin: &str, scheme: &str) -> bool {
    if origin.eq_ignore_ascii_case(app.public_url.trim_end_matches('/')) {
        return true;
    }
    let Some((origin_scheme, authority)) = origin.split_once("://") else {
        return false;
    };
    if !origin_scheme.eq_ignore_ascii_case(scheme) {
        return false;
    }
    let origin_host = strip_port(authority);
    app.hosts
        .iter()
        .any(|h| strip_port(h).eq_ignore_ascii_case(origin_host))
}

fn strip_port(authority: &str) -> &str {
    if authority.starts_with('[') {
        return authority
            .find(']')
            .map(|end| &authority[..=end])
            .unwrap_or(authority);
    }
    authority.split(':').next().unwrap_or(authority)
}

fn add_cors_headers(headers: &mut axum::http::HeaderMap, origin: &str) {
    if let Ok(value) = HeaderValue::from_str(origin) {
        headers.insert(header::ACCESS_CONTROL_ALLOW_ORIGIN, value);
    }
    headers.insert(
        header::ACCESS_CONTROL_ALLOW_CREDENTIALS,
        HeaderValue::from_static("true"),
    );
    headers.insert(
        header::ACCESS_CONTROL_ALLOW_METHODS,
        HeaderValue::from_static(ALLOWED_METHODS),
    );
    headers.insert(
        header::ACCESS_CONTROL_ALLOW_HEADERS,
        HeaderValue::from_static(ALLOWED_HEADERS),
    );
    headers.insert(
        header::ACCESS_CONTROL_MAX_AGE,
        HeaderValue::from_static(MAX_AGE),
    );
}

#[cfg(test)]
mod tests {
    use super::*;

    fn app(public_url: &str, hosts: &[&str]) -> ApplicationRuntime {
        ApplicationRuntime {
            slug: "app".to_string(),
            hosts: hosts.iter().map(|h| h.to_string()).collect(),
            public_url: public_url.to_string(),
            upstream: serde_json::from_value(serde_json::json!({ "base": "http://upstream" }))
                .unwrap(),
            cors: None,
            exempt: Vec::new(),
            login_url: None,
            exposed_providers: Vec::new(),
            websocket_idle_timeout: std::time::Duration::from_secs(300),
        }
    }

    fn headers(pairs: &[(&str, &str)]) -> HeaderMap {
        let mut h = HeaderMap::new();
        for (name, value) in pairs {
            h.append(
                header::HeaderName::from_bytes(name.as_bytes()).unwrap(),
                HeaderValue::from_str(value).unwrap(),
            );
        }
        h
    }

    #[test]
    fn upgrade_needs_connection_upgrade_and_upgrade_websocket() {
        assert!(is_websocket_upgrade(&headers(&[
            ("connection", "keep-alive, Upgrade"),
            ("upgrade", "WebSocket"),
        ])));
        assert!(!is_websocket_upgrade(&headers(&[("upgrade", "websocket")])));
        assert!(!is_websocket_upgrade(&headers(&[("connection", "upgrade")])));
        assert!(!is_websocket_upgrade(&headers(&[
            ("connection", "upgrade"),
            ("upgrade", "h2c"),
        ])));
        assert!(!is_websocket_upgrade(&HeaderMap::new()));
    }

    #[test]
    fn scheme_is_forwarded_proto_else_https() {
        assert_eq!(request_scheme(&HeaderMap::new()), "https");
        assert_eq!(
            request_scheme(&headers(&[("x-forwarded-proto", "http")])),
            "http"
        );
    }

    #[test]
    fn public_url_is_own_origin() {
        let a = app("https://app.acme.test/", &["app.acme.test"]);
        assert!(is_own_origin(&a, "https://app.acme.test", "https"));
    }

    #[test]
    fn a_host_on_the_request_scheme_is_own_origin() {
        let a = app("https://app.acme.test", &["app.acme.test", "alt.acme.test"]);
        assert!(is_own_origin(&a, "https://alt.acme.test", "https"));
        assert!(is_own_origin(&a, "https://alt.acme.test:8443", "https"));
        assert!(is_own_origin(&a, "http://alt.acme.test", "http"));
    }

    #[test]
    fn a_host_on_another_scheme_is_not_own_origin() {
        let a = app("https://app.acme.test", &["app.acme.test", "alt.acme.test"]);
        assert!(!is_own_origin(&a, "http://alt.acme.test", "https"));
    }

    #[test]
    fn a_foreign_origin_is_not_own_origin() {
        let a = app("https://app.acme.test", &["app.acme.test"]);
        assert!(!is_own_origin(&a, "https://evil.example.com", "https"));
        assert!(!is_own_origin(&a, "https://app.acme.test.evil.example.com", "https"));
        assert!(!is_own_origin(&a, "null", "https"));
    }

    #[test]
    fn strip_port_handles_ipv6() {
        assert_eq!(strip_port("[::1]:8443"), "[::1]");
        assert_eq!(strip_port("app.acme.test:80"), "app.acme.test");
        assert_eq!(strip_port("app.acme.test"), "app.acme.test");
    }
}
