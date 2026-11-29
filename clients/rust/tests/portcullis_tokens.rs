//! Verifies tokens minted by portcullis's own signing code (`authstar-middleware`'s
//! `sign_internal`, `allow_claims`, `degraded_claims`, `api_key_claims`, and `EcKeyPair`), so a
//! change to what portcullis mints fails here until the crate follows it.

use authstar_client::{verify_internal_jwt, EnrichmentStatus, ErrorReason, StaticKeys};
use authstar_middleware::jwt::internal::{
    allow_claims, api_key_claims, degraded_claims, sign_internal, BaselineIdentity,
    InternalClaims as PortcullisClaims, OrganizationMembership,
};
use authstar_middleware::keys::EcKeyPair;
use base64::engine::general_purpose::{STANDARD, URL_SAFE_NO_PAD};
use base64::Engine;
use jsonwebtoken::{Algorithm, EncodingKey};
use ring::rand::SystemRandom;
use ring::signature::{EcdsaKeyPair, ECDSA_P256_SHA256_FIXED_SIGNING};
use serde_json::{json, Value};

const TENANT: &str = "acme";

/// A fresh keypair built the way portcullis builds one from a signet secret: a PKCS#8 PEM.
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

/// The JWKS portcullis serves for `keys` (ADR-0086/0087), as the crate reads it.
fn jwks_of(keys: &[&EcKeyPair]) -> StaticKeys {
    let jwks = json!({ "keys": keys.iter().map(|k| k.to_jwk()).collect::<Vec<_>>() });
    StaticKeys::from_jwks_json(&serde_json::to_vec(&jwks).unwrap()).expect("the crate reads it")
}

fn identity() -> BaselineIdentity<'static> {
    BaselineIdentity {
        email: "admin@example.com",
        idp: "dex",
        identity_hash: "abc123",
    }
}

/// Claims with every field portcullis has set, so a field the crate lacks shows in the
/// comparison.
fn full_allow_claims() -> PortcullisClaims {
    allow_claims(
        identity(),
        "acct-1".to_string(),
        vec![OrganizationMembership {
            organization_id: "org-1".to_string(),
            roles: vec!["manager".to_string(), "member".to_string()],
        }],
        vec!["member".to_string()],
        vec!["tenant:manage".to_string()],
        json!({ "seats": { "used": 3, "limit": 5 } }),
        true,
    )
}

/// Drops what portcullis leaves out of the payload when empty (`null`s and empty arrays) and the
/// header's `tenant`, so the crate's claims compare with the payload portcullis signed.
fn as_payload(claims: &authstar_client::InternalClaims) -> Value {
    let mut value = serde_json::to_value(claims).unwrap();
    let object = value.as_object_mut().unwrap();
    object.remove("tenant");
    object.retain(|_, v| !v.is_null() && v.as_array().map_or(true, |a| !a.is_empty()));
    value
}

/// Asserts the crate's claims carry exactly what portcullis signed, field for field.
fn assert_same_claims(verified: &authstar_client::InternalClaims, signed: &PortcullisClaims) {
    assert_eq!(
        as_payload(verified),
        serde_json::to_value(signed).unwrap(),
        "the crate's claims differ from what portcullis signed",
    );
    assert_eq!(verified.tenant, TENANT);
}

#[tokio::test]
async fn a_valid_token_verifies_with_every_claim_portcullis_signed() {
    let key = portcullis_keypair();
    let claims = full_allow_claims();
    let token = sign_internal(&key, &claims, TENANT).unwrap();

    let verified = verify_internal_jwt(&token, &jwks_of(&[&key]), TENANT)
        .await
        .expect("a token portcullis minted verifies");

    assert_same_claims(&verified, &claims);
    assert_eq!(verified.enrichment_status, EnrichmentStatus::Ok);
    assert_eq!(verified.roles, vec!["member"]);
    assert_eq!(verified.permissions, vec!["tenant:manage"]);
    assert_eq!(verified.email(), "admin@example.com");
}

#[tokio::test]
async fn an_api_key_token_verifies_with_its_api_key_id() {
    let key = portcullis_keypair();
    let claims = api_key_claims(
        "admin@example.com".to_string(),
        "key-1".to_string(),
        Some("acct-1".to_string()),
        vec!["reader".to_string()],
    );
    let token = sign_internal(&key, &claims, TENANT).unwrap();

    let verified = verify_internal_jwt(&token, &jwks_of(&[&key]), TENANT)
        .await
        .expect("an API-key token portcullis minted verifies");

    assert_same_claims(&verified, &claims);
    assert_eq!(verified.api_key_id.as_deref(), Some("key-1"));
}

#[tokio::test]
async fn a_degraded_token_verifies_as_a_value_with_no_fabricated_claims() {
    let key = portcullis_keypair();
    let claims = degraded_claims(identity());
    let token = sign_internal(&key, &claims, TENANT).unwrap();

    let verified = verify_internal_jwt(&token, &jwks_of(&[&key]), TENANT)
        .await
        .expect("a degraded token verifies");

    assert_same_claims(&verified, &claims);
    assert_eq!(verified.enrichment_status, EnrichmentStatus::Degraded);
    assert!(verified.is_degraded());
    assert!(verified.roles.is_empty());
    assert!(verified.permissions.is_empty());
    assert!(verified.organization_memberships.is_empty());
    assert_eq!(verified.account_id, None);
}

#[tokio::test]
async fn an_expired_token_is_refused_as_expired() {
    let key = portcullis_keypair();
    let mut claims = full_allow_claims();
    claims.iat -= 3600;
    claims.exp -= 3600;
    let token = sign_internal(&key, &claims, TENANT).unwrap();

    let err = verify_internal_jwt(&token, &jwks_of(&[&key]), TENANT)
        .await
        .expect_err("an expired token is refused");

    assert_eq!(err.reason(), ErrorReason::Expired);
}

#[tokio::test]
async fn a_token_for_another_tenant_is_refused_as_wrong_tenant() {
    let key = portcullis_keypair();
    let token = sign_internal(&key, &full_allow_claims(), "globex").unwrap();

    let err = verify_internal_jwt(&token, &jwks_of(&[&key]), TENANT)
        .await
        .expect_err("a token for another tenant is refused");

    assert_eq!(err.reason(), ErrorReason::WrongTenant);
}

#[tokio::test]
async fn a_token_signed_by_a_key_the_set_lacks_is_refused_as_unknown_kid() {
    let published = portcullis_keypair();
    let other = portcullis_keypair();
    assert_ne!(published.kid, other.kid);
    let token = sign_internal(&other, &full_allow_claims(), TENANT).unwrap();

    let err = verify_internal_jwt(&token, &jwks_of(&[&published]), TENANT)
        .await
        .expect_err("a token under an unpublished key is refused");

    assert_eq!(err.reason(), ErrorReason::UnknownKid);
}

#[tokio::test]
async fn a_token_signed_hs256_is_refused_as_wrong_algorithm() {
    let key = portcullis_keypair();
    // The header and claims sign_internal writes, signed HS256 with the public key's PEM as the
    // secret: the classic algorithm-confusion forgery.
    let header = json!({ "typ": "JWT", "alg": "HS256", "kid": key.kid, "tenant": TENANT });
    let message = format!(
        "{}.{}",
        URL_SAFE_NO_PAD.encode(serde_json::to_vec(&header).unwrap()),
        URL_SAFE_NO_PAD.encode(serde_json::to_vec(&full_allow_claims()).unwrap()),
    );
    let secret = EncodingKey::from_secret(key.public_key_pem.as_bytes());
    let signature = jsonwebtoken::crypto::sign(message.as_bytes(), &secret, Algorithm::HS256)
        .expect("sign HS256");
    let token = format!("{message}.{signature}");

    let err = verify_internal_jwt(&token, &jwks_of(&[&key]), TENANT)
        .await
        .expect_err("an HS256 token is refused");

    assert_eq!(err.reason(), ErrorReason::WrongAlgorithm);
}

#[tokio::test]
async fn a_token_verifies_against_the_jwks_entry_s_pem_alone() {
    // ADR-0087's publicKeyPem, without x/y, as a client whose crypto takes PEM would read it.
    let key = portcullis_keypair();
    let mut jwk = serde_json::to_value(key.to_jwk()).unwrap();
    let entry = jwk.as_object_mut().unwrap();
    entry.remove("x");
    entry.remove("y");
    let keys = StaticKeys::from_jwks_json(&serde_json::to_vec(&json!({ "keys": [jwk] })).unwrap())
        .expect("the crate reads a PEM-only entry");
    let token = sign_internal(&key, &full_allow_claims(), TENANT).unwrap();

    verify_internal_jwt(&token, &keys, TENANT)
        .await
        .expect("a token verifies against the entry's PEM");
}
