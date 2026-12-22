//! The crate against the conformance vectors every authstar client passes
//! (`clients/conformance/README.md`), and the guard that keeps the vectors in step with what
//! portcullis mints.

use std::collections::BTreeSet;
use std::path::PathBuf;
use std::time::{Duration, UNIX_EPOCH};

use authstar_client::{verify_internal_jwt_at, StaticKeys};
use authstar_middleware::jwt::internal::{
    sign_internal, EnrichmentStatus, InternalClaims as PortcullisClaims, OrganizationMembership,
};
use authstar_middleware::keys::EcKeyPair;
use base64::engine::general_purpose::{STANDARD, URL_SAFE_NO_PAD};
use base64::Engine;
use ring::rand::SystemRandom;
use ring::signature::{EcdsaKeyPair, ECDSA_P256_SHA256_FIXED_SIGNING};
use serde_json::{json, Value};

fn conformance_dir() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../conformance")
}

fn read_json(name: &str) -> Value {
    let path = conformance_dir().join(name);
    let bytes = std::fs::read(&path)
        .unwrap_or_else(|e| panic!("read {}: {e}; run from clients/rust", path.display()));
    serde_json::from_slice(&bytes).unwrap_or_else(|e| panic!("{} is not JSON: {e}", path.display()))
}

fn vectors() -> Vec<Value> {
    read_json("vectors.json")["vectors"]
        .as_array()
        .expect("vectors.json has a vectors list")
        .clone()
}

fn field<'a>(vector: &'a Value, name: &str) -> &'a Value {
    let case = vector["name"].as_str().unwrap_or("?");
    vector
        .get(name)
        .unwrap_or_else(|| panic!("vector {case} has no {name}"))
}

/// Verifies `vector` at its time for its tenant, and says how the outcome differs from what it
/// expects, or `None` when it matches.
async fn mismatch(vector: &Value, keys: &StaticKeys) -> Option<String> {
    let token = field(vector, "token").as_str().expect("token is a string");
    let at = field(vector, "at").as_u64().expect("at is integer seconds");
    let tenant = field(vector, "tenant")
        .as_str()
        .expect("tenant is a string");
    let outcome =
        verify_internal_jwt_at(token, keys, tenant, UNIX_EPOCH + Duration::from_secs(at)).await;
    match (vector.get("claims"), vector.get("reason"), outcome) {
        (Some(expected), None, Ok(claims)) => {
            let got = serde_json::to_value(&claims).unwrap();
            (&got != expected).then(|| format!("claims {got} differ from {expected}"))
        }
        (Some(_), None, Err(err)) => Some(format!("expected claims, refused: {err}")),
        (None, Some(expected), Err(err)) => {
            let got = err.reason().as_str();
            (expected.as_str() != Some(got)).then(|| format!("reason {got}, expected {expected}"))
        }
        (None, Some(expected), Ok(claims)) => Some(format!(
            "expected reason {expected}, verified with claims {}",
            serde_json::to_value(&claims).unwrap()
        )),
        _ => Some("has not exactly one of claims and reason".to_string()),
    }
}

#[tokio::test]
async fn every_vector_verifies_or_is_refused_as_it_expects() {
    let jwks = serde_json::to_vec(&read_json("jwks.json")).unwrap();
    let keys = StaticKeys::from_jwks_json(&jwks).expect("the crate reads jwks.json");
    let vectors = vectors();
    assert!(!vectors.is_empty(), "vectors.json holds no vectors");

    let mut failures = Vec::new();
    for vector in &vectors {
        if let Some(why) = mismatch(vector, &keys).await {
            failures.push(format!("{}: {why}", vector["name"].as_str().unwrap_or("?")));
        }
    }
    assert!(
        failures.is_empty(),
        "{} of {} vectors failed:\n{}",
        failures.len(),
        vectors.len(),
        failures.join("\n")
    );
}

/// A keypair built the way portcullis builds one from a signet secret: a PKCS#8 PEM.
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

/// portcullis's claims with every field set. Written as a struct literal, so a field portcullis
/// adds stops this file compiling until the vectors and this guard carry it.
fn every_claim_set() -> PortcullisClaims {
    PortcullisClaims {
        sub: "admin@example.com".to_string(),
        idp: "api-key".to_string(),
        identity_hash: "abc123".to_string(),
        enrichment_status: EnrichmentStatus::Ok,
        account_id: Some("acct-1".to_string()),
        organization_memberships: vec![OrganizationMembership {
            organization_id: "org-1".to_string(),
            roles: vec!["manager".to_string()],
        }],
        roles: vec!["member".to_string()],
        permissions: vec!["tenant:manage".to_string()],
        usage: Some(json!({ "seats": { "used": 3, "limit": 5 } })),
        is_new_account: Some(true),
        api_key_id: Some("key-1".to_string()),
        iat: 1_767_225_590,
        exp: 1_767_225_650,
    }
}

/// The claims some vector expects with a value, neither `null` nor an empty list.
fn claims_the_vectors_carry() -> BTreeSet<String> {
    vectors()
        .iter()
        .filter_map(|v| v.get("claims").and_then(Value::as_object))
        .flat_map(|claims| claims.iter())
        .filter(|(_, value)| !value.is_null() && value.as_array().map_or(true, |a| !a.is_empty()))
        .map(|(name, _)| name.clone())
        .collect()
}

/// The payload claims `token` carries that `carried` lacks.
fn claims_missing_from(token: &str, carried: &BTreeSet<String>) -> Vec<String> {
    let payload = token.split('.').nth(1).expect("a compact JWT");
    let payload: Value = serde_json::from_slice(&URL_SAFE_NO_PAD.decode(payload).unwrap())
        .expect("the payload is JSON");
    payload
        .as_object()
        .expect("the payload is an object")
        .keys()
        .filter(|name| !carried.contains(*name))
        .cloned()
        .collect()
}

#[test]
fn every_claim_portcullis_mints_is_carried_by_some_vector() {
    let token = sign_internal(&portcullis_keypair(), &every_claim_set(), "acme")
        .expect("portcullis signs the claims");
    let missing = claims_missing_from(&token, &claims_the_vectors_carry());
    assert!(
        missing.is_empty(),
        "portcullis mints {missing:?}, which no vector in clients/conformance/vectors.json \
         carries: add the claim to the contract, the generator's vectors, and every client"
    );
}

#[test]
fn the_drift_guard_names_a_claim_the_vectors_lack() {
    let token = sign_internal(&portcullis_keypair(), &every_claim_set(), "acme")
        .expect("portcullis signs the claims");
    let mut carried = claims_the_vectors_carry();
    carried.remove("apiKeyId");
    assert_eq!(claims_missing_from(&token, &carried), vec!["apiKeyId"]);
}
