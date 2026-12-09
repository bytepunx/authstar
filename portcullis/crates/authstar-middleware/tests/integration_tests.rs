//! Behavior-tier integration tests: a real axum app (gate + CORS + oauth2 routes + a stub
//! "proxied" fallback), driven in-process via `tower::ServiceExt::oneshot` — no real sockets for
//! the app under test. The OIDC provider and tower are both faked with `wiremock` (real HTTP
//! servers bound to `127.0.0.1:0`, since the code under test makes real `reqwest` calls to
//! them) — this is the same shape ref-proxy's own integration tests used, and the same
//! philosophy the other authstar services' `TESTING.md`s describe for their behavior tier: real
//! request/response handling, faked external dependencies only.

use std::collections::HashMap;
use std::sync::Arc;
use std::time::{Duration, Instant};

use authstar_config::bundle::Bundle;
use authstar_config::RawSecrets;
use authstar_middleware::analytics::{
    AnalyticsEmitter, AuthEvent, EventContext, LoginFailureReason,
};
use authstar_middleware::api_key_verifier::{ApiKeyVerifier, TowerApiKeyVerifier, UnreachableApiKeyVerifier};
use authstar_middleware::enricher::{ClaimsEnricher, TowerClaimsEnricher, UnreachableEnricher};
use authstar_middleware::gate::auth_gate;
use authstar_middleware::router::{apply_auth_gate, apply_cors, oauth_routes};
use authstar_middleware::state::{build_state, HttpClients, PortcullisState};
use authstar_middleware::upgrade::upgrade_routes;
use axum::body::Body;
use axum::http::{header, Request, StatusCode};
use axum::middleware::from_fn_with_state;
use axum::response::IntoResponse;
use axum::routing::get;
use axum::Router;
use base64::Engine;
use http_body_util::BodyExt;
use p256::pkcs8::{EncodePrivateKey, LineEnding};
use p256::SecretKey;
use serde_json::json;
use tower::ServiceExt;
use wiremock::matchers::{body_json, method, path};
use wiremock::matchers::{body_string_contains, header as header_matcher, query_param};
use wiremock::{Mock, MockServer, ResponseTemplate};

// ---------------------------------------------------------------------------------------------
// Test key generation (p256 is already a normal dependency of authstar-middleware, so it's
// available here without any extra dev-dependency).
// ---------------------------------------------------------------------------------------------

struct OsRngAdapter;
impl p256::elliptic_curve::rand_core::RngCore for OsRngAdapter {
    fn next_u32(&mut self) -> u32 {
        rand::rngs::OsRng.next_u32()
    }
    fn next_u64(&mut self) -> u64 {
        rand::rngs::OsRng.next_u64()
    }
    fn fill_bytes(&mut self, dest: &mut [u8]) {
        rand::rngs::OsRng.fill_bytes(dest)
    }
    fn try_fill_bytes(&mut self, dest: &mut [u8]) -> Result<(), rand::Error> {
        rand::rngs::OsRng.fill_bytes(dest);
        Ok(())
    }
}
impl p256::elliptic_curve::rand_core::CryptoRng for OsRngAdapter {}

fn generate_pem_key() -> String {
    SecretKey::random(&mut OsRngAdapter)
        .to_pkcs8_pem(LineEnding::LF)
        .unwrap()
        .to_string()
}

fn b64(s: &str) -> String {
    base64::engine::general_purpose::STANDARD.encode(s)
}

// ---------------------------------------------------------------------------------------------
// Test harness
// ---------------------------------------------------------------------------------------------

struct Harness {
    app: Router,
    #[allow(dead_code)]
    oidc_server: MockServer,
    tower_server: MockServer,
}

async fn build_harness() -> Harness {
    build_harness_with_web(None).await
}

/// [`build_harness`], with the bundle's `webUpstream` set to `web_upstream` when given.
async fn build_harness_with_web(web_upstream: Option<serde_json::Value>) -> Harness {
    let oidc_server = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/.well-known/openid-configuration"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "authorization_endpoint": format!("{}/authorize", oidc_server.uri()),
            "token_endpoint": format!("{}/token", oidc_server.uri()),
            "userinfo_endpoint": format!("{}/userinfo", oidc_server.uri()),
        })))
        .mount(&oidc_server)
        .await;
    Mock::given(method("POST"))
        .and(path("/token"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "access_token": "test-access-token",
        })))
        .mount(&oidc_server)
        .await;
    Mock::given(method("GET"))
        .and(path("/userinfo"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "email": "user@example.com",
            "sub": "provider-sub-123",
        })))
        .mount(&oidc_server)
        .await;

    let tower_server = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/identities/resolve"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "accountId": "acct-1",
            "isNewAccount": false,
        })))
        .mount(&tower_server)
        .await;
    Mock::given(method("POST"))
        .and(path("/enrich"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "accountId": "acct-1",
            "grantedRoles": ["member"],
            "trialRoles": [],
            "trialExpiresAt": null,
            "usage": {},
        })))
        .mount(&tower_server)
        .await;

    let state = build_state_with_web_upstream(
        &oidc_server.uri(),
        &tower_server.uri(),
        &tower_server.uri(),
        web_upstream,
    )
    .await;
    let app = build_app(state);

    Harness {
        app,
        oidc_server,
        tower_server,
    }
}

async fn build_state_for(oidc_base: &str, tower_base: &str) -> Arc<PortcullisState> {
    build_state_with_enricher_base(oidc_base, tower_base, tower_base).await
}

/// Like [`build_state_for`], but lets the `/enrich` calls (via the [`ClaimsEnricher`]) target a
/// different base URL than `/identities/resolve` (used directly by the callback handler via
/// `PortcullisState::tower_base_url`) — needed to simulate "identity resolution works fine at
/// login time, but tower becomes unreachable later for per-request enrichment" without a whole
/// separate bundle/harness.
async fn build_state_with_enricher_base(
    oidc_base: &str,
    identities_tower_base: &str,
    enrich_tower_base: &str,
) -> Arc<PortcullisState> {
    build_state_with_web_upstream(oidc_base, identities_tower_base, enrich_tower_base, None).await
}

/// Like [`build_state_with_enricher_base`], with the bundle's installation-wide `webUpstream`
/// set to `web_upstream` (`{ address, timeout }`) when given.
async fn build_state_with_web_upstream(
    oidc_base: &str,
    identities_tower_base: &str,
    enrich_tower_base: &str,
    web_upstream: Option<serde_json::Value>,
) -> Arc<PortcullisState> {
    let session_key = generate_pem_key();
    let internal_key = generate_pem_key();
    let identity_hash_key = "identity-hash-key-material";

    let mut bundle_json = json!({
        "tenants": {
            "acme": {
                "status": "active",
                "providers": {
                    "testidp": {
                        "clientId": "client-123",
                        "discoveryUrl": oidc_base,
                        "scope": ["openid", "email"],
                    }
                },
                "cookie": {
                    "domain": "app.acme.test",
                    "path": "/",
                    "maxAge": 604800,
                    "httpOnly": true,
                    "secure": false,
                },
                "jwt": {
                    "issuer": "authstar",
                    "audience": "acme",
                    "expiresIn": "168h",
                },
                "identityHashKeyGenerations": [
                    { "version": 1 }
                ],
                "applications": {
                    "app": {
                        "hosts": ["app.acme.test"],
                        "server": { "publicUrl": "http://app.acme.test" },
                        "upstream": {
                            "base": "http://upstream.invalid",
                            "routes": {},
                            "timeout": 30,
                        },
                        "cors": { "origin": "https://allowed.example.com" },
                        "exempt": ["/health", "/api/public/*"],
                        "providers": ["testidp"],
                    }
                }
            }
        },
        "secrets": {
            "tenant-acme-session-key": b64(&session_key),
            "tenant-acme-internal-key": b64(&internal_key),
            "tenant-acme-identity-hash-key-1": b64(identity_hash_key),
            "tenant-acme-provider-testidp-client-secret": b64("provider-client-secret"),
        }
    });

    if let Some(web) = web_upstream {
        bundle_json["webUpstream"] = web;
    }

    let config: Bundle = serde_json::from_value(bundle_json.clone()).unwrap();
    let secrets = RawSecrets::from_bundle_json(&bundle_json).unwrap();
    let http_client = reqwest::Client::new();
    let enricher: Arc<dyn ClaimsEnricher> = Arc::new(TowerClaimsEnricher::new(
        http_client.clone(),
        enrich_tower_base.to_string(),
    ));
    // Like the real binary's proxy client: a 3xx from web must reach the browser unfollowed.
    let proxy_http_client = reqwest::Client::builder()
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .unwrap();

    let (state, warnings) = build_state(
        config,
        secrets,
        HttpClients {
            http_client: http_client.clone(),
            proxy_http_client,
            tower_http_client: http_client,
        },
        enricher,
        Arc::new(UnreachableApiKeyVerifier),
        identities_tower_base.to_string(),
        String::new(),
    )
    .await;
    assert!(
        warnings.is_empty(),
        "expected no startup warnings, got: {:?}",
        warnings.iter().map(|w| w.to_string()).collect::<Vec<_>>()
    );
    Arc::new(state)
}

/// Similar tenant/bundle shape to [`build_state_with_enricher_base`], but wires a real
/// [`TowerApiKeyVerifier`] pointed at `tower_base` instead of the placeholder
/// [`UnreachableApiKeyVerifier`] every other helper here uses -- for the
/// design/adrs/0101-api-keys.md gate tests below, which send `Authorization: Bearer
/// authstar_...` directly and never establish a session cookie at all, so no OIDC provider
/// (and thus no `oidc_base` param) is needed, and the (deliberately unreachable) `enricher` is
/// never touched.
async fn build_state_with_api_key_verifier(tower_base: &str) -> Arc<PortcullisState> {
    let session_key = generate_pem_key();
    let internal_key = generate_pem_key();
    let identity_hash_key = "identity-hash-key-material";

    // No `providers` at all -- these tests exercise only the API-key Bearer path, never the
    // OIDC login flow, so no discovery mock is needed (unlike every other helper in this file).
    let bundle_json = json!({
        "tenants": {
            "acme": {
                "status": "active",
                "cookie": {
                    "domain": "app.acme.test",
                    "path": "/",
                    "maxAge": 604800,
                    "httpOnly": true,
                    "secure": false,
                },
                "jwt": {
                    "issuer": "authstar",
                    "audience": "acme",
                    "expiresIn": "168h",
                },
                "identityHashKeyGenerations": [
                    { "version": 1 }
                ],
                "applications": {
                    "app": {
                        "hosts": ["app.acme.test"],
                        "server": { "publicUrl": "http://app.acme.test" },
                        "upstream": {
                            "base": "http://upstream.invalid",
                            "routes": {},
                            "timeout": 30,
                        },
                        "cors": { "origin": "https://allowed.example.com" },
                        "exempt": ["/health", "/api/public/*"],
                    }
                }
            }
        },
        "secrets": {
            "tenant-acme-session-key": b64(&session_key),
            "tenant-acme-internal-key": b64(&internal_key),
            "tenant-acme-identity-hash-key-1": b64(identity_hash_key),
        }
    });

    let config: Bundle = serde_json::from_value(bundle_json.clone()).unwrap();
    let secrets = RawSecrets::from_bundle_json(&bundle_json).unwrap();
    let http_client = reqwest::Client::new();
    let api_key_verifier: Arc<dyn ApiKeyVerifier> = Arc::new(TowerApiKeyVerifier::new(
        http_client.clone(),
        tower_base.to_string(),
    ));

    let (state, warnings) = build_state(
        config,
        secrets,
        HttpClients {
            http_client: http_client.clone(),
            proxy_http_client: http_client.clone(),
            tower_http_client: http_client,
        },
        Arc::new(UnreachableEnricher),
        api_key_verifier,
        tower_base.to_string(),
        String::new(),
    )
    .await;
    assert!(
        warnings.is_empty(),
        "expected no startup warnings, got: {:?}",
        warnings.iter().map(|w| w.to_string()).collect::<Vec<_>>()
    );
    Arc::new(state)
}

/// Same tenant as [`build_state_with_enricher_base`] (same session/internal keys, so a cookie
/// signed for "app.acme.test" verifies just as well here -- ADR 0015's shared `.{domain}` SSO
/// cookie is tenant-scoped, not application-scoped, by design), plus a second application
/// ("raw.acme.test") with no `providers`/`auth.loginUrl` configured at all and fully exempt --
/// modelling bytepunx's own real `argocd`/`writingdesk` applications, raw passthrough upstreams
/// with no relationship to authstar's login system whatsoever.
async fn build_state_with_raw_exempt_app(oidc_base: &str, tower_base: &str) -> Arc<PortcullisState> {
    let session_key = generate_pem_key();
    let internal_key = generate_pem_key();
    let identity_hash_key = "identity-hash-key-material";

    let bundle_json = json!({
        "tenants": {
            "acme": {
                "status": "active",
                "providers": {
                    "testidp": {
                        "clientId": "client-123",
                        "discoveryUrl": oidc_base,
                        "scope": ["openid", "email"],
                    }
                },
                "cookie": {
                    "domain": "app.acme.test",
                    "path": "/",
                    "maxAge": 604800,
                    "httpOnly": true,
                    "secure": false,
                },
                "jwt": {
                    "issuer": "authstar",
                    "audience": "acme",
                    "expiresIn": "168h",
                },
                "identityHashKeyGenerations": [
                    { "version": 1 }
                ],
                "applications": {
                    "app": {
                        "hosts": ["app.acme.test"],
                        "server": { "publicUrl": "http://app.acme.test" },
                        "upstream": {
                            "base": "http://upstream.invalid",
                            "routes": {},
                            "timeout": 30,
                        },
                        "cors": { "origin": "https://allowed.example.com" },
                        "exempt": ["/health", "/api/public/*"],
                        "providers": ["testidp"],
                    },
                    "raw": {
                        "hosts": ["raw.acme.test"],
                        "server": { "publicUrl": "http://raw.acme.test" },
                        "upstream": {
                            "base": "http://raw-upstream.invalid",
                            "routes": {},
                            "timeout": 30,
                        },
                        "exempt": ["/*"],
                    }
                }
            }
        },
        "secrets": {
            "tenant-acme-session-key": b64(&session_key),
            "tenant-acme-internal-key": b64(&internal_key),
            "tenant-acme-identity-hash-key-1": b64(identity_hash_key),
            "tenant-acme-provider-testidp-client-secret": b64("provider-client-secret"),
        }
    });

    let config: Bundle = serde_json::from_value(bundle_json.clone()).unwrap();
    let secrets = RawSecrets::from_bundle_json(&bundle_json).unwrap();
    let http_client = reqwest::Client::new();
    let enricher: Arc<dyn ClaimsEnricher> = Arc::new(TowerClaimsEnricher::new(
        http_client.clone(),
        tower_base.to_string(),
    ));

    let (state, warnings) = build_state(
        config,
        secrets,
        HttpClients {
            http_client: http_client.clone(),
            proxy_http_client: http_client.clone(),
            tower_http_client: http_client,
        },
        enricher,
        Arc::new(UnreachableApiKeyVerifier),
        tower_base.to_string(),
        String::new(),
    )
    .await;
    assert!(
        warnings.is_empty(),
        "expected no startup warnings, got: {:?}",
        warnings.iter().map(|w| w.to_string()).collect::<Vec<_>>()
    );
    Arc::new(state)
}

/// A stub "upstream" handler standing in for the real reverse-proxy forwarding logic (tested
/// separately, with its own routing concerns, in authstar-proxy). Reflects whether an internal
/// token was attached so gate behavior can be asserted on directly.
async fn stub_fallback(req: Request<Body>) -> axum::response::Response {
    let ctx = req
        .extensions()
        .get::<authstar_middleware::context::ForwardContext>()
        .cloned();
    match ctx {
        Some(c) => (
            StatusCode::OK,
            [
                (
                    "x-internal-token-present",
                    if c.internal_token.is_some() {
                        "true"
                    } else {
                        "false"
                    },
                ),
                (
                    "x-internal-token",
                    c.internal_token.as_deref().unwrap_or(""),
                ),
            ],
            "ok",
        )
            .into_response(),
        None => (StatusCode::INTERNAL_SERVER_ERROR, "no forward context").into_response(),
    }
}

fn build_app(state: Arc<PortcullisState>) -> Router {
    let proxy_router: Router<Arc<PortcullisState>> = Router::new().fallback(stub_fallback);
    let proxy_router = apply_auth_gate(proxy_router, state.clone());
    let upgrade_router = apply_auth_gate(upgrade_routes(), state.clone());

    let app: Router<Arc<PortcullisState>> = Router::new()
        .merge(oauth_routes())
        .merge(upgrade_router)
        .merge(proxy_router);
    let app = apply_cors(app, state.clone());
    app.with_state(state)
}

async fn body_string(response: axum::response::Response) -> String {
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    String::from_utf8(bytes.to_vec()).unwrap()
}

fn set_cookie_headers(response: &axum::response::Response) -> Vec<String> {
    response
        .headers()
        .get_all(header::SET_COOKIE)
        .iter()
        .map(|v| v.to_str().unwrap().to_string())
        .collect()
}

// ---------------------------------------------------------------------------------------------
// Gate: unauthenticated
// ---------------------------------------------------------------------------------------------

#[tokio::test]
async fn unauthenticated_browser_request_redirects_with_return_cookie() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::ACCEPT, "text/html")
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::FOUND);
    let location = response
        .headers()
        .get(header::LOCATION)
        .unwrap()
        .to_str()
        .unwrap();
    assert_eq!(location, "/oauth2/testidp/login"); // single working provider -> direct login path

    let cookies = set_cookie_headers(&response);
    assert!(cookies
        .iter()
        .any(|c| c.starts_with("authstar-return=/dashboard")));
}

#[tokio::test]
async fn unauthenticated_api_client_gets_401() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::ACCEPT, "application/json")
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
    assert_eq!(
        response.headers().get(header::WWW_AUTHENTICATE).unwrap(),
        "Bearer realm=\"authstar\""
    );
    let body = body_string(response).await;
    assert!(body.contains("Unauthorized"));
}

#[tokio::test]
async fn exempt_route_forwards_without_authentication() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/health")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        response.headers().get("x-internal-token-present").unwrap(),
        "false"
    );
}

#[tokio::test]
async fn exempt_wildcard_route_matches_subpath() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/api/public/widgets")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
}

#[tokio::test]
async fn unknown_host_is_404() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/")
        .header(header::HOST, "nowhere.invalid")
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
}

// ---------------------------------------------------------------------------------------------
// OAuth2 login initiation (Story 005)
// ---------------------------------------------------------------------------------------------

#[tokio::test]
async fn login_redirects_to_provider_with_pkce_and_state() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/oauth2/testidp/login")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::FOUND);
    let location = response
        .headers()
        .get(header::LOCATION)
        .unwrap()
        .to_str()
        .unwrap();
    assert!(location.contains("/authorize"));
    assert!(location.contains("response_type=code"));
    assert!(location.contains("client_id=client-123"));
    assert!(location.contains("code_challenge_method=S256"));
    assert!(location.contains("state="));

    let cookies = set_cookie_headers(&response);
    assert!(cookies.iter().any(|c| c.starts_with("oauth2-state=")));
    assert!(cookies
        .iter()
        .any(|c| c.starts_with("oauth2-pkce-verifier=")));
}

// ADR 0092: an invite token on the login-initiating request survives the
// OAuth round trip via a short-lived cookie, and is forwarded to tower's
// /identities/resolve on callback.

#[tokio::test]
async fn login_with_invite_param_sets_pending_invite_cookie() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/oauth2/testidp/login?invite=inv-token-123")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    let cookies = set_cookie_headers(&response);
    assert!(cookies
        .iter()
        .any(|c| c.starts_with("authstar-pending-invite=inv-token-123")));
}

#[tokio::test]
async fn login_without_invite_param_sets_no_pending_invite_cookie() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/oauth2/testidp/login")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    let cookies = set_cookie_headers(&response);
    assert!(!cookies
        .iter()
        .any(|c| c.starts_with("authstar-pending-invite=")));
}

#[tokio::test]
async fn select_page_with_invite_param_sets_pending_invite_cookie() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/oauth2/select?invite=inv-token-456")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    let cookies = set_cookie_headers(&response);
    assert!(cookies
        .iter()
        .any(|c| c.starts_with("authstar-pending-invite=inv-token-456")));
}

#[tokio::test]
async fn callback_forwards_pending_invite_to_tower_and_clears_the_cookie() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/oauth2/testidp/login?invite=inv-token-789")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();
    let login_response = harness.app.clone().oneshot(req).await.unwrap();
    let login_cookies = set_cookie_headers(&login_response);
    let mut flow_cookies = HashMap::new();
    flow_cookies.insert(
        "oauth2-state".to_string(),
        extract_cookie_value(&login_cookies, "oauth2-state"),
    );
    flow_cookies.insert(
        "oauth2-pkce-verifier".to_string(),
        extract_cookie_value(&login_cookies, "oauth2-pkce-verifier"),
    );
    flow_cookies.insert(
        "authstar-pending-invite".to_string(),
        extract_cookie_value(&login_cookies, "authstar-pending-invite"),
    );
    let state_value = flow_cookies.get("oauth2-state").unwrap().clone();

    let req = Request::builder()
        .uri(format!(
            "/oauth2/testidp/callback?code=abc123&state={state_value}"
        ))
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, cookie_header(&flow_cookies))
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::FOUND);

    // The pending-invite cookie is cleared regardless of outcome, same as
    // the other single-attempt flow cookies.
    let cookies = set_cookie_headers(&response);
    assert!(cookies
        .iter()
        .any(|c| c.starts_with("authstar-pending-invite=") && c.contains("Max-Age=0")));

    // tower actually received the redeem payload.
    let requests = harness.tower_server.received_requests().await.unwrap();
    let resolve_request = requests
        .iter()
        .find(|r| r.url.path() == "/identities/resolve")
        .expect("no /identities/resolve request recorded");
    let body: serde_json::Value = resolve_request.body_json().unwrap();
    assert_eq!(
        body["redeem"],
        json!({ "type": "invite", "token": "inv-token-789" })
    );
}

#[tokio::test]
async fn callback_without_pending_invite_sends_no_redeem_field() {
    let harness = build_harness().await;
    let flow_cookies = perform_login(&harness.app).await;
    let state_value = flow_cookies.get("oauth2-state").unwrap().clone();

    let req = Request::builder()
        .uri(format!(
            "/oauth2/testidp/callback?code=abc123&state={state_value}"
        ))
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, cookie_header(&flow_cookies))
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::FOUND);

    let requests = harness.tower_server.received_requests().await.unwrap();
    let resolve_request = requests
        .iter()
        .find(|r| r.url.path() == "/identities/resolve")
        .expect("no /identities/resolve request recorded");
    let body: serde_json::Value = resolve_request.body_json().unwrap();
    assert!(body.get("redeem").is_none());
    // The userinfo email goes with it, so tower files a new account's contact
    // under it and an invite for that contact can be redeemed (S-0017).
    assert_eq!(body["email"], json!("user@example.com"));
}

#[tokio::test]
async fn login_for_unknown_provider_is_404() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/oauth2/nope/login")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
}

// ---------------------------------------------------------------------------------------------
// OAuth2 callback (Story 006)
// ---------------------------------------------------------------------------------------------

fn extract_cookie_value(cookies: &[String], name: &str) -> String {
    cookies
        .iter()
        .find_map(|c| {
            let prefix = format!("{name}=");
            c.strip_prefix(&prefix)
                .map(|rest| rest.split(';').next().unwrap().to_string())
        })
        .unwrap_or_else(|| panic!("cookie {name} not found in {cookies:?}"))
}

async fn perform_login(app: &Router) -> HashMap<String, String> {
    let req = Request::builder()
        .uri("/oauth2/testidp/login")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();
    let response = app.clone().oneshot(req).await.unwrap();
    let cookies = set_cookie_headers(&response);
    let mut map = HashMap::new();
    map.insert(
        "oauth2-state".to_string(),
        extract_cookie_value(&cookies, "oauth2-state"),
    );
    map.insert(
        "oauth2-pkce-verifier".to_string(),
        extract_cookie_value(&cookies, "oauth2-pkce-verifier"),
    );
    map
}

fn cookie_header(cookies: &HashMap<String, String>) -> String {
    cookies
        .iter()
        .map(|(k, v)| format!("{k}={v}"))
        .collect::<Vec<_>>()
        .join("; ")
}

#[tokio::test]
async fn callback_with_valid_code_and_state_issues_session() {
    let harness = build_harness().await;
    let flow_cookies = perform_login(&harness.app).await;
    let state_value = flow_cookies.get("oauth2-state").unwrap().clone();

    let req = Request::builder()
        .uri(format!(
            "/oauth2/testidp/callback?code=abc123&state={state_value}"
        ))
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, cookie_header(&flow_cookies))
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::FOUND);
    assert_eq!(response.headers().get(header::LOCATION).unwrap(), "/");

    let cookies = set_cookie_headers(&response);
    assert!(cookies.iter().any(|c| c.starts_with("jwt=")));
    // Flow cookies must always be cleared.
    assert!(cookies
        .iter()
        .any(|c| c.starts_with("oauth2-state=") && c.contains("Max-Age=0")));
    assert!(cookies
        .iter()
        .any(|c| c.starts_with("oauth2-pkce-verifier=") && c.contains("Max-Age=0")));
}

#[tokio::test]
async fn callback_with_return_url_redirects_there() {
    let harness = build_harness().await;
    let flow_cookies = perform_login(&harness.app).await;
    let state_value = flow_cookies.get("oauth2-state").unwrap().clone();
    let mut cookies_with_return = flow_cookies.clone();
    cookies_with_return.insert("authstar-return".to_string(), "/billing".to_string());

    let req = Request::builder()
        .uri(format!(
            "/oauth2/testidp/callback?code=abc123&state={state_value}"
        ))
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, cookie_header(&cookies_with_return))
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(
        response.headers().get(header::LOCATION).unwrap(),
        "/billing"
    );
}

#[tokio::test]
async fn callback_rejects_unsafe_return_url() {
    let harness = build_harness().await;
    let flow_cookies = perform_login(&harness.app).await;
    let state_value = flow_cookies.get("oauth2-state").unwrap().clone();
    let mut cookies_with_return = flow_cookies.clone();
    cookies_with_return.insert("authstar-return".to_string(), "//evil.com".to_string());

    let req = Request::builder()
        .uri(format!(
            "/oauth2/testidp/callback?code=abc123&state={state_value}"
        ))
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, cookie_header(&cookies_with_return))
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.headers().get(header::LOCATION).unwrap(), "/");
}

#[tokio::test]
async fn callback_state_mismatch_is_400() {
    let harness = build_harness().await;
    let flow_cookies = perform_login(&harness.app).await;

    let req = Request::builder()
        .uri("/oauth2/testidp/callback?code=abc123&state=wrong-state")
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, cookie_header(&flow_cookies))
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn callback_missing_pkce_verifier_is_400() {
    let harness = build_harness().await;
    let flow_cookies = perform_login(&harness.app).await;
    let state_value = flow_cookies.get("oauth2-state").unwrap().clone();

    let req = Request::builder()
        .uri(format!(
            "/oauth2/testidp/callback?code=abc123&state={state_value}"
        ))
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, format!("oauth2-state={state_value}"))
        .body(Body::empty())
        .unwrap();

    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
}

// ---------------------------------------------------------------------------------------------
// Authenticated request through the gate -> enrichment -> internal token (Story 009/010/013)
// ---------------------------------------------------------------------------------------------

async fn login_and_get_session_cookie(app: &Router) -> String {
    let flow_cookies = perform_login(app).await;
    let state_value = flow_cookies.get("oauth2-state").unwrap().clone();

    let req = Request::builder()
        .uri(format!(
            "/oauth2/testidp/callback?code=abc123&state={state_value}"
        ))
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, cookie_header(&flow_cookies))
        .body(Body::empty())
        .unwrap();
    let response = app.clone().oneshot(req).await.unwrap();
    let cookies = set_cookie_headers(&response);
    extract_cookie_value(&cookies, "jwt")
}

#[tokio::test]
async fn authenticated_request_with_allow_outcome_gets_internal_token() {
    let harness = build_harness().await;
    let jwt = login_and_get_session_cookie(&harness.app).await;

    let req = Request::builder()
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, format!("jwt={jwt}"))
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        response.headers().get("x-internal-token-present").unwrap(),
        "true"
    );
}

#[tokio::test]
async fn authenticated_exempt_route_still_gets_internal_token() {
    // Opportunistic auth: exempt doesn't mean "never authenticate," it means "don't require it."
    let harness = build_harness().await;
    let jwt = login_and_get_session_cookie(&harness.app).await;

    let req = Request::builder()
        .uri("/health")
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, format!("jwt={jwt}"))
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        response.headers().get("x-internal-token-present").unwrap(),
        "true"
    );
}

#[tokio::test]
async fn exempt_route_on_an_app_with_no_login_url_never_gets_a_token_even_with_a_valid_session() {
    // Regression: a visitor holding a valid session cookie for one application (minted while
    // logging into "app.acme.test", a real authstar-integrated app) must never have that
    // identity forwarded to a completely different, raw-passthrough application sharing the
    // same tenant's cookie domain (ADR 0015) just because the cookie happens to verify --
    // "raw.acme.test" never established an authstar login flow of its own (no providers, no
    // auth.loginUrl) and has no idea what to do with an Authorization header carrying someone
    // else's internal JWT. This is exactly what broke ArgoCD's own session handling in
    // production: portcullis attached a real internal token to every request reaching the
    // fully-exempt, non-authstar-aware argocd application whenever the visitor also held a live
    // bytepunx admin-console session, and ArgoCD's server tried to verify that token as its own,
    // saw an issuer that wasn't "argocd", and permanently bounced real logins back to its own
    // login screen.
    let oidc_server = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/.well-known/openid-configuration"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "authorization_endpoint": format!("{}/authorize", oidc_server.uri()),
            "token_endpoint": format!("{}/token", oidc_server.uri()),
            "userinfo_endpoint": format!("{}/userinfo", oidc_server.uri()),
        })))
        .mount(&oidc_server)
        .await;
    Mock::given(method("POST"))
        .and(path("/token"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "access_token": "test-access-token",
        })))
        .mount(&oidc_server)
        .await;
    Mock::given(method("GET"))
        .and(path("/userinfo"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "email": "user@example.com",
            "sub": "provider-sub-123",
        })))
        .mount(&oidc_server)
        .await;

    let tower_server = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/identities/resolve"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "accountId": "acct-1",
            "isNewAccount": false,
        })))
        .mount(&tower_server)
        .await;
    Mock::given(method("POST"))
        .and(path("/enrich"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "accountId": "acct-1",
            "grantedRoles": ["member"],
            "trialRoles": [],
            "trialExpiresAt": null,
            "usage": {},
        })))
        .mount(&tower_server)
        .await;

    let state = build_state_with_raw_exempt_app(&oidc_server.uri(), &tower_server.uri()).await;
    let app = build_app(state);

    let jwt = login_and_get_session_cookie(&app).await;

    let req = Request::builder()
        .uri("/anything")
        .header(header::HOST, "raw.acme.test")
        .header(header::COOKIE, format!("jwt={jwt}"))
        .body(Body::empty())
        .unwrap();
    let response = app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        response.headers().get("x-internal-token-present").unwrap(),
        "false"
    );
}

#[tokio::test]
async fn invalid_jwt_is_treated_as_unauthenticated() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::ACCEPT, "application/json")
        .header(header::COOKIE, "jwt=not-a-real-token")
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
}

// ---------------------------------------------------------------------------------------------
// Enrichment Deny / Unreachable outcomes (Story 013/015)
// ---------------------------------------------------------------------------------------------

#[tokio::test]
async fn deny_outcome_rejects_protected_route_with_tower_status() {
    let oidc_server = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/.well-known/openid-configuration"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "authorization_endpoint": format!("{}/authorize", oidc_server.uri()),
            "token_endpoint": format!("{}/token", oidc_server.uri()),
            "userinfo_endpoint": format!("{}/userinfo", oidc_server.uri()),
        })))
        .mount(&oidc_server)
        .await;
    Mock::given(method("POST"))
        .and(path("/token"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({"access_token": "t"})))
        .mount(&oidc_server)
        .await;
    Mock::given(method("GET"))
        .and(path("/userinfo"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "email": "user@example.com", "sub": "sub-1"
        })))
        .mount(&oidc_server)
        .await;

    let tower_server = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/identities/resolve"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "accountId": "acct-1", "isNewAccount": false
        })))
        .mount(&tower_server)
        .await;
    Mock::given(method("POST"))
        .and(path("/enrich"))
        .respond_with(
            ResponseTemplate::new(403).set_body_json(json!({"reason": "no active subscription"})),
        )
        .mount(&tower_server)
        .await;

    let state = build_state_for(&oidc_server.uri(), &tower_server.uri()).await;
    let app = build_app(state);

    let jwt = login_and_get_session_cookie(&app).await;

    let protected_req = Request::builder()
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, format!("jwt={jwt}"))
        .body(Body::empty())
        .unwrap();
    let response = app.clone().oneshot(protected_req).await.unwrap();
    assert_eq!(response.status(), StatusCode::FORBIDDEN);

    let exempt_req = Request::builder()
        .uri("/health")
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, format!("jwt={jwt}"))
        .body(Body::empty())
        .unwrap();
    let response = app.oneshot(exempt_req).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        response.headers().get("x-internal-token-present").unwrap(),
        "false"
    );
}

#[tokio::test]
async fn unreachable_tower_fails_open_with_degraded_token() {
    let oidc_server = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/.well-known/openid-configuration"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "authorization_endpoint": format!("{}/authorize", oidc_server.uri()),
            "token_endpoint": format!("{}/token", oidc_server.uri()),
            "userinfo_endpoint": format!("{}/userinfo", oidc_server.uri()),
        })))
        .mount(&oidc_server)
        .await;
    Mock::given(method("POST"))
        .and(path("/token"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({"access_token": "t"})))
        .mount(&oidc_server)
        .await;
    Mock::given(method("GET"))
        .and(path("/userinfo"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "email": "user@example.com", "sub": "sub-1"
        })))
        .mount(&oidc_server)
        .await;

    let tower_server = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/identities/resolve"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "accountId": "acct-1", "isNewAccount": false
        })))
        .mount(&tower_server)
        .await;
    // No /enrich mock registered at all would just get wiremock's default 404 (a real HTTP
    // response, i.e. Deny(404) — not what this test wants). Point *only* the enricher at a port
    // nothing listens on, to force a genuine connection failure -> Unreachable, while identity
    // resolution at login time still succeeds against the real tower mock.
    let state = build_state_with_enricher_base(
        &oidc_server.uri(),
        &tower_server.uri(),
        "http://127.0.0.1:1",
    )
    .await;
    let app = build_app(state);

    let jwt = login_and_get_session_cookie(&app).await;

    let req = Request::builder()
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, format!("jwt={jwt}"))
        .body(Body::empty())
        .unwrap();
    let response = app.oneshot(req).await.unwrap();
    // Fail-open: still forwarded, still gets a (degraded) internal token.
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        response.headers().get("x-internal-token-present").unwrap(),
        "true"
    );
}

// ---------------------------------------------------------------------------------------------
// API keys (design/adrs/0101-api-keys.md)
// ---------------------------------------------------------------------------------------------

fn decode_claims(token: &str) -> serde_json::Value {
    let payload_b64 = token.split('.').nth(1).unwrap();
    let payload_json = base64::engine::general_purpose::URL_SAFE_NO_PAD
        .decode(payload_b64)
        .unwrap();
    serde_json::from_slice(&payload_json).unwrap()
}

#[tokio::test]
async fn api_key_allow_outcome_gets_internal_token_carrying_api_key_id() {
    let tower_server = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/verify-api-key"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "outcome": "allow",
            "apiKeyId": "apikey-1",
            "sub": "admin@example.com",
            "accountId": "acct-1",
            "grantedRoles": ["read"],
            "permissions": [],
            "usage": [],
            "rateLimit": null,
        })))
        .mount(&tower_server)
        .await;

    let state = build_state_with_api_key_verifier(&tower_server.uri()).await;
    let app = build_app(state);

    let req = Request::builder()
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::AUTHORIZATION, "Bearer authstar_apikey-1_c2VjcmV0")
        .body(Body::empty())
        .unwrap();
    let response = app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        response.headers().get("x-internal-token-present").unwrap(),
        "true"
    );

    let internal_token = response
        .headers()
        .get("x-internal-token")
        .unwrap()
        .to_str()
        .unwrap()
        .to_string();
    let claims = decode_claims(&internal_token);
    assert_eq!(claims["apiKeyId"], "apikey-1");
    assert_eq!(claims["accountId"], "acct-1");
    assert_eq!(claims["sub"], "admin@example.com");
    assert_eq!(claims["roles"], json!(["read"]));
    assert_eq!(claims["enrichmentStatus"], "ok");
}

#[tokio::test]
async fn org_owned_api_key_allow_outcome_has_no_account_id() {
    let tower_server = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/verify-api-key"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "outcome": "allow",
            "apiKeyId": "apikey-2",
            "sub": "apikey:apikey-2",
            "grantedRoles": [],
        })))
        .mount(&tower_server)
        .await;

    let state = build_state_with_api_key_verifier(&tower_server.uri()).await;
    let app = build_app(state);

    let req = Request::builder()
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::AUTHORIZATION, "Bearer authstar_apikey-2_c2VjcmV0")
        .body(Body::empty())
        .unwrap();
    let response = app.oneshot(req).await.unwrap();
    let internal_token = response
        .headers()
        .get("x-internal-token")
        .unwrap()
        .to_str()
        .unwrap()
        .to_string();
    let claims = decode_claims(&internal_token);
    assert_eq!(claims["sub"], "apikey:apikey-2");
    assert!(claims.get("accountId").is_none());
}

#[tokio::test]
async fn api_key_deny_outcome_is_401_never_a_redirect() {
    let tower_server = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/verify-api-key"))
        .respond_with(ResponseTemplate::new(403).set_body_json(json!({"error": "Forbidden"})))
        .mount(&tower_server)
        .await;

    let state = build_state_with_api_key_verifier(&tower_server.uri()).await;
    let app = build_app(state);

    let req = Request::builder()
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::ACCEPT, "text/html") // would trigger a browser redirect on the ordinary no-session path
        .header(header::AUTHORIZATION, "Bearer authstar_apikey-1_wrongsecret")
        .body(Body::empty())
        .unwrap();
    let response = app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn malformed_bearer_credential_is_401_never_a_redirect() {
    let tower_server = MockServer::start().await;
    // No mock mounted for /verify-api-key -- a malformed credential must never even reach it.

    let state = build_state_with_api_key_verifier(&tower_server.uri()).await;
    let app = build_app(state);

    let req = Request::builder()
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::ACCEPT, "text/html")
        .header(header::AUTHORIZATION, "Bearer not-an-api-key-at-all")
        .body(Body::empty())
        .unwrap();
    let response = app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn unreachable_tower_denies_api_key_requests_instead_of_failing_open() {
    // Unlike the session path (`unreachable_tower_fails_open_with_degraded_token`), an API key is
    // not self-verifying -- nothing about it is checked without tower, so an unreachable tower
    // must deny, not mint a degraded token for an entirely unverified credential.
    // A connection-refused base (nothing listens on port 1) rather than a mounted mock with no
    // matching route -- the latter would be a `Deny(404)`, not `Unreachable`.
    let state =
        build_state_with_api_key_verifier("http://127.0.0.1:1").await;
    let app = build_app(state);

    let req = Request::builder()
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::AUTHORIZATION, "Bearer authstar_apikey-1_secret")
        .body(Body::empty())
        .unwrap();
    let response = app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::SERVICE_UNAVAILABLE);
    assert!(response.headers().get("x-internal-token-present").is_none());
}

#[tokio::test]
async fn api_key_exceeding_its_rate_limit_gets_429() {
    let tower_server = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/verify-api-key"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "outcome": "allow",
            "apiKeyId": "apikey-1",
            "sub": "admin@example.com",
            "accountId": "acct-1",
            "grantedRoles": ["read"],
            "rateLimit": {"requestsPerMinute": 1},
        })))
        .mount(&tower_server)
        .await;

    let state = build_state_with_api_key_verifier(&tower_server.uri()).await;
    let app = build_app(state);

    let make_req = || {
        Request::builder()
            .uri("/dashboard")
            .header(header::HOST, "app.acme.test")
            .header(header::AUTHORIZATION, "Bearer authstar_apikey-1_c2VjcmV0")
            .body(Body::empty())
            .unwrap()
    };

    let first = app.clone().oneshot(make_req()).await.unwrap();
    assert_eq!(first.status(), StatusCode::OK);

    let second = app.oneshot(make_req()).await.unwrap();
    assert_eq!(second.status(), StatusCode::TOO_MANY_REQUESTS);
}

// ---------------------------------------------------------------------------------------------
// Logout (Story 016)
// ---------------------------------------------------------------------------------------------

#[tokio::test]
async fn logout_clears_session_cookie_and_redirects() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/oauth2/logout")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::FOUND);
    assert_eq!(response.headers().get(header::LOCATION).unwrap(), "/");
    let cookies = set_cookie_headers(&response);
    assert!(cookies
        .iter()
        .any(|c| c.starts_with("jwt=") && c.contains("Max-Age=0")));
}

// ---------------------------------------------------------------------------------------------
// /oauth2/providers and /oauth2/select (Stories 017/018)
// ---------------------------------------------------------------------------------------------

#[tokio::test]
async fn providers_endpoint_lists_working_providers() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/oauth2/providers")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = body_string(response).await;
    let parsed: serde_json::Value = serde_json::from_str(&body).unwrap();
    assert_eq!(parsed[0]["id"], "testidp");
    assert_eq!(parsed[0]["name"], "Testidp");
    assert_eq!(parsed[0]["loginUrl"], "/oauth2/testidp/login");
}

// ---------------------------------------------------------------------------------------------
// JWKS (ADR 0086/0087)
// ---------------------------------------------------------------------------------------------

#[tokio::test]
async fn jwks_endpoint_serves_the_tenants_internal_key_unauthenticated() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/.well-known/jwks.json")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = body_string(response).await;
    let parsed: serde_json::Value = serde_json::from_str(&body).unwrap();
    let keys = parsed["keys"].as_array().expect("keys array");
    assert_eq!(keys.len(), 1);
    let key = &keys[0];
    assert_eq!(key["kty"], "EC");
    assert_eq!(key["crv"], "P-256");
    assert_eq!(key["use"], "sig");
    assert_eq!(key["alg"], "ES256");
    assert!(!key["kid"].as_str().unwrap().is_empty());
    assert!(!key["x"].as_str().unwrap().is_empty());
    assert!(!key["y"].as_str().unwrap().is_empty());
    assert!(key["publicKeyPem"]
        .as_str()
        .unwrap()
        .starts_with("-----BEGIN PUBLIC KEY-----"));
}

#[tokio::test]
async fn jwks_kid_matches_the_kid_on_an_actually_issued_internal_token() {
    // The whole point of a JWKS endpoint is letting a downstream service pick the right key by
    // `kid` -- prove the two actually agree, not just that both individually look well-formed.
    let harness = build_harness().await;
    let jwt = login_and_get_session_cookie(&harness.app).await;

    let req = Request::builder()
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, format!("jwt={jwt}"))
        .body(Body::empty())
        .unwrap();
    let response = harness.app.clone().oneshot(req).await.unwrap();
    let internal_token = response
        .headers()
        .get("x-internal-token")
        .unwrap()
        .to_str()
        .unwrap()
        .to_string();
    let header = jsonwebtoken::decode_header(&internal_token).unwrap();

    let jwks_req = Request::builder()
        .uri("/.well-known/jwks.json")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();
    let jwks_response = harness.app.oneshot(jwks_req).await.unwrap();
    let body = body_string(jwks_response).await;
    let parsed: serde_json::Value = serde_json::from_str(&body).unwrap();

    assert_eq!(parsed["keys"][0]["kid"], header.kid.unwrap());
}

#[tokio::test]
async fn jwks_endpoint_is_404_for_unknown_host() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/.well-known/jwks.json")
        .header(header::HOST, "nowhere.invalid")
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::NOT_FOUND);
}

/// Minimal state with two generations declared for both session and internal keys (ADR 0088) --
/// no providers configured, so `build_state`'s OIDC discovery has nothing to do and no wiremock
/// server is needed. Returns the app plus the four raw PEM keys so a test can sign a token under
/// whichever generation it needs directly, bypassing portcullis's own sign_session/sign_internal.
async fn build_rotated_keys_harness() -> (Router, String, String, String, String) {
    let session_key_v1 = generate_pem_key();
    let session_key_v2 = generate_pem_key();
    let internal_key_v1 = generate_pem_key();
    let internal_key_v2 = generate_pem_key();

    let bundle_json = json!({
        "tenants": {
            "acme": {
                "status": "active",
                "cookie": {
                    "domain": "app.acme.test",
                    "path": "/",
                    "maxAge": 604800,
                    "httpOnly": true,
                    "secure": false,
                },
                "jwt": {
                    "issuer": "authstar",
                    "audience": "acme",
                    "expiresIn": "168h",
                },
                "identityHashKeyGenerations": [{ "version": 1 }],
                "sessionKeyGenerations": [{ "version": 1 }, { "version": 2 }],
                "internalKeyGenerations": [{ "version": 1 }, { "version": 2 }],
                "applications": {
                    "app": {
                        "hosts": ["app.acme.test"],
                        "server": { "publicUrl": "http://app.acme.test" },
                        "upstream": { "base": "http://upstream.invalid", "routes": {}, "timeout": 30 },
                        "exempt": [],
                    }
                }
            }
        },
        "secrets": {
            "tenant-acme-session-key": b64(&session_key_v1),
            "tenant-acme-session-key-2": b64(&session_key_v2),
            "tenant-acme-internal-key": b64(&internal_key_v1),
            "tenant-acme-internal-key-2": b64(&internal_key_v2),
            "tenant-acme-identity-hash-key-1": b64("identity-hash-key-material"),
        }
    });

    let config: Bundle = serde_json::from_value(bundle_json.clone()).unwrap();
    let secrets = RawSecrets::from_bundle_json(&bundle_json).unwrap();
    let http_client = reqwest::Client::new();
    let (state, warnings) = build_state(
        config,
        secrets,
        HttpClients {
            http_client: http_client.clone(),
            proxy_http_client: http_client.clone(),
            tower_http_client: http_client,
        },
        Arc::new(UnreachableEnricher),
        Arc::new(UnreachableApiKeyVerifier),
        "http://tower.invalid".to_string(),
        String::new(),
    )
    .await;
    assert!(
        warnings.is_empty(),
        "expected no startup warnings, got: {:?}",
        warnings.iter().map(|w| w.to_string()).collect::<Vec<_>>()
    );

    let app = build_app(Arc::new(state));
    (
        app,
        session_key_v1,
        session_key_v2,
        internal_key_v1,
        internal_key_v2,
    )
}

#[tokio::test]
async fn jwks_serves_both_internal_key_generations_during_rotation_overlap() {
    let (app, _sk1, _sk2, ik1, ik2) = build_rotated_keys_harness().await;
    let v1_kid = authstar_middleware::keys::EcKeyPair::from_pem_bytes(ik1.as_bytes())
        .unwrap()
        .kid;
    let v2_kid = authstar_middleware::keys::EcKeyPair::from_pem_bytes(ik2.as_bytes())
        .unwrap()
        .kid;

    let req = Request::builder()
        .uri("/.well-known/jwks.json")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();
    let response = app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = body_string(response).await;
    let parsed: serde_json::Value = serde_json::from_str(&body).unwrap();
    let kids: Vec<String> = parsed["keys"]
        .as_array()
        .unwrap()
        .iter()
        .map(|k| k["kid"].as_str().unwrap().to_string())
        .collect();
    assert_eq!(
        kids.len(),
        2,
        "expected both generations in the keys array, got: {kids:?}"
    );
    assert!(
        kids.contains(&v1_kid),
        "previous generation missing from JWKS during overlap"
    );
    assert!(
        kids.contains(&v2_kid),
        "current generation missing from JWKS"
    );
}

#[tokio::test]
async fn session_cookie_signed_under_previous_generation_still_authenticates_during_overlap() {
    let (app, sk1, _sk2, _ik1, _ik2) = build_rotated_keys_harness().await;

    // Sign a session JWT directly under the *previous* generation's raw key -- simulating a
    // cookie that was issued before rotation happened, now arriving after the tenant's current
    // key has moved on to version 2.
    let key = authstar_middleware::keys::EcKeyPair::from_pem_bytes(sk1.as_bytes()).unwrap();
    let token = authstar_middleware::jwt::session::sign_session(
        &key,
        authstar_middleware::jwt::session::SignSessionParams {
            email: "admin@example.com",
            idp: "dex",
            identity_hash: "abc123",
            issuer: "authstar",
            audience: "acme",
            expires_in: "168h",
        },
    )
    .unwrap();

    let req = Request::builder()
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, format!("jwt={token}"))
        .body(Body::empty())
        .unwrap();
    let response = app.oneshot(req).await.unwrap();

    // No enricher configured (UnreachableEnricher) -> fails open with a degraded internal token
    // rather than redirecting to login -- which only happens at all if session verification
    // itself succeeded. A still-unauthenticated request would instead get a 302 redirect.
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        response.headers().get("x-internal-token-present").unwrap(),
        "true"
    );
}

#[tokio::test]
async fn select_page_renders_html_links() {
    let harness = build_harness().await;
    let req = Request::builder()
        .uri("/oauth2/select")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = body_string(response).await;
    assert!(body.contains("/oauth2/testidp/login"));
    assert!(body.contains("Testidp"));
}

// ---------------------------------------------------------------------------------------------
// CORS (Story 019)
// ---------------------------------------------------------------------------------------------

#[tokio::test]
async fn cors_preflight_matching_origin_gets_headers() {
    let harness = build_harness().await;
    let req = Request::builder()
        .method("OPTIONS")
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::ORIGIN, "https://allowed.example.com")
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::NO_CONTENT);
    assert_eq!(
        response
            .headers()
            .get(header::ACCESS_CONTROL_ALLOW_ORIGIN)
            .unwrap(),
        "https://allowed.example.com"
    );
    assert_eq!(
        response
            .headers()
            .get(header::ACCESS_CONTROL_ALLOW_CREDENTIALS)
            .unwrap(),
        "true"
    );
}

#[tokio::test]
async fn cors_non_matching_origin_gets_no_headers() {
    let harness = build_harness().await;
    let req = Request::builder()
        .method("OPTIONS")
        .uri("/dashboard")
        .header(header::HOST, "app.acme.test")
        .header(header::ORIGIN, "https://evil.example.com")
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert!(response
        .headers()
        .get(header::ACCESS_CONTROL_ALLOW_ORIGIN)
        .is_none());
}

// ---------------------------------------------------------------------------------------------
// WebSocket handshake refusals (Story 011a, S-0056)
//
// Each case drives a handshake through the real CORS layer and gate, wired as `build_app` wires
// them, to a fallback that forwards whatever passes to a wiremock upstream. A refused case
// asserts the upstream received nothing; a passing case, that it received exactly one request.
// Sessions are signed directly with the tenant's session key, so no OIDC login is needed.
// ---------------------------------------------------------------------------------------------

struct WsHarness {
    app: Router,
    upstream: MockServer,
    tower_server: MockServer,
    session_key: authstar_middleware::keys::EcKeyPair,
}

/// A harness whose tower answers `/enrich` with `enrich_status` (200 an allow, otherwise a
/// `Deny` with that status) and `/verify-api-key` with an allow, and whose application
/// `app.acme.test` (also reached as `alt.acme.test`) trusts `https://allowed.example.com` and
/// sends a browser with no session to its `auth.loginUrl`.
async fn build_ws_harness(enrich_status: u16) -> WsHarness {
    let upstream = MockServer::start().await;
    let tower_server = MockServer::start().await;
    let enrich_response = if enrich_status == 200 {
        ResponseTemplate::new(200).set_body_json(json!({
            "accountId": "acct-1",
            "grantedRoles": ["member"],
            "trialRoles": [],
            "trialExpiresAt": null,
            "usage": {},
        }))
    } else {
        ResponseTemplate::new(enrich_status).set_body_json(json!({"reason": "no active subscription"}))
    };
    Mock::given(method("POST"))
        .and(path("/enrich"))
        .respond_with(enrich_response)
        .mount(&tower_server)
        .await;
    Mock::given(method("POST"))
        .and(path("/verify-api-key"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "outcome": "allow",
            "apiKeyId": "apikey-1",
            "sub": "admin@example.com",
            "accountId": "acct-1",
            "grantedRoles": ["read"],
            "permissions": [],
            "usage": [],
            "rateLimit": null,
        })))
        .mount(&tower_server)
        .await;

    let session_key_pem = generate_pem_key();
    let internal_key_pem = generate_pem_key();
    let bundle_json = json!({
        "tenants": {
            "acme": {
                "status": "active",
                "cookie": {
                    "domain": "app.acme.test",
                    "path": "/",
                    "maxAge": 604800,
                    "httpOnly": true,
                    "secure": false,
                },
                "jwt": {
                    "issuer": "authstar",
                    "audience": "acme",
                    "expiresIn": "168h",
                },
                "identityHashKeyGenerations": [{ "version": 1 }],
                "applications": {
                    "app": {
                        "hosts": ["app.acme.test", "alt.acme.test"],
                        "server": { "publicUrl": "http://app.acme.test" },
                        "upstream": { "base": "http://upstream.invalid", "routes": {}, "timeout": 30 },
                        "cors": { "origin": "https://allowed.example.com" },
                        "exempt": [],
                        "auth": { "loginUrl": "https://app.acme.test/login" },
                    }
                }
            }
        },
        "secrets": {
            "tenant-acme-session-key": b64(&session_key_pem),
            "tenant-acme-internal-key": b64(&internal_key_pem),
            "tenant-acme-identity-hash-key-1": b64("identity-hash-key-material"),
        }
    });

    let config: Bundle = serde_json::from_value(bundle_json.clone()).unwrap();
    let secrets = RawSecrets::from_bundle_json(&bundle_json).unwrap();
    let http_client = reqwest::Client::new();
    let (state, warnings) = build_state(
        config,
        secrets,
        HttpClients {
            http_client: http_client.clone(),
            proxy_http_client: http_client.clone(),
            tower_http_client: http_client.clone(),
        },
        Arc::new(TowerClaimsEnricher::new(
            http_client.clone(),
            tower_server.uri(),
        )),
        Arc::new(TowerApiKeyVerifier::new(http_client, tower_server.uri())),
        tower_server.uri(),
        String::new(),
    )
    .await;
    assert!(
        warnings.is_empty(),
        "expected no startup warnings, got: {:?}",
        warnings.iter().map(|w| w.to_string()).collect::<Vec<_>>()
    );
    let state = Arc::new(state);

    let upstream_base = upstream.uri();
    let proxy_router: Router<Arc<PortcullisState>> =
        Router::new().fallback(move |req: Request<Body>| {
            let base = upstream_base.clone();
            async move { forward_to_upstream(&base, req).await }
        });
    let proxy_router = apply_auth_gate(proxy_router, state.clone());
    let app: Router<Arc<PortcullisState>> = Router::new().merge(proxy_router);
    let app = apply_cors(app, state.clone()).with_state(state);

    WsHarness {
        app,
        upstream,
        tower_server,
        session_key: authstar_middleware::keys::EcKeyPair::from_pem_bytes(
            session_key_pem.as_bytes(),
        )
        .unwrap(),
    }
}

/// Stands in for the proxy handler: sends the request's method and path to the wiremock
/// upstream, so the upstream records every request the gate let through, and answers its status.
async fn forward_to_upstream(base: &str, req: Request<Body>) -> axum::response::Response {
    let path_and_query = req
        .uri()
        .path_and_query()
        .map(|p| p.as_str().to_string())
        .unwrap_or_else(|| "/".to_string());
    match reqwest::Client::new()
        .request(req.method().clone(), format!("{base}{path_and_query}"))
        .send()
        .await
    {
        Ok(response) => StatusCode::from_u16(response.status().as_u16())
            .unwrap()
            .into_response(),
        Err(_) => StatusCode::BAD_GATEWAY.into_response(),
    }
}

/// Mounts an upstream mock for any request that must be received exactly `times` times.
async fn expect_upstream_requests(upstream: &MockServer, times: u64) {
    Mock::given(wiremock::matchers::any())
        .respond_with(ResponseTemplate::new(200))
        .expect(times)
        .mount(upstream)
        .await;
}

fn valid_session(key: &authstar_middleware::keys::EcKeyPair) -> String {
    authstar_middleware::jwt::session::sign_session(
        key,
        authstar_middleware::jwt::session::SignSessionParams {
            email: "user@example.com",
            idp: "testidp",
            identity_hash: "abc123",
            issuer: "authstar",
            audience: "acme",
            expires_in: "168h",
        },
    )
    .unwrap()
}

/// A session signed with the tenant's own key whose `exp` passed an hour ago, beyond the
/// verifier's 30-second leeway.
fn expired_session(key: &authstar_middleware::keys::EcKeyPair) -> String {
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs();
    let claims = authstar_middleware::jwt::session::SessionClaims {
        sub: "user@example.com".to_string(),
        idp: "testidp".to_string(),
        identity_hash: "abc123".to_string(),
        iss: "authstar".to_string(),
        aud: "acme".to_string(),
        iat: now - 7200,
        exp: now - 3600,
    };
    let mut jwt_header = jsonwebtoken::Header::new(jsonwebtoken::Algorithm::ES256);
    jwt_header.kid = Some(key.kid.clone());
    jsonwebtoken::encode(&jwt_header, &claims, &key.encoding).unwrap()
}

/// A WebSocket handshake for `/ws` on `app.acme.test`, with each of `headers` added.
fn ws_handshake(headers: &[(header::HeaderName, &str)]) -> Request<Body> {
    let mut builder = Request::builder()
        .method("GET")
        .uri("/ws")
        .header(header::HOST, "app.acme.test")
        .header(header::CONNECTION, "Upgrade")
        .header(header::UPGRADE, "websocket")
        .header(header::SEC_WEBSOCKET_KEY, "dGhlIHNhbXBsZSBub25jZQ==")
        .header(header::SEC_WEBSOCKET_VERSION, "13");
    for (name, value) in headers {
        builder = builder.header(name, *value);
    }
    builder.body(Body::empty()).unwrap()
}

async fn assert_upstream_received_nothing(upstream: &MockServer) {
    assert!(
        upstream.received_requests().await.unwrap().is_empty(),
        "a refused handshake must never reach the upstream"
    );
    upstream.verify().await;
}

#[tokio::test]
async fn ws_handshake_from_a_foreign_origin_is_403_before_the_gate_and_the_upstream() {
    let harness = build_ws_harness(200).await;
    expect_upstream_requests(&harness.upstream, 0).await;
    let jwt = valid_session(&harness.session_key);

    let req = ws_handshake(&[
        (header::ORIGIN, "https://evil.example.com"),
        (header::COOKIE, &format!("jwt={jwt}")),
    ]);
    let response = harness.app.oneshot(req).await.unwrap();

    assert_eq!(response.status(), StatusCode::FORBIDDEN);
    assert!(response
        .headers()
        .get(header::ACCESS_CONTROL_ALLOW_ORIGIN)
        .is_none());
    assert_eq!(body_string(response).await, r#"{"error":"Forbidden"}"#);
    assert_upstream_received_nothing(&harness.upstream).await;
    // Refused in the CORS layer, so the gate never asked tower to enrich the session.
    assert!(harness
        .tower_server
        .received_requests()
        .await
        .unwrap()
        .is_empty());
}

#[tokio::test]
async fn ws_handshake_from_a_host_origin_on_another_scheme_is_403() {
    let harness = build_ws_harness(200).await;
    expect_upstream_requests(&harness.upstream, 0).await;
    let jwt = valid_session(&harness.session_key);

    // `alt.acme.test` is one of the application's hosts, but the request came over https
    // (the default with no X-Forwarded-Proto) and the page's origin is http.
    let req = ws_handshake(&[
        (header::ORIGIN, "http://alt.acme.test"),
        (header::COOKIE, &format!("jwt={jwt}")),
    ]);
    let response = harness.app.oneshot(req).await.unwrap();

    assert_eq!(response.status(), StatusCode::FORBIDDEN);
    assert_upstream_received_nothing(&harness.upstream).await;
}

#[tokio::test]
async fn ws_handshake_without_session_or_api_key_from_a_non_browser_is_401() {
    let harness = build_ws_harness(200).await;
    expect_upstream_requests(&harness.upstream, 0).await;

    let req = ws_handshake(&[(header::ACCEPT, "application/json")]);
    let response = harness.app.oneshot(req).await.unwrap();

    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
    assert_upstream_received_nothing(&harness.upstream).await;
}

#[tokio::test]
async fn ws_handshake_without_session_or_accept_is_redirected_as_a_browser_and_never_forwarded() {
    // Story 014 counts a request with no `Accept` as a browser's, so the gate answers the login
    // redirect rather than 401; either way the handshake never reaches the upstream.
    let harness = build_ws_harness(200).await;
    expect_upstream_requests(&harness.upstream, 0).await;

    let req = ws_handshake(&[(header::ORIGIN, "https://allowed.example.com")]);
    let response = harness.app.oneshot(req).await.unwrap();

    assert_eq!(response.status(), StatusCode::FOUND);
    assert_eq!(
        response.headers().get(header::LOCATION).unwrap(),
        "https://app.acme.test/login"
    );
    assert_upstream_received_nothing(&harness.upstream).await;
}

#[tokio::test]
async fn ws_handshake_with_an_expired_session_is_401() {
    let harness = build_ws_harness(200).await;
    expect_upstream_requests(&harness.upstream, 0).await;
    let jwt = expired_session(&harness.session_key);

    let req = ws_handshake(&[
        (header::ACCEPT, "application/json"),
        (header::COOKIE, &format!("jwt={jwt}")),
    ]);
    let response = harness.app.oneshot(req).await.unwrap();

    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
    assert_upstream_received_nothing(&harness.upstream).await;
}

#[tokio::test]
async fn ws_handshake_with_an_invalid_session_is_401() {
    let harness = build_ws_harness(200).await;
    expect_upstream_requests(&harness.upstream, 0).await;

    let req = ws_handshake(&[
        (header::ACCEPT, "application/json"),
        (header::COOKIE, "jwt=not-a-real-token"),
    ]);
    let response = harness.app.oneshot(req).await.unwrap();

    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
    assert_upstream_received_nothing(&harness.upstream).await;
}

#[tokio::test]
async fn ws_handshake_with_an_enrichment_deny_gets_its_status() {
    let harness = build_ws_harness(403).await;
    expect_upstream_requests(&harness.upstream, 0).await;
    let jwt = valid_session(&harness.session_key);

    let req = ws_handshake(&[
        (header::ORIGIN, "https://allowed.example.com"),
        (header::COOKIE, &format!("jwt={jwt}")),
    ]);
    let response = harness.app.oneshot(req).await.unwrap();

    assert_eq!(response.status(), StatusCode::FORBIDDEN);
    assert_eq!(body_string(response).await, r#"{"error":"Forbidden"}"#);
    assert_upstream_received_nothing(&harness.upstream).await;
}

#[tokio::test]
async fn ws_handshake_from_a_cors_origin_with_a_session_reaches_the_upstream() {
    let harness = build_ws_harness(200).await;
    expect_upstream_requests(&harness.upstream, 1).await;
    let jwt = valid_session(&harness.session_key);

    let req = ws_handshake(&[
        (header::ORIGIN, "https://allowed.example.com"),
        (header::COOKIE, &format!("jwt={jwt}")),
    ]);
    let response = harness.app.oneshot(req).await.unwrap();

    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        response
            .headers()
            .get(header::ACCESS_CONTROL_ALLOW_ORIGIN)
            .unwrap(),
        "https://allowed.example.com"
    );
    harness.upstream.verify().await;
}

#[tokio::test]
async fn ws_handshake_from_the_public_url_origin_reaches_the_upstream() {
    let harness = build_ws_harness(200).await;
    expect_upstream_requests(&harness.upstream, 1).await;
    let jwt = valid_session(&harness.session_key);

    let req = ws_handshake(&[
        (header::ORIGIN, "http://app.acme.test"),
        (header::COOKIE, &format!("jwt={jwt}")),
    ]);
    let response = harness.app.oneshot(req).await.unwrap();

    assert_eq!(response.status(), StatusCode::OK);
    harness.upstream.verify().await;
}

#[tokio::test]
async fn ws_handshake_from_a_host_origin_on_the_request_scheme_reaches_the_upstream() {
    let harness = build_ws_harness(200).await;
    expect_upstream_requests(&harness.upstream, 1).await;
    let jwt = valid_session(&harness.session_key);

    let req = ws_handshake(&[
        (header::ORIGIN, "http://alt.acme.test"),
        (header::HeaderName::from_static("x-forwarded-proto"), "http"),
        (header::COOKIE, &format!("jwt={jwt}")),
    ]);
    let response = harness.app.oneshot(req).await.unwrap();

    assert_eq!(response.status(), StatusCode::OK);
    harness.upstream.verify().await;
}

#[tokio::test]
async fn ws_handshake_without_origin_with_an_api_key_reaches_the_upstream() {
    let harness = build_ws_harness(200).await;
    expect_upstream_requests(&harness.upstream, 1).await;

    let req = ws_handshake(&[(header::AUTHORIZATION, "Bearer authstar_apikey-1_c2VjcmV0")]);
    let response = harness.app.oneshot(req).await.unwrap();

    assert_eq!(response.status(), StatusCode::OK);
    harness.upstream.verify().await;
}

#[tokio::test]
async fn plain_request_from_a_foreign_origin_still_reaches_the_upstream() {
    // The origin check is for upgrades only: a plain request's CORS handling is unchanged, so a
    // foreign origin gets no CORS headers but is still forwarded.
    let harness = build_ws_harness(200).await;
    expect_upstream_requests(&harness.upstream, 1).await;
    let jwt = valid_session(&harness.session_key);

    let req = Request::builder()
        .method("GET")
        .uri("/ws")
        .header(header::HOST, "app.acme.test")
        .header(header::ORIGIN, "https://evil.example.com")
        .header(header::COOKIE, format!("jwt={jwt}"))
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();

    assert_eq!(response.status(), StatusCode::OK);
    assert!(response
        .headers()
        .get(header::ACCESS_CONTROL_ALLOW_ORIGIN)
        .is_none());
    harness.upstream.verify().await;
}

// ---------------------------------------------------------------------------------------------
// Sanity check that the harness itself doesn't silently no-op (mirrors ref-proxy's own
// "does the state builder actually reach the mock servers" concern).
// ---------------------------------------------------------------------------------------------

#[tokio::test]
async fn direct_gate_call_smoke_test() {
    // Exercises the middleware layer function directly (not just through the router) to catch
    // any accidental divergence between `auth_gate` and how `router::apply_auth_gate` wires it.
    let harness = build_harness().await;
    let state_arc = {
        // Re-derive an Arc<PortcullisState> the same way build_harness did, just to prove
        // `from_fn_with_state`-style direct construction also works end to end.
        let oidc = &harness.oidc_server;
        let tower = &harness.tower_server;
        build_state_for(&oidc.uri(), &tower.uri()).await
    };
    let router: Router<Arc<PortcullisState>> = Router::new()
        .route("/health", get(|| async { "ok" }))
        .layer(from_fn_with_state(state_arc.clone(), auth_gate));
    let app = router.with_state(state_arc);

    let req = Request::builder()
        .uri("/health")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap();
    let response = app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
}

// ---------------------------------------------------------------------------------------------
// Analytics emitter (Story 020, ADR 0058): portcullis posts auth-funnel events to lookout's
// `POST /events` on a spawned task, never awaited by the request that emitted. Lookout is
// faked with wiremock.
// ---------------------------------------------------------------------------------------------

/// A tenant with no providers (so discovery has nothing to do), with `lookoutUpstream` set to
/// `lookout_base` when given.
async fn build_state_with_lookout(lookout_base: Option<&str>) -> Arc<PortcullisState> {
    let mut bundle_json = json!({
        "tenants": {
            "acme": {
                "status": "active",
                "cookie": {
                    "domain": "app.acme.test",
                    "path": "/",
                    "maxAge": 604800,
                    "httpOnly": true,
                    "secure": false,
                },
                "jwt": { "issuer": "authstar", "audience": "acme", "expiresIn": "168h" },
                "identityHashKeyGenerations": [{ "version": 1 }],
                "applications": {
                    "app": {
                        "hosts": ["app.acme.test"],
                        "server": { "publicUrl": "http://app.acme.test" },
                        "upstream": { "base": "http://upstream.invalid", "routes": {}, "timeout": 30 },
                        "exempt": [],
                    }
                }
            }
        },
        "secrets": {
            "tenant-acme-session-key": b64(&generate_pem_key()),
            "tenant-acme-internal-key": b64(&generate_pem_key()),
            "tenant-acme-identity-hash-key-1": b64("identity-hash-key-material"),
        }
    });
    if let Some(base) = lookout_base {
        bundle_json["lookoutUpstream"] = json!({ "address": base });
    }

    let config: Bundle = serde_json::from_value(bundle_json.clone()).unwrap();
    let secrets = RawSecrets::from_bundle_json(&bundle_json).unwrap();
    let http_client = reqwest::Client::new();
    let (state, warnings) = build_state(
        config,
        secrets,
        HttpClients {
            http_client: http_client.clone(),
            proxy_http_client: http_client.clone(),
            tower_http_client: http_client,
        },
        Arc::new(UnreachableEnricher),
        Arc::new(UnreachableApiKeyVerifier),
        "http://tower.invalid".to_string(),
        String::new(),
    )
    .await;
    assert!(
        warnings.is_empty(),
        "expected no startup warnings, got: {:?}",
        warnings.iter().map(|w| w.to_string()).collect::<Vec<_>>()
    );
    Arc::new(state)
}

/// An app with one route that emits `auth.login-succeeded` and answers 200 at once, standing in
/// for the OAuth2 handlers that will emit.
fn emitting_app(state: Arc<PortcullisState>) -> Router {
    Router::new()
        .route(
            "/emit",
            get(|axum::extract::State(state): axum::extract::State<Arc<PortcullisState>>| async move {
                state.analytics.emit(
                    EventContext {
                        tenant: "acme",
                        application: "app",
                        identity_hash: Some("hash-1"),
                    },
                    AuthEvent::LoginSucceeded { idp: "testidp".into() },
                );
                "emitted"
            }),
        )
        .with_state(state)
}

fn emit_request() -> Request<Body> {
    Request::builder()
        .uri("/emit")
        .header(header::HOST, "app.acme.test")
        .body(Body::empty())
        .unwrap()
}

/// Waits up to two seconds for `server` to have received `count` requests.
async fn wait_for_requests(server: &MockServer, count: usize) -> Vec<wiremock::Request> {
    let deadline = Instant::now() + Duration::from_secs(2);
    loop {
        let received = server.received_requests().await.unwrap();
        if received.len() >= count || Instant::now() > deadline {
            return received;
        }
        tokio::time::sleep(Duration::from_millis(20)).await;
    }
}

#[tokio::test]
async fn bundle_lookout_upstream_enables_the_emitter_and_its_absence_disables_it() {
    assert!(build_state_with_lookout(Some("http://lookout.invalid")).await.analytics.is_enabled());
    assert!(!build_state_with_lookout(None).await.analytics.is_enabled());
}

#[tokio::test]
async fn emitter_posts_the_event_body_to_lookout_events() {
    let lookout = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/events"))
        .and(body_json(json!({
            "tenant": "acme",
            "application": "app",
            "eventType": "auth.login-succeeded",
            "identityHash": "hash-1",
            "idp": "testidp",
        })))
        .respond_with(ResponseTemplate::new(202))
        .expect(1)
        .mount(&lookout)
        .await;

    let state = build_state_with_lookout(Some(&lookout.uri())).await;
    let response = emitting_app(state).oneshot(emit_request()).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);

    let received = wait_for_requests(&lookout, 1).await;
    assert_eq!(received.len(), 1, "lookout received no event");
    lookout.verify().await;
}

#[tokio::test]
async fn emitter_posts_a_failure_with_its_reason_and_no_identity_hash() {
    let lookout = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/events"))
        .and(body_json(json!({
            "tenant": "acme",
            "application": "app",
            "eventType": "auth.login-failed",
            "idp": "testidp",
            "reason": "state_mismatch",
        })))
        .respond_with(ResponseTemplate::new(202))
        .expect(1)
        .mount(&lookout)
        .await;

    let emitter = AnalyticsEmitter::new(reqwest::Client::new(), &lookout.uri());
    emitter.emit(
        EventContext {
            tenant: "acme",
            application: "app",
            identity_hash: None,
        },
        AuthEvent::LoginFailed {
            idp: "testidp".into(),
            reason: LoginFailureReason::StateMismatch,
        },
    );

    assert_eq!(wait_for_requests(&lookout, 1).await.len(), 1);
    lookout.verify().await;
}

#[tokio::test]
async fn a_hanging_lookout_does_not_delay_the_request_that_emitted() {
    let lookout = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/events"))
        .respond_with(ResponseTemplate::new(202).set_delay(Duration::from_secs(30)))
        .mount(&lookout)
        .await;

    let state = build_state_with_lookout(Some(&lookout.uri())).await;
    let started = Instant::now();
    let response = emitting_app(state).oneshot(emit_request()).await.unwrap();
    let elapsed = started.elapsed();

    assert_eq!(response.status(), StatusCode::OK);
    let body = response.into_body().collect().await.unwrap().to_bytes();
    assert_eq!(&body[..], b"emitted");
    assert!(
        elapsed < Duration::from_millis(500),
        "the request waited on lookout: {elapsed:?}"
    );
    // The post did go out; it is the reply that hangs.
    assert_eq!(wait_for_requests(&lookout, 1).await.len(), 1);
}

#[tokio::test]
async fn a_refusing_or_failing_lookout_does_not_fail_the_request_that_emitted() {
    // Nothing listens on port 1: the connection is refused.
    let refused = build_state_with_lookout(Some("http://127.0.0.1:1")).await;
    let response = emitting_app(refused).oneshot(emit_request()).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);

    let lookout = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/events"))
        .respond_with(ResponseTemplate::new(500))
        .mount(&lookout)
        .await;
    let failing = build_state_with_lookout(Some(&lookout.uri())).await;
    let response = emitting_app(failing).oneshot(emit_request()).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(wait_for_requests(&lookout, 1).await.len(), 1);
}

#[tokio::test]
async fn a_disabled_emitter_sends_nothing() {
    let state = build_state_with_lookout(None).await;
    let response = emitting_app(state).oneshot(emit_request()).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
}

// ---------------------------------------------------------------------------------------------
// Auth-funnel dispatch from the OAuth2 callback and logout (Story 020, ADR 0058): each outcome
// posts its event to a wiremock lookout, and the response is the same whether lookout answers
// or not.
// ---------------------------------------------------------------------------------------------

/// A fake OIDC provider whose token and userinfo endpoints answer `token` and `userinfo`.
async fn start_oidc(token: ResponseTemplate, userinfo: ResponseTemplate) -> MockServer {
    let oidc = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/.well-known/openid-configuration"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "authorization_endpoint": format!("{}/authorize", oidc.uri()),
            "token_endpoint": format!("{}/token", oidc.uri()),
            "userinfo_endpoint": format!("{}/userinfo", oidc.uri()),
        })))
        .mount(&oidc)
        .await;
    Mock::given(method("POST"))
        .and(path("/token"))
        .respond_with(token)
        .mount(&oidc)
        .await;
    Mock::given(method("GET"))
        .and(path("/userinfo"))
        .respond_with(userinfo)
        .mount(&oidc)
        .await;
    oidc
}

fn token_ok() -> ResponseTemplate {
    ResponseTemplate::new(200).set_body_json(json!({ "access_token": "test-access-token" }))
}

fn userinfo_ok() -> ResponseTemplate {
    ResponseTemplate::new(200).set_body_json(json!({
        "email": "user@example.com",
        "sub": "provider-sub-123",
    }))
}

/// A fake tower whose login-time resolution answers `resolve`.
async fn start_tower(resolve: ResponseTemplate) -> MockServer {
    let tower = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/identities/resolve"))
        .respond_with(resolve)
        .mount(&tower)
        .await;
    tower
}

fn resolved(is_new_account: bool) -> ResponseTemplate {
    ResponseTemplate::new(200).set_body_json(json!({
        "accountId": "acct-1",
        "isNewAccount": is_new_account,
    }))
}

/// A fake lookout that accepts every event.
async fn start_lookout() -> MockServer {
    let lookout = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/events"))
        .respond_with(ResponseTemplate::new(202))
        .mount(&lookout)
        .await;
    lookout
}

/// The `acme` tenant with the `testidp` provider at `oidc_base`, tower at `tower_base`, and
/// `lookoutUpstream` at `lookout_base`, behind the same router the other callback tests use.
async fn login_app_with_lookout(oidc_base: &str, tower_base: &str, lookout_base: &str) -> Router {
    let bundle_json = json!({
        "tenants": {
            "acme": {
                "status": "active",
                "providers": {
                    "testidp": {
                        "clientId": "client-123",
                        "discoveryUrl": oidc_base,
                        "scope": ["openid", "email"],
                    }
                },
                "cookie": {
                    "domain": "app.acme.test",
                    "path": "/",
                    "maxAge": 604800,
                    "httpOnly": true,
                    "secure": false,
                },
                "jwt": { "issuer": "authstar", "audience": "acme", "expiresIn": "168h" },
                "identityHashKeyGenerations": [{ "version": 1 }],
                "applications": {
                    "app": {
                        "hosts": ["app.acme.test"],
                        "server": { "publicUrl": "http://app.acme.test" },
                        "upstream": { "base": "http://upstream.invalid", "routes": {}, "timeout": 30 },
                        "exempt": [],
                        "providers": ["testidp"],
                    }
                }
            }
        },
        "lookoutUpstream": { "address": lookout_base },
        "secrets": {
            "tenant-acme-session-key": b64(&generate_pem_key()),
            "tenant-acme-internal-key": b64(&generate_pem_key()),
            "tenant-acme-identity-hash-key-1": b64("identity-hash-key-material"),
            "tenant-acme-provider-testidp-client-secret": b64("provider-client-secret"),
        }
    });

    let config: Bundle = serde_json::from_value(bundle_json.clone()).unwrap();
    let secrets = RawSecrets::from_bundle_json(&bundle_json).unwrap();
    let http_client = reqwest::Client::new();
    let (state, warnings) = build_state(
        config,
        secrets,
        HttpClients {
            http_client: http_client.clone(),
            proxy_http_client: http_client.clone(),
            tower_http_client: http_client,
        },
        Arc::new(UnreachableEnricher),
        Arc::new(UnreachableApiKeyVerifier),
        tower_base.to_string(),
        String::new(),
    )
    .await;
    assert!(
        warnings.is_empty(),
        "expected no startup warnings, got: {:?}",
        warnings.iter().map(|w| w.to_string()).collect::<Vec<_>>()
    );
    build_app(Arc::new(state))
}

/// Runs the callback on `app` with `query` and the flow cookies `cookies`.
async fn run_callback(app: &Router, query: &str, cookies: String) -> axum::response::Response {
    let req = Request::builder()
        .uri(format!("/oauth2/testidp/callback?{query}"))
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, cookies)
        .body(Body::empty())
        .unwrap();
    app.clone().oneshot(req).await.unwrap()
}

/// Logs in through `app` and runs the callback with a valid state and code.
async fn run_valid_callback(app: &Router) -> axum::response::Response {
    let flow_cookies = perform_login(app).await;
    let state_value = flow_cookies.get("oauth2-state").unwrap().clone();
    run_callback(
        app,
        &format!("code=abc123&state={state_value}"),
        cookie_header(&flow_cookies),
    )
    .await
}

/// The bodies lookout received, once `count` have arrived or two seconds have passed, and after
/// a further short wait so that an unexpected extra event is caught too.
async fn lookout_events(lookout: &MockServer, count: usize) -> Vec<serde_json::Value> {
    wait_for_requests(lookout, count).await;
    tokio::time::sleep(Duration::from_millis(200)).await;
    lookout
        .received_requests()
        .await
        .unwrap()
        .iter()
        .map(|r| serde_json::from_slice(&r.body).unwrap())
        .collect()
}

/// Asserts that lookout received exactly one event, an `auth.login-failed` with `reason`, the
/// provider's `idp`, and no identity hash.
async fn assert_one_login_failed(lookout: &MockServer, reason: &str) {
    let events = lookout_events(lookout, 1).await;
    assert_eq!(
        events,
        vec![json!({
            "tenant": "acme",
            "application": "app",
            "eventType": "auth.login-failed",
            "idp": "testidp",
            "reason": reason,
        })]
    );
}

#[tokio::test]
async fn a_returning_login_emits_login_succeeded_with_idp_and_identity_hash_and_no_signup() {
    let oidc = start_oidc(token_ok(), userinfo_ok()).await;
    let tower = start_tower(resolved(false)).await;
    let lookout = start_lookout().await;
    let app = login_app_with_lookout(&oidc.uri(), &tower.uri(), &lookout.uri()).await;

    let response = run_valid_callback(&app).await;
    assert_eq!(response.status(), StatusCode::FOUND);

    let events = lookout_events(&lookout, 1).await;
    assert_eq!(events.len(), 1, "expected login-succeeded only, got {events:?}");
    let event = &events[0];
    assert_eq!(event["eventType"], "auth.login-succeeded");
    assert_eq!(event["tenant"], "acme");
    assert_eq!(event["application"], "app");
    assert_eq!(event["idp"], "testidp");
    assert!(
        event["identityHash"].as_str().is_some_and(|h| !h.is_empty()),
        "login-succeeded carries the session's identity hash: {event}"
    );
    assert!(event.get("reason").is_none());
    assert!(event.get("accountId").is_none());
    assert!(event.get("isNewAccount").is_none());
}

#[tokio::test]
async fn a_first_login_also_emits_signup_completed_and_no_token_carries_is_new_account() {
    let oidc = start_oidc(token_ok(), userinfo_ok()).await;
    let tower = start_tower(resolved(true)).await;
    let lookout = start_lookout().await;
    let app = login_app_with_lookout(&oidc.uri(), &tower.uri(), &lookout.uri()).await;

    let response = run_valid_callback(&app).await;
    assert_eq!(response.status(), StatusCode::FOUND);
    let session = extract_cookie_value(&set_cookie_headers(&response), "jwt");
    let payload = session.split('.').nth(1).unwrap();
    let claims = base64::engine::general_purpose::URL_SAFE_NO_PAD
        .decode(payload)
        .unwrap();
    assert!(
        !String::from_utf8(claims).unwrap().contains("isNewAccount"),
        "isNewAccount must never reach a token"
    );

    let mut events = lookout_events(&lookout, 2).await;
    events.sort_by_key(|e| e["eventType"].as_str().unwrap().to_string());
    assert_eq!(events.len(), 2, "expected login-succeeded and signup-completed, got {events:?}");
    assert_eq!(events[0]["eventType"], "auth.login-succeeded");
    assert_eq!(events[1]["eventType"], "auth.signup-completed");
    assert_eq!(events[1]["idp"], "testidp");
    assert_eq!(events[0]["identityHash"], events[1]["identityHash"]);
}

#[tokio::test]
async fn a_state_mismatch_emits_login_failed_state_mismatch() {
    let oidc = start_oidc(token_ok(), userinfo_ok()).await;
    let tower = start_tower(resolved(false)).await;
    let lookout = start_lookout().await;
    let app = login_app_with_lookout(&oidc.uri(), &tower.uri(), &lookout.uri()).await;

    let flow_cookies = perform_login(&app).await;
    let response = run_callback(
        &app,
        "code=abc123&state=wrong-state",
        cookie_header(&flow_cookies),
    )
    .await;
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
    assert_one_login_failed(&lookout, "state_mismatch").await;
}

#[tokio::test]
async fn a_missing_pkce_verifier_emits_login_failed_pkce_missing() {
    let oidc = start_oidc(token_ok(), userinfo_ok()).await;
    let tower = start_tower(resolved(false)).await;
    let lookout = start_lookout().await;
    let app = login_app_with_lookout(&oidc.uri(), &tower.uri(), &lookout.uri()).await;

    let flow_cookies = perform_login(&app).await;
    let state_value = flow_cookies.get("oauth2-state").unwrap().clone();
    let response = run_callback(
        &app,
        &format!("code=abc123&state={state_value}"),
        format!("oauth2-state={state_value}"),
    )
    .await;
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
    assert_one_login_failed(&lookout, "pkce_missing").await;
}

#[tokio::test]
async fn a_callback_without_a_code_emits_login_failed_token_exchange_failed() {
    let oidc = start_oidc(token_ok(), userinfo_ok()).await;
    let tower = start_tower(resolved(false)).await;
    let lookout = start_lookout().await;
    let app = login_app_with_lookout(&oidc.uri(), &tower.uri(), &lookout.uri()).await;

    let flow_cookies = perform_login(&app).await;
    let state_value = flow_cookies.get("oauth2-state").unwrap().clone();
    let response = run_callback(
        &app,
        &format!("error=access_denied&state={state_value}"),
        cookie_header(&flow_cookies),
    )
    .await;
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
    assert_one_login_failed(&lookout, "token_exchange_failed").await;
}

#[tokio::test]
async fn a_failed_token_exchange_emits_login_failed_token_exchange_failed() {
    let oidc = start_oidc(
        ResponseTemplate::new(400).set_body_json(json!({ "error": "invalid_grant" })),
        userinfo_ok(),
    )
    .await;
    let tower = start_tower(resolved(false)).await;
    let lookout = start_lookout().await;
    let app = login_app_with_lookout(&oidc.uri(), &tower.uri(), &lookout.uri()).await;

    let response = run_valid_callback(&app).await;
    assert_eq!(response.status(), StatusCode::INTERNAL_SERVER_ERROR);
    // ADR 0058's category only: the provider's own error never reaches lookout.
    assert_one_login_failed(&lookout, "token_exchange_failed").await;
}

#[tokio::test]
async fn a_failed_userinfo_request_emits_login_failed_userinfo_failed() {
    let oidc = start_oidc(token_ok(), ResponseTemplate::new(500)).await;
    let tower = start_tower(resolved(false)).await;
    let lookout = start_lookout().await;
    let app = login_app_with_lookout(&oidc.uri(), &tower.uri(), &lookout.uri()).await;

    let response = run_valid_callback(&app).await;
    assert_eq!(response.status(), StatusCode::INTERNAL_SERVER_ERROR);
    assert_one_login_failed(&lookout, "userinfo_failed").await;
}

#[tokio::test]
async fn a_userinfo_without_email_emits_login_failed_incomplete_profile() {
    let oidc = start_oidc(
        token_ok(),
        ResponseTemplate::new(200).set_body_json(json!({ "sub": "provider-sub-123" })),
    )
    .await;
    let tower = start_tower(resolved(false)).await;
    let lookout = start_lookout().await;
    let app = login_app_with_lookout(&oidc.uri(), &tower.uri(), &lookout.uri()).await;

    let response = run_valid_callback(&app).await;
    assert_eq!(response.status(), StatusCode::INTERNAL_SERVER_ERROR);
    assert_one_login_failed(&lookout, "incomplete_profile").await;
}

#[tokio::test]
async fn a_failed_identity_resolution_is_a_server_fault_and_emits_nothing() {
    let oidc = start_oidc(token_ok(), userinfo_ok()).await;
    let tower = start_tower(ResponseTemplate::new(500)).await;
    let lookout = start_lookout().await;
    let app = login_app_with_lookout(&oidc.uri(), &tower.uri(), &lookout.uri()).await;

    let response = run_valid_callback(&app).await;
    assert_eq!(response.status(), StatusCode::INTERNAL_SERVER_ERROR);
    assert!(lookout_events(&lookout, 1).await.is_empty());
}

// I-0084: tower's resolve finished late while the shared Postgres stalled, and portcullis had
// already answered the login 500 at its 5 s budget. A resolve that takes 7 s now logs in.
#[tokio::test]
async fn a_login_whose_identity_resolution_takes_seven_seconds_still_issues_a_session() {
    let oidc = start_oidc(token_ok(), userinfo_ok()).await;
    let tower = start_tower(resolved(false).set_delay(Duration::from_secs(7))).await;
    let lookout = start_lookout().await;
    let app = login_app_with_lookout(&oidc.uri(), &tower.uri(), &lookout.uri()).await;

    let response = run_valid_callback(&app).await;
    assert_eq!(response.status(), StatusCode::FOUND);
    assert!(!extract_cookie_value(&set_cookie_headers(&response), "jwt").is_empty());
}

#[tokio::test]
async fn an_identity_resolution_past_its_budget_fails_once_without_a_retry() {
    use authstar_middleware::identities::{resolve_identity_within, IdentityResolveError};

    let tower = start_tower(resolved(false).set_delay(Duration::from_secs(2))).await;
    let started = Instant::now();
    let result = resolve_identity_within(
        Duration::from_millis(300),
        &reqwest::Client::new(),
        &tower.uri(),
        "acme",
        "testidp",
        &["hash-1".to_string()],
        "user@example.com",
        None,
    )
    .await;

    assert!(
        matches!(result, Err(IdentityResolveError::Request(_))),
        "expected a request error past the budget, got {result:?}"
    );
    assert!(started.elapsed() < Duration::from_secs(2), "the budget bounds the call");
    // No retry: tower's resolve of a new identity is a find, then a create, so a second
    // request could make a second account. The callback answers any resolve error 500
    // (a_failed_identity_resolution_is_a_server_fault_and_emits_nothing).
    assert_eq!(tower.received_requests().await.unwrap().len(), 1);
}

#[tokio::test]
async fn the_callback_answers_the_same_with_lookout_down() {
    let oidc = start_oidc(token_ok(), userinfo_ok()).await;
    let tower = start_tower(resolved(true)).await;
    // Nothing listens on port 1: every post to lookout is refused.
    let app = login_app_with_lookout(&oidc.uri(), &tower.uri(), "http://127.0.0.1:1").await;

    let response = run_valid_callback(&app).await;
    assert_eq!(response.status(), StatusCode::FOUND);
    assert_eq!(response.headers().get(header::LOCATION).unwrap(), "/");
    assert!(set_cookie_headers(&response)
        .iter()
        .any(|c| c.starts_with("jwt=")));

    let flow_cookies = perform_login(&app).await;
    let response = run_callback(
        &app,
        "code=abc123&state=wrong-state",
        cookie_header(&flow_cookies),
    )
    .await;
    assert_eq!(response.status(), StatusCode::BAD_REQUEST);
}

async fn run_logout(app: &Router, cookie: Option<String>) -> axum::response::Response {
    let mut req = Request::builder()
        .uri("/oauth2/logout")
        .header(header::HOST, "app.acme.test");
    if let Some(cookie) = cookie {
        req = req.header(header::COOKIE, cookie);
    }
    app.clone()
        .oneshot(req.body(Body::empty()).unwrap())
        .await
        .unwrap()
}

#[tokio::test]
async fn logout_with_a_verified_session_emits_logout_with_its_identity_hash() {
    let oidc = start_oidc(token_ok(), userinfo_ok()).await;
    let tower = start_tower(resolved(false)).await;
    let lookout = start_lookout().await;
    let app = login_app_with_lookout(&oidc.uri(), &tower.uri(), &lookout.uri()).await;

    let login = run_valid_callback(&app).await;
    let session = extract_cookie_value(&set_cookie_headers(&login), "jwt");
    let login_hash = lookout_events(&lookout, 1).await[0]["identityHash"].clone();

    let response = run_logout(&app, Some(format!("jwt={session}"))).await;
    assert_eq!(response.status(), StatusCode::FOUND);

    let events = lookout_events(&lookout, 2).await;
    assert_eq!(events.len(), 2, "expected login-succeeded then logout, got {events:?}");
    assert_eq!(
        events[1],
        json!({
            "tenant": "acme",
            "application": "app",
            "eventType": "auth.logout",
            "identityHash": login_hash,
        })
    );
}

#[tokio::test]
async fn logout_without_a_verified_session_emits_logout_without_an_identity_hash() {
    let oidc = start_oidc(token_ok(), userinfo_ok()).await;
    let tower = start_tower(resolved(false)).await;
    let lookout = start_lookout().await;
    let app = login_app_with_lookout(&oidc.uri(), &tower.uri(), &lookout.uri()).await;

    let no_cookie = run_logout(&app, None).await;
    assert_eq!(no_cookie.status(), StatusCode::FOUND);
    let forged = run_logout(&app, Some("jwt=not.a.session".to_string())).await;
    assert_eq!(forged.status(), StatusCode::FOUND);

    let logout = json!({ "tenant": "acme", "application": "app", "eventType": "auth.logout" });
    assert_eq!(lookout_events(&lookout, 2).await, vec![logout.clone(), logout]);
}

#[tokio::test]
async fn logout_answers_the_same_with_lookout_down() {
    let oidc = start_oidc(token_ok(), userinfo_ok()).await;
    let tower = start_tower(resolved(false)).await;
    let app = login_app_with_lookout(&oidc.uri(), &tower.uri(), "http://127.0.0.1:1").await;

    let response = run_logout(&app, None).await;
    assert_eq!(response.status(), StatusCode::FOUND);
    assert_eq!(response.headers().get(header::LOCATION).unwrap(), "/");
    assert!(set_cookie_headers(&response)
        .iter()
        .any(|c| c.starts_with("jwt=") && c.contains("Max-Age=0")));
}

// ---------------------------------------------------------------------------------------------
// Hosted upgrade page proxied to web behind the gate (ADR 0065, ADR 0066)
// ---------------------------------------------------------------------------------------------

async fn web_harness(web: &MockServer) -> Harness {
    build_harness_with_web(Some(json!({ "address": web.uri(), "timeout": 1 }))).await
}

#[tokio::test]
async fn upgrade_page_forwards_to_web_with_internal_jwt_and_host() {
    let web = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/_authstar/upgrade"))
        .and(header_matcher("x-forwarded-host", "app.acme.test"))
        .respond_with(ResponseTemplate::new(200).set_body_string("<h1>Plans</h1>"))
        .expect(1)
        .mount(&web)
        .await;
    let harness = web_harness(&web).await;
    let jwt = login_and_get_session_cookie(&harness.app).await;

    let req = Request::builder()
        .uri("/_authstar/upgrade")
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, format!("jwt={jwt}"))
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(body_string(response).await, "<h1>Plans</h1>");

    let received = web.received_requests().await.unwrap();
    let auth = received[0]
        .headers
        .get("authorization")
        .expect("the internal JWT is forwarded")
        .to_str()
        .unwrap();
    let token = auth.strip_prefix("Bearer ").expect("a bearer token");
    assert_ne!(
        token, jwt,
        "the internal JWT, not the session cookie, is forwarded"
    );
    let claims = decode_claims(token);
    assert_eq!(claims["sub"], "user@example.com");
    assert_eq!(claims["accountId"], "acct-1");
}

#[tokio::test]
async fn upgrade_form_post_relays_webs_303_to_stripe_unfollowed() {
    let web = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/_authstar/upgrade"))
        .and(body_string_contains("planMappingId=pm_1"))
        .respond_with(
            ResponseTemplate::new(303)
                .insert_header("location", "https://checkout.stripe.com/c/pay/cs_test_1")
                .append_header("set-cookie", "a=1; Path=/")
                .append_header("set-cookie", "b=2; Path=/"),
        )
        .expect(1)
        .mount(&web)
        .await;
    let harness = web_harness(&web).await;
    let jwt = login_and_get_session_cookie(&harness.app).await;

    let req = Request::builder()
        .method("POST")
        .uri("/_authstar/upgrade")
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, format!("jwt={jwt}"))
        .header(header::CONTENT_TYPE, "application/x-www-form-urlencoded")
        .body(Body::from("planMappingId=pm_1"))
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::SEE_OTHER);
    assert_eq!(
        response.headers().get(header::LOCATION).unwrap(),
        "https://checkout.stripe.com/c/pay/cs_test_1"
    );
    assert_eq!(set_cookie_headers(&response).len(), 2);
}

#[tokio::test]
async fn upgrade_return_pages_forward_with_their_query() {
    let web = MockServer::start().await;
    for page in ["/_authstar/upgrade/success", "/_authstar/upgrade/cancelled"] {
        Mock::given(method("GET"))
            .and(path(page))
            .and(query_param("session_id", "cs_test_1"))
            .respond_with(ResponseTemplate::new(200).set_body_string(page))
            .expect(1)
            .mount(&web)
            .await;
    }
    let harness = web_harness(&web).await;
    let jwt = login_and_get_session_cookie(&harness.app).await;

    for page in ["/_authstar/upgrade/success", "/_authstar/upgrade/cancelled"] {
        let req = Request::builder()
            .uri(format!("{page}?session_id=cs_test_1"))
            .header(header::HOST, "app.acme.test")
            .header(header::COOKIE, format!("jwt={jwt}"))
            .body(Body::empty())
            .unwrap();
        let response = harness.app.clone().oneshot(req).await.unwrap();
        assert_eq!(response.status(), StatusCode::OK, "{page}");
        assert_eq!(body_string(response).await, page);
    }
}

#[tokio::test]
async fn upgrade_page_without_session_redirects_to_sign_in() {
    let web = MockServer::start().await;
    Mock::given(method("GET"))
        .respond_with(ResponseTemplate::new(200))
        .expect(0)
        .mount(&web)
        .await;
    let harness = web_harness(&web).await;

    let req = Request::builder()
        .uri("/_authstar/upgrade")
        .header(header::HOST, "app.acme.test")
        .header(header::ACCEPT, "text/html")
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::FOUND);
    assert_eq!(
        response.headers().get(header::LOCATION).unwrap(),
        "/oauth2/testidp/login"
    );
    assert!(set_cookie_headers(&response)
        .iter()
        .any(|c| c.starts_with("authstar-return=/_authstar/upgrade")));
}

#[tokio::test]
async fn upgrade_page_without_web_upstream_is_503() {
    let harness = build_harness().await;
    let jwt = login_and_get_session_cookie(&harness.app).await;

    let req = Request::builder()
        .uri("/_authstar/upgrade")
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, format!("jwt={jwt}"))
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::SERVICE_UNAVAILABLE);
}

#[tokio::test]
async fn upgrade_page_with_unreachable_web_is_502() {
    // A port that was just bound and released: nothing listens there, so the connection is
    // refused at once rather than left to time out.
    let closed_port = std::net::TcpListener::bind("127.0.0.1:0")
        .unwrap()
        .local_addr()
        .unwrap()
        .port();
    let harness = build_harness_with_web(Some(json!({
        "address": format!("http://127.0.0.1:{closed_port}"),
        "timeout": 5,
    })))
    .await;
    let jwt = login_and_get_session_cookie(&harness.app).await;

    let req = Request::builder()
        .uri("/_authstar/upgrade")
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, format!("jwt={jwt}"))
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::BAD_GATEWAY);
}

#[tokio::test]
async fn upgrade_page_with_slow_web_is_504() {
    let web = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/_authstar/upgrade"))
        .respond_with(ResponseTemplate::new(200).set_delay(std::time::Duration::from_secs(3)))
        .mount(&web)
        .await;
    let harness = web_harness(&web).await;
    let jwt = login_and_get_session_cookie(&harness.app).await;

    let req = Request::builder()
        .uri("/_authstar/upgrade")
        .header(header::HOST, "app.acme.test")
        .header(header::COOKIE, format!("jwt={jwt}"))
        .body(Body::empty())
        .unwrap();
    let response = harness.app.oneshot(req).await.unwrap();
    assert_eq!(response.status(), StatusCode::GATEWAY_TIMEOUT);
}
