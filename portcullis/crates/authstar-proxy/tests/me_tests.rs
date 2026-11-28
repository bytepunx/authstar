//! `/_authstar/me/subscription` (ADR 0071): the gated forward to keep. The gate itself is
//! covered by the gate tests; here the handler is mostly exercised directly with the
//! `ForwardContext` the gate would have inserted, against a wiremock keep. The one exception,
//! `a_session_with_tower_unreachable_reaches_keep_with_a_degraded_token_and_relays_its_503`,
//! runs the real gate in front, to reproduce I-0038.

use std::sync::Arc;

use authstar_config::bundle::{CookieConfig, TenantJwtConfig, TenantStatus, UpstreamConfig};
use authstar_middleware::analytics::AnalyticsEmitter;
use authstar_middleware::api_key_verifier::UnreachableApiKeyVerifier;
use authstar_middleware::context::ForwardContext;
use authstar_middleware::enricher::{ClaimsEnricher, EnrichmentContext, EnrichmentOutcome};
use authstar_middleware::identity_hash::IdentityHashKeys;
use authstar_middleware::jwt::session::{sign_session, SignSessionParams};
use authstar_middleware::keys::{EcKeyGenerations, EcKeyPair};
use authstar_middleware::rate_limit::ApiKeyRateLimiter;
use authstar_middleware::router::{apply_auth_gate, me_routes};
use authstar_middleware::state::{ApplicationRuntime, PortcullisState, TenantRuntime};
use axum::async_trait;
use axum::body::Body;
use axum::http::{header, Request, StatusCode};
use axum::Router;
use indexmap::IndexMap;
use tower::ServiceExt;
use wiremock::matchers::{method, path};
use wiremock::{Mock, MockServer, ResponseTemplate};

/// Answers every enrichment as `Unreachable`, as tower does while it restarts: unused by the
/// handler-only tests, and the cause of the degraded token in the gated one.
struct NeverEnricher;
#[async_trait]
impl ClaimsEnricher for NeverEnricher {
    async fn enrich(&self, _ctx: &EnrichmentContext) -> EnrichmentOutcome {
        EnrichmentOutcome::Unreachable("tower unreachable".to_string())
    }
}

/// A throwaway P-256 key for this test file alone, signing both the session cookie and the
/// internal token. It works against nothing but these in-process tests.
const TEST_KEY_PEM: &str = "-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgtGAemKovuqe7EKGY
XJzhVzjjZYHp32GXnzCKwJVxGjGhRANCAASUZigTxCs/kIIDgURE62yOODIX2tvP
HKCcEyAk5P8GZnO5DUM4thJ0VyW+SCHvyMRSA7UV6Usjx4B+sC3lMxqE
-----END PRIVATE KEY-----
";

fn test_key() -> Arc<EcKeyPair> {
    Arc::new(EcKeyPair::from_pem_bytes(TEST_KEY_PEM.as_bytes()).unwrap())
}

fn test_state(keep_base_url: String) -> Arc<PortcullisState> {
    test_state_with_keys(
        keep_base_url,
        EcKeyGenerations::new(vec![]),
        EcKeyGenerations::new(vec![]),
    )
}

fn test_state_with_keys(
    keep_base_url: String,
    session_keys: EcKeyGenerations,
    internal_keys: EcKeyGenerations,
) -> Arc<PortcullisState> {
    let application = ApplicationRuntime {
        slug: "loci".to_string(),
        hosts: vec!["loci.bytepunx.test".to_string()],
        public_url: "https://loci.bytepunx.test".to_string(),
        upstream: UpstreamConfig {
            base: "http://upstream.invalid".to_string(),
            routes: IndexMap::new(),
            timeout: 2,
        },
        cors: None,
        exempt: vec![],
        login_url: None,
        exposed_providers: vec![],
        websocket_idle_timeout: std::time::Duration::from_secs(300),
    };
    let mut applications = IndexMap::new();
    applications.insert("loci".to_string(), application);
    let tenant = TenantRuntime {
        slug: "bytepunx".to_string(),
        status: TenantStatus::Active,
        cookie: CookieConfig {
            domain: ".bytepunx.test".to_string(),
            path: "/".to_string(),
            max_age: 604800,
            http_only: true,
            secure: true,
        },
        jwt: TenantJwtConfig {
            issuer: "authstar".to_string(),
            audience: "bytepunx".to_string(),
            expires_in: "168h".to_string(),
        },
        branding: None,
        session_keys,
        internal_keys,
        identity_hash_keys: IdentityHashKeys::new(vec![]),
        providers: IndexMap::new(),
        provider_client_secrets: IndexMap::new(),
        resolved_providers: IndexMap::new(),
        applications,
    };
    let mut tenants = IndexMap::new();
    let mut host_index = IndexMap::new();
    host_index.insert(
        "loci.bytepunx.test".to_string(),
        ("bytepunx".to_string(), "loci".to_string()),
    );
    tenants.insert("bytepunx".to_string(), tenant);
    Arc::new(PortcullisState {
        tenants,
        host_index,
        web_upstream: None,
        http_client: reqwest::Client::new(),
        proxy_http_client: reqwest::Client::new(),
        enricher: Arc::new(NeverEnricher),
        api_key_verifier: Arc::new(UnreachableApiKeyVerifier),
        api_key_rate_limiter: ApiKeyRateLimiter::new(),
        tower_http_client: reqwest::Client::new(),
        tower_base_url: String::new(),
        keep_base_url,
        analytics: AnalyticsEmitter::disabled(),
    })
}

fn app(state: Arc<PortcullisState>) -> Router {
    me_routes().with_state(state)
}

fn request(token: Option<&str>) -> Request<Body> {
    let mut req = Request::builder()
        .method("GET")
        .uri("/_authstar/me/subscription")
        .header(header::HOST, "loci.bytepunx.test")
        .body(Body::empty())
        .unwrap();
    req.extensions_mut().insert(ForwardContext {
        tenant_slug: "bytepunx".to_string(),
        application_slug: "loci".to_string(),
        internal_token: token.map(str::to_string),
    });
    req
}

#[tokio::test]
async fn forwards_the_internal_token_as_a_bearer_and_relays_keeps_body() {
    let keep = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/me/subscription"))
        .respond_with(ResponseTemplate::new(200).set_body_string(
            r#"{"status":"active","planName":"Pro","currentPeriodEnd":"2026-12-01T00:00:00.000Z"}"#,
        ))
        .mount(&keep)
        .await;

    let response = app(test_state(keep.uri()))
        .oneshot(request(Some("ey.internal.token")))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let body = axum::body::to_bytes(response.into_body(), usize::MAX)
        .await
        .unwrap();
    assert_eq!(
        body.as_ref(),
        br#"{"status":"active","planName":"Pro","currentPeriodEnd":"2026-12-01T00:00:00.000Z"}"#
    );

    let received = keep.received_requests().await.unwrap();
    assert_eq!(received.len(), 1);
    assert_eq!(
        received[0].headers.get("authorization").unwrap(),
        "Bearer ey.internal.token"
    );
}

#[tokio::test]
async fn relays_keeps_error_status() {
    let keep = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/me/subscription"))
        .respond_with(ResponseTemplate::new(403).set_body_string(r#"{"error":"forbidden"}"#))
        .mount(&keep)
        .await;

    let response = app(test_state(keep.uri()))
        .oneshot(request(Some("t")))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::FORBIDDEN);
}

#[tokio::test]
async fn is_unauthorized_when_the_gate_minted_no_token() {
    let keep = MockServer::start().await;
    let response = app(test_state(keep.uri()))
        .oneshot(request(None))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
    assert!(keep.received_requests().await.unwrap().is_empty());
}

#[tokio::test]
async fn is_service_unavailable_without_a_keep_upstream() {
    let response = app(test_state(String::new()))
        .oneshot(request(Some("t")))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::SERVICE_UNAVAILABLE);
}

#[tokio::test]
async fn is_bad_gateway_when_keep_is_unreachable() {
    let response = app(test_state("http://127.0.0.1:9".to_string()))
        .oneshot(request(Some("t")))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::BAD_GATEWAY);
}

/// Decodes a JWT's payload segment (base64url, no padding) into JSON. authstar-proxy has no
/// base64 dependency, and this test needs only the decode.
fn jwt_payload(token: &str) -> serde_json::Value {
    const ALPHABET: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let segment = token.split('.').nth(1).expect("a JWT has a payload segment");
    let mut bytes = Vec::new();
    let mut buffer: u32 = 0;
    let mut bits = 0;
    for c in segment.bytes() {
        let value = ALPHABET
            .iter()
            .position(|&a| a == c)
            .expect("base64url character") as u32;
        buffer = (buffer << 6) | value;
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            bytes.push((buffer >> bits) as u8);
            buffer &= (1 << bits) - 1;
        }
    }
    serde_json::from_slice(&bytes).unwrap()
}

/// I-0038: tower is unreachable (restarting), so the gate fails open and mints a degraded
/// internal token with no account (ADR 0003). That token reaches keep, which answers it with a
/// 503 rather than a 403, and portcullis relays keep's status, `Retry-After`, and body unchanged.
#[tokio::test]
async fn a_session_with_tower_unreachable_reaches_keep_with_a_degraded_token_and_relays_its_503()
{
    let keep = MockServer::start().await;
    Mock::given(method("GET"))
        .and(path("/me/subscription"))
        .respond_with(
            ResponseTemplate::new(503)
                .insert_header("retry-after", "5")
                .set_body_string(r#"{"error":"unavailable"}"#),
        )
        .mount(&keep)
        .await;

    let key = test_key();
    let state = test_state_with_keys(
        keep.uri(),
        EcKeyGenerations::new(vec![(1, key.clone())]),
        EcKeyGenerations::new(vec![(1, key.clone())]),
    );
    let session = sign_session(
        &key,
        SignSessionParams {
            email: "user@example.com",
            idp: "testidp",
            identity_hash: "identity-hash-1",
            issuer: "authstar",
            audience: "bytepunx",
            expires_in: "168h",
        },
    )
    .unwrap();
    let gated = apply_auth_gate(me_routes(), state.clone()).with_state(state);

    let req = Request::builder()
        .method("GET")
        .uri("/_authstar/me/subscription")
        .header(header::HOST, "loci.bytepunx.test")
        .header(header::COOKIE, format!("jwt={session}"))
        .body(Body::empty())
        .unwrap();
    let response = gated.oneshot(req).await.unwrap();

    assert_eq!(response.status(), StatusCode::SERVICE_UNAVAILABLE);
    assert_eq!(
        response.headers().get(header::RETRY_AFTER).map(|v| v.as_bytes()),
        Some(b"5".as_slice()),
    );
    let body = axum::body::to_bytes(response.into_body(), usize::MAX)
        .await
        .unwrap();
    assert_eq!(body.as_ref(), br#"{"error":"unavailable"}"#);

    let received = keep.received_requests().await.unwrap();
    assert_eq!(received.len(), 1);
    let bearer = received[0]
        .headers
        .get("authorization")
        .expect("keep got the internal token")
        .to_str()
        .unwrap();
    let token = bearer.strip_prefix("Bearer ").expect("a bearer token");
    let claims = jwt_payload(token);
    assert_eq!(claims["enrichmentStatus"], "degraded");
    assert_eq!(claims["sub"], "user@example.com");
    assert!(claims.get("accountId").is_none(), "a degraded token carries no account");
}
