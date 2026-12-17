//! Drives an actix-web application through `authstar_client::actix`'s middleware and
//! extractor, with tokens minted by portcullis's own `sign_internal`.
#![cfg(feature = "actix")]

use std::collections::HashMap;
use std::future::Future;
use std::sync::Arc;

use actix_web::body::MessageBody;
use actix_web::dev::{Service, ServiceResponse};
use actix_web::http::header::{
    AUTHORIZATION, CONNECTION, SEC_WEBSOCKET_KEY, SEC_WEBSOCKET_VERSION, UPGRADE, WWW_AUTHENTICATE,
};
use actix_web::http::StatusCode;
use actix_web::test::{call_service, init_service, read_body, TestRequest};
use actix_web::{web, App};
use authstar_client::actix::{Claims, InternalJwt, Rejection};
use authstar_client::{Error, ErrorReason, KeySource, StaticKeys, TenantKeySource};
use authstar_middleware::jwt::internal::{
    allow_claims, degraded_claims, sign_internal, BaselineIdentity,
};
use authstar_middleware::keys::EcKeyPair;
use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use jsonwebtoken::DecodingKey;
use ring::rand::SystemRandom;
use ring::signature::{EcdsaKeyPair, ECDSA_P256_SHA256_FIXED_SIGNING};
use serde_json::json;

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

fn ok_token_for(key: &EcKeyPair, tenant: &str) -> String {
    let claims = allow_claims(
        identity(),
        "acct-1".to_string(),
        vec![],
        vec!["member".to_string()],
        vec!["tenant:manage".to_string()],
        json!({}),
        false,
    );
    sign_internal(key, &claims, tenant).unwrap()
}

fn ok_token(key: &EcKeyPair) -> String {
    ok_token_for(key, TENANT)
}

/// What the handler saw: the tenant, the email, the enrichment status, and the roles.
async fn whoami(Claims(claims): Claims) -> String {
    format!(
        "{} {} {:?} {:?}",
        claims.tenant,
        claims.email(),
        claims.enrichment_status,
        claims.roles
    )
}

/// The response of an application wrapped in `jwt` to `request`.
async fn send(
    jwt: InternalJwt,
    request: TestRequest,
) -> ServiceResponse<impl MessageBody<Error = impl std::fmt::Debug>> {
    let app = init_service(App::new().wrap(jwt).route("/whoami", web::get().to(whoami))).await;
    call_service(&app, request.to_request()).await
}

fn request(authorization: Option<&str>) -> TestRequest {
    let request = TestRequest::get().uri("/whoami");
    match authorization {
        Some(value) => request.insert_header((AUTHORIZATION, value)),
        None => request,
    }
}

fn bearer(token: &str) -> Option<String> {
    Some(format!("Bearer {token}"))
}

fn upgrade(request: TestRequest) -> TestRequest {
    request
        .insert_header((CONNECTION, "Upgrade"))
        .insert_header((UPGRADE, "websocket"))
        .insert_header((SEC_WEBSOCKET_KEY, "dGhlIHNhbXBsZSBub25jZQ=="))
        .insert_header((SEC_WEBSOCKET_VERSION, "13"))
}

async fn body_of<B>(response: ServiceResponse<B>) -> String
where
    B: MessageBody,
    B::Error: std::fmt::Debug,
{
    String::from_utf8(read_body(response).await.to_vec()).unwrap()
}

/// A refusal is empty, says `Bearer` on a 401, and carries its rejection for an outer
/// middleware.
async fn assert_refused<B>(response: ServiceResponse<B>, status: StatusCode, rejection: Rejection)
where
    B: MessageBody,
    B::Error: std::fmt::Debug,
{
    assert_eq!(response.status(), status);
    assert_eq!(
        response.response().extensions().get::<Rejection>(),
        Some(&rejection)
    );
    let challenge = response.headers().get(WWW_AUTHENTICATE).cloned();
    if status == StatusCode::UNAUTHORIZED {
        assert_eq!(challenge.unwrap(), "Bearer");
    } else {
        assert!(challenge.is_none());
    }
    assert_eq!(body_of(response).await, "");
}

#[actix_web::test]
async fn a_valid_token_reaches_the_handler_with_its_claims() {
    let key = portcullis_keypair();
    let token = ok_token(&key);

    let response = send(
        InternalJwt::new(jwks_of(&key), TENANT),
        request(bearer(&token).as_deref()),
    )
    .await;

    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        body_of(response).await,
        r#"acme admin@example.com Ok ["member"]"#
    );
}

#[actix_web::test]
async fn a_degraded_token_reaches_the_handler_as_degraded() {
    let key = portcullis_keypair();
    let token = sign_internal(&key, &degraded_claims(identity()), TENANT).unwrap();

    let response = send(
        InternalJwt::new(jwks_of(&key), TENANT),
        request(bearer(&token).as_deref()),
    )
    .await;

    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        body_of(response).await,
        "acme admin@example.com Degraded []"
    );
}

#[actix_web::test]
async fn a_websocket_upgrade_request_is_verified_and_reaches_the_handler() {
    let key = portcullis_keypair();
    let token = ok_token(&key);

    let response = send(
        InternalJwt::new(jwks_of(&key), TENANT),
        upgrade(request(bearer(&token).as_deref())),
    )
    .await;

    assert_eq!(response.status(), StatusCode::OK);
    assert_eq!(
        body_of(response).await,
        r#"acme admin@example.com Ok ["member"]"#
    );
}

#[actix_web::test]
async fn a_websocket_upgrade_request_without_a_token_gets_401() {
    let key = portcullis_keypair();

    let response = send(
        InternalJwt::new(jwks_of(&key), TENANT),
        upgrade(request(None)),
    )
    .await;

    assert_refused(response, StatusCode::UNAUTHORIZED, Rejection::MissingToken).await;
}

#[actix_web::test]
async fn a_missing_header_gets_401() {
    let key = portcullis_keypair();

    let response = send(InternalJwt::new(jwks_of(&key), TENANT), request(None)).await;

    assert_refused(response, StatusCode::UNAUTHORIZED, Rejection::MissingToken).await;
}

#[actix_web::test]
async fn a_header_that_is_not_bearer_gets_401() {
    let key = portcullis_keypair();
    let token = ok_token(&key);

    let response = send(
        InternalJwt::new(jwks_of(&key), TENANT),
        request(Some(&format!("Basic {token}"))),
    )
    .await;

    assert_refused(response, StatusCode::UNAUTHORIZED, Rejection::MissingToken).await;
}

#[actix_web::test]
async fn an_expired_token_gets_401() {
    let key = portcullis_keypair();
    let mut claims = degraded_claims(identity());
    claims.iat -= 3600;
    claims.exp -= 3600;
    let token = sign_internal(&key, &claims, TENANT).unwrap();

    let response = send(
        InternalJwt::new(jwks_of(&key), TENANT),
        request(bearer(&token).as_deref()),
    )
    .await;

    assert_refused(
        response,
        StatusCode::UNAUTHORIZED,
        Rejection::Refused(ErrorReason::Expired),
    )
    .await;
}

#[actix_web::test]
async fn a_token_for_another_tenant_gets_401() {
    let key = portcullis_keypair();
    let token = sign_internal(&key, &degraded_claims(identity()), "globex").unwrap();

    let response = send(
        InternalJwt::new(jwks_of(&key), TENANT),
        request(bearer(&token).as_deref()),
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

#[actix_web::test]
async fn a_key_source_that_fails_gets_503() {
    let key = portcullis_keypair();
    let token = ok_token(&key);

    let response = send(
        InternalJwt::new(Unreachable, TENANT),
        request(bearer(&token).as_deref()),
    )
    .await;

    assert_refused(
        response,
        StatusCode::SERVICE_UNAVAILABLE,
        Rejection::Refused(ErrorReason::KeyResolutionFailed),
    )
    .await;
}

/// Each tenant's keys by slug; a tenant it does not hold cannot be resolved.
struct ByTenant(HashMap<String, StaticKeys>);

impl TenantKeySource for ByTenant {
    fn key(
        &self,
        tenant: &str,
        kid: &str,
    ) -> impl Future<Output = Result<Arc<DecodingKey>, Error>> + Send {
        let found = match self.0.get(tenant) {
            Some(keys) => keys
                .get(kid)
                .ok_or_else(|| Error::new(ErrorReason::UnknownKid, kid)),
            None => Err(Error::new(ErrorReason::KeyResolutionFailed, tenant)),
        };
        std::future::ready(found)
    }
}

#[actix_web::test]
async fn per_tenant_mode_verifies_each_tenants_token_under_its_own_keys() {
    let (acme, globex) = (portcullis_keypair(), portcullis_keypair());
    let jwt = InternalJwt::per_tenant(ByTenant(HashMap::from([
        ("acme".to_string(), jwks_of(&acme)),
        ("globex".to_string(), jwks_of(&globex)),
    ])));

    for (tenant, key) in [("acme", &acme), ("globex", &globex)] {
        let token = ok_token_for(key, tenant);
        let response = send(jwt.clone(), request(bearer(&token).as_deref())).await;
        assert_eq!(response.status(), StatusCode::OK);
        assert_eq!(
            body_of(response).await,
            format!(r#"{tenant} admin@example.com Ok ["member"]"#)
        );
    }
}

#[actix_web::test]
async fn per_tenant_mode_refuses_a_token_signed_by_another_tenants_key() {
    let (acme, globex) = (portcullis_keypair(), portcullis_keypair());
    let jwt = InternalJwt::per_tenant(ByTenant(HashMap::from([
        ("acme".to_string(), jwks_of(&acme)),
        ("globex".to_string(), jwks_of(&globex)),
    ])));
    // Signed with globex's key, but its header claims acme.
    let token = ok_token_for(&globex, "acme");

    let response = send(jwt, request(bearer(&token).as_deref())).await;

    assert_eq!(response.status(), StatusCode::UNAUTHORIZED);
    assert!(matches!(
        response.response().extensions().get::<Rejection>(),
        Some(Rejection::Refused(
            ErrorReason::UnknownKid | ErrorReason::SignatureInvalid
        ))
    ));
}

#[actix_web::test]
async fn per_tenant_mode_answers_503_for_a_tenant_whose_keys_cannot_be_found() {
    let key = portcullis_keypair();
    let jwt = InternalJwt::per_tenant(ByTenant(HashMap::new()));
    let token = ok_token(&key);

    let response = send(jwt, request(bearer(&token).as_deref())).await;

    assert_refused(
        response,
        StatusCode::SERVICE_UNAVAILABLE,
        Rejection::Refused(ErrorReason::KeyResolutionFailed),
    )
    .await;
}

#[actix_web::test]
async fn the_extractor_answers_401_on_a_route_the_middleware_does_not_cover() {
    let app = init_service(App::new().route("/whoami", web::get().to(whoami))).await;

    let response = app.call(request(None).to_request()).await.unwrap();

    assert_refused(response, StatusCode::UNAUTHORIZED, Rejection::MissingToken).await;
}
