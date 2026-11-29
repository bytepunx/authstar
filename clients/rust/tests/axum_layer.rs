//! Drives an axum router through `authstar_client::axum`'s layer and extractor, with tokens
//! minted by portcullis's own `sign_internal`.
#![cfg(feature = "axum")]

use std::future::Future;
use std::sync::Arc;

use authstar_client::axum::{Claims, InternalJwtLayer, Rejection};
use authstar_client::{Error, ErrorReason, KeySource, StaticKeys};
use authstar_middleware::jwt::internal::{
    allow_claims, degraded_claims, sign_internal, BaselineIdentity,
};
use authstar_middleware::keys::EcKeyPair;
use axum::body::{to_bytes, Body};
use axum::http::{header, Request, StatusCode};
use axum::response::Response;
use axum::routing::get;
use axum::Router;
use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use jsonwebtoken::DecodingKey;
use ring::rand::SystemRandom;
use ring::signature::{EcdsaKeyPair, ECDSA_P256_SHA256_FIXED_SIGNING};
use serde_json::json;
use tower::ServiceExt;

const TENANT: &str = "acme";

/// A keypair built as portcullis builds one from a signet secret: a PKCS#8 PEM.
fn portcullis_keypair() -> EcKeyPair {
    let pkcs8 =
        EcdsaKeyPair::generate_pkcs8(&ECDSA_P256_SHA256_FIXED_SIGNING, &SystemRandom::new())
            .expect("generate a P-256 key");
    let body = STANDARD.encode(pkcs8.as_ref());
    let mut pem = String::from("-----BEGIN PRIVATE KEY-----\n");
    for line in body.as_bytes().chunks(64) {
        pem.push_str(std::str::from_utf8(line).unwrap());
        pem.push('\n');
    }
    pem.push_str("-----END PRIVATE KEY-----\n");
    EcKeyPair::from_pem_bytes(pem.as_bytes()).expect("portcullis parses the key")
}

fn jwks_of(key: &EcKeyPair) -> StaticKeys {
    let jwks = json!({ "keys": [key.to_jwk()] });
    StaticKeys::from_jwks_json(&serde_json::to_vec(&jwks).unwrap()).unwrap()
}

fn identity() -> BaselineIdentity<'static> {
    BaselineIdentity {
        email: "admin@example.com",
        idp: "dex",
        identity_hash: "abc123",
    }
}

fn ok_token(key: &EcKeyPair) -> String {
    let claims = allow_claims(
        identity(),
        "acct-1".to_string(),
        vec![],
        vec!["member".to_string()],
        vec!["tenant:manage".to_string()],
        json!({}),
        false,
    );
    sign_internal(key, &claims, TENANT).unwrap()
}

/// What the handler saw: the email, the enrichment status, and the roles.
async fn whoami(Claims(claims): Claims) -> String {
    format!(
        "{} {:?} {:?}",
        claims.email(),
        claims.enrichment_status,
        claims.roles
    )
}

fn app<K: KeySource + Send + Sync + 'static>(keys: K) -> Router {
    Router::new()
        .route("/whoami", get(whoami))
        .layer(InternalJwtLayer::new(keys, TENANT))
}

fn request(authorization: Option<&str>) -> axum::http::request::Builder {
    let builder = Request::get("/whoami");
    match authorization {
        Some(value) => builder.header(header::AUTHORIZATION, value),
        None => builder,
    }
}

async fn send(app: Router, request: Request<Body>) -> Response {
    app.oneshot(request).await.unwrap()
}

async fn body_of(response: Response) -> String {
    String::from_utf8(
        to_bytes(response.into_body(), usize::MAX)
            .await
            .unwrap()
            .to_vec(),
    )
    .unwrap()
}

/// A refusal is empty, says `Bearer` on a 401, and carries its rejection for an outer layer.
async fn assert_refused(response: Response, status: StatusCode, rejection: Rejection) {
    assert_eq!(response.status(), status);
    assert_eq!(response.extensions().get::<Rejection>(), Some(&rejection));
    let challenge = response.headers().get(header::WWW_AUTHENTICATE).cloned();
    if status == StatusCode::UNAUTHORIZED {
        assert_eq!(challenge.unwrap(), "Bearer");
    } else {
        assert!(challenge.is_none());
    }
    assert_eq!(body_of(response).await, "");
}

#[tokio::test]
async fn a_valid_token_reaches_the_handler_with_its_claims() {
    let key = portcullis_keypair();
    let token = ok_token(&key);

    let response = send(
        app(jwks_of(&key)),
        request(Some(&format!("Bearer {token}")))
            .body(Body::empty())
            .unwrap(),
    )
    .await;

    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        body_of(response).await,
        r#"admin@example.com Ok ["member"]"#
    );
}

#[tokio::test]
async fn a_degraded_token_reaches_the_handler_as_degraded() {
    let key = portcullis_keypair();
    let token = sign_internal(&key, &degraded_claims(identity()), TENANT).unwrap();

    let response = send(
        app(jwks_of(&key)),
        request(Some(&format!("Bearer {token}")))
            .body(Body::empty())
            .unwrap(),
    )
    .await;

    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(body_of(response).await, "admin@example.com Degraded []");
}

#[tokio::test]
async fn a_websocket_upgrade_request_is_verified_and_reaches_the_handler() {
    let key = portcullis_keypair();
    let token = ok_token(&key);
    let upgrade = request(Some(&format!("Bearer {token}")))
        .header(header::CONNECTION, "Upgrade")
        .header(header::UPGRADE, "websocket")
        .header(header::SEC_WEBSOCKET_KEY, "dGhlIHNhbXBsZSBub25jZQ==")
        .header(header::SEC_WEBSOCKET_VERSION, "13")
        .body(Body::empty())
        .unwrap();

    let response = send(app(jwks_of(&key)), upgrade).await;

    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        body_of(response).await,
        r#"admin@example.com Ok ["member"]"#
    );
}

#[tokio::test]
async fn a_websocket_upgrade_request_without_a_token_gets_401() {
    let key = portcullis_keypair();
    let upgrade = request(None)
        .header(header::CONNECTION, "Upgrade")
        .header(header::UPGRADE, "websocket")
        .header(header::SEC_WEBSOCKET_KEY, "dGhlIHNhbXBsZSBub25jZQ==")
        .header(header::SEC_WEBSOCKET_VERSION, "13")
        .body(Body::empty())
        .unwrap();

    let response = send(app(jwks_of(&key)), upgrade).await;

    assert_refused(response, StatusCode::UNAUTHORIZED, Rejection::MissingToken).await;
}

#[tokio::test]
async fn a_missing_header_gets_401() {
    let key = portcullis_keypair();

    let response = send(
        app(jwks_of(&key)),
        request(None).body(Body::empty()).unwrap(),
    )
    .await;

    assert_refused(response, StatusCode::UNAUTHORIZED, Rejection::MissingToken).await;
}

#[tokio::test]
async fn a_header_that_is_not_bearer_gets_401() {
    let key = portcullis_keypair();
    let token = ok_token(&key);

    let response = send(
        app(jwks_of(&key)),
        request(Some(&format!("Basic {token}")))
            .body(Body::empty())
            .unwrap(),
    )
    .await;

    assert_refused(response, StatusCode::UNAUTHORIZED, Rejection::MissingToken).await;
}

#[tokio::test]
async fn an_expired_token_gets_401() {
    let key = portcullis_keypair();
    let mut claims = degraded_claims(identity());
    claims.iat -= 3600;
    claims.exp -= 3600;
    let token = sign_internal(&key, &claims, TENANT).unwrap();

    let response = send(
        app(jwks_of(&key)),
        request(Some(&format!("Bearer {token}")))
            .body(Body::empty())
            .unwrap(),
    )
    .await;

    assert_refused(
        response,
        StatusCode::UNAUTHORIZED,
        Rejection::Refused(ErrorReason::Expired),
    )
    .await;
}

#[tokio::test]
async fn a_token_for_another_tenant_gets_401() {
    let key = portcullis_keypair();
    let token = sign_internal(&key, &degraded_claims(identity()), "globex").unwrap();

    let response = send(
        app(jwks_of(&key)),
        request(Some(&format!("Bearer {token}")))
            .body(Body::empty())
            .unwrap(),
    )
    .await;

    assert_refused(
        response,
        StatusCode::UNAUTHORIZED,
        Rejection::Refused(ErrorReason::WrongTenant),
    )
    .await;
}

/// A key source whose key set can never be read, as when the JWKS host is down.
struct Unreachable;

impl KeySource for Unreachable {
    fn key(&self, _kid: &str) -> impl Future<Output = Result<Arc<DecodingKey>, Error>> + Send {
        std::future::ready(Err(Error::new(
            ErrorReason::KeyResolutionFailed,
            "the JWKS host is unreachable",
        )))
    }
}

#[tokio::test]
async fn a_key_source_that_fails_gets_503() {
    let key = portcullis_keypair();
    let token = ok_token(&key);

    let response = send(
        app(Unreachable),
        request(Some(&format!("Bearer {token}")))
            .body(Body::empty())
            .unwrap(),
    )
    .await;

    assert_refused(
        response,
        StatusCode::SERVICE_UNAVAILABLE,
        Rejection::Refused(ErrorReason::KeyResolutionFailed),
    )
    .await;
}

#[tokio::test]
async fn the_extractor_answers_401_on_a_route_the_layer_does_not_cover() {
    let app = Router::new().route("/whoami", get(whoami));

    let response = send(app, request(None).body(Body::empty()).unwrap()).await;

    assert_refused(response, StatusCode::UNAUTHORIZED, Rejection::MissingToken).await;
}
