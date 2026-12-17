use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use jsonwebtoken::errors::ErrorKind;
use jsonwebtoken::{Algorithm, DecodingKey, Validation};
use serde::Deserialize;
use std::time::{SystemTime, UNIX_EPOCH};

use crate::claims::{InternalClaims, Payload};
use crate::error::{Error, ErrorReason};
use crate::keys::KeySource;
use crate::tenant::TenantKeySource;

/// The clock skew `exp` is allowed, in seconds, as the TypeScript core allows. Kept small: the
/// token lives 60 seconds.
pub const CLOCK_LEEWAY_SECS: u64 = 5;

/// The internal JWT's protected header, read before the signature is checked: `alg`, `kid`, and
/// the `tenant` portcullis sets beside them (ADR-0089), which `jsonwebtoken::Header` does not
/// hold.
///
/// Unverified: use it only to choose which tenant's keys to try, as `kid` chooses the key.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct UnverifiedHeader {
    /// The signing algorithm the token names.
    pub alg: String,
    /// The signing key's fingerprint.
    #[serde(default)]
    pub kid: Option<String>,
    /// The tenant slug portcullis resolved from `Host` when it minted the token.
    #[serde(default)]
    pub tenant: Option<String>,
}

/// Reads a token's protected header without verifying anything.
pub fn decode_header(token: &str) -> Result<UnverifiedHeader, Error> {
    let mut segments = token.split('.');
    let (header, _, _) = match (segments.next(), segments.next(), segments.next()) {
        (Some(h), Some(p), Some(s)) if segments.next().is_none() => (h, p, s),
        _ => {
            return Err(Error::new(
                ErrorReason::Malformed,
                "the token is not three dot-separated segments",
            ))
        }
    };
    let bytes = URL_SAFE_NO_PAD.decode(header).map_err(|e| {
        Error::with_source(
            ErrorReason::Malformed,
            "the token's header is not base64url",
            e,
        )
    })?;
    serde_json::from_slice(&bytes).map_err(|e| {
        Error::with_source(
            ErrorReason::Malformed,
            "the token's header is not a JSON object with an alg",
            e,
        )
    })
}

/// Verifies an internal JWT for `expected_tenant` against `keys`, and returns its claims.
///
/// The token must be ES256, name a `kid` that `keys` holds, verify under that key, not be past
/// its `exp` beyond [`CLOCK_LEEWAY_SECS`], and carry `expected_tenant` as its header's
/// `tenant`. The tenant is checked before any key is looked up, so a token for another tenant
/// never makes a fetching source fetch; the signature covers the header, so the `tenant` of a
/// token that verifies is a verified one. A `degraded` token verifies and returns its claims.
/// `exp` is checked against the system clock; [`verify_internal_jwt_at`] takes the time.
pub async fn verify_internal_jwt<K: KeySource + ?Sized>(
    token: &str,
    keys: &K,
    expected_tenant: &str,
) -> Result<InternalClaims, Error> {
    verify_internal_jwt_at(token, keys, expected_tenant, SystemTime::now()).await
}

/// Verifies an internal JWT as [`verify_internal_jwt`] does, checking `exp` against `now`
/// rather than the system clock, as the conformance vectors in `clients/conformance` need.
pub async fn verify_internal_jwt_at<K: KeySource + ?Sized>(
    token: &str,
    keys: &K,
    expected_tenant: &str,
    now: SystemTime,
) -> Result<InternalClaims, Error> {
    let (tenant, kid) = check_header(token, Some(expected_tenant))?;
    let key = keys.key(&kid).await?;
    verify_under(token, &key, tenant, now)
}

/// Verifies an internal JWT for whichever tenant its header names, against that tenant's keys
/// from `keys`, and returns its claims: the mode of a service that serves every tenant, such as
/// one using [`PerTenantJwksKeys`](crate::PerTenantJwksKeys).
///
/// It checks what [`verify_internal_jwt`] checks but the tenant: the key is looked up in the
/// key set of the header's own `tenant`, and the signature covers the header, so a token that
/// verifies was signed with its own tenant's key and its `tenant` is a verified one (ADR-0089,
/// ADR-0091). A token whose header has no `tenant` is `MissingClaim`. `exp` is checked against
/// the system clock; [`verify_internal_jwt_per_tenant_at`] takes the time.
pub async fn verify_internal_jwt_per_tenant<K: TenantKeySource + ?Sized>(
    token: &str,
    keys: &K,
) -> Result<InternalClaims, Error> {
    verify_internal_jwt_per_tenant_at(token, keys, SystemTime::now()).await
}

/// Verifies an internal JWT as [`verify_internal_jwt_per_tenant`] does, checking `exp`
/// against `now` rather than the system clock.
pub async fn verify_internal_jwt_per_tenant_at<K: TenantKeySource + ?Sized>(
    token: &str,
    keys: &K,
    now: SystemTime,
) -> Result<InternalClaims, Error> {
    let (tenant, kid) = check_header(token, None)?;
    let key = keys.key(&tenant, &kid).await?;
    verify_under(token, &key, tenant, now)
}

/// The header's `tenant` and `kid`, once its `alg` is ES256 and its `tenant`, when
/// `expected_tenant` is given, is that one. Nothing is looked up, so a token refused here never
/// makes a fetching source fetch.
fn check_header(token: &str, expected_tenant: Option<&str>) -> Result<(String, String), Error> {
    let header = decode_header(token)?;
    if header.alg != "ES256" {
        return Err(Error::new(
            ErrorReason::WrongAlgorithm,
            format!(
                "the token is signed with {:?}; only ES256 is accepted",
                header.alg
            ),
        ));
    }
    let tenant = match header.tenant {
        Some(tenant) if !tenant.is_empty() => tenant,
        _ => {
            return Err(Error::new(
                ErrorReason::MissingClaim,
                "the token's header has no tenant",
            ))
        }
    };
    if let Some(expected) = expected_tenant {
        if tenant != expected {
            return Err(Error::new(
                ErrorReason::WrongTenant,
                format!("the token is for tenant {tenant:?}, not {expected:?}"),
            ));
        }
    }
    let kid = match header.kid {
        Some(kid) if !kid.is_empty() => kid,
        _ => {
            return Err(Error::new(
                ErrorReason::Malformed,
                "the token's header has no kid",
            ))
        }
    };
    Ok((tenant, kid))
}

/// The claims of `token` once its signature verifies under `key` and it is not past its `exp`
/// at `now` beyond the leeway.
fn verify_under(
    token: &str,
    key: &DecodingKey,
    tenant: String,
    now: SystemTime,
) -> Result<InternalClaims, Error> {
    // jsonwebtoken reads `exp` against its own clock, so it only requires the claim here and
    // the expiry is checked below against `now`, with the same leeway and the same bound.
    let mut validation = Validation::new(Algorithm::ES256);
    validation.validate_exp = false;
    validation.set_required_spec_claims(&["exp"]);
    let payload = jsonwebtoken::decode::<Payload>(token, key, &validation)
        .map_err(map_jsonwebtoken_error)?
        .claims;
    let claims = payload.into_claims(tenant);
    let now_secs = now
        .duration_since(UNIX_EPOCH)
        .map_or(0, |elapsed| elapsed.as_secs());
    if claims.exp.saturating_add(CLOCK_LEEWAY_SECS) < now_secs {
        return Err(Error::new(
            ErrorReason::Expired,
            format!(
                "the token expired at {}, more than {CLOCK_LEEWAY_SECS} seconds before {now_secs}",
                claims.exp
            ),
        ));
    }
    Ok(claims)
}

fn map_jsonwebtoken_error(err: jsonwebtoken::errors::Error) -> Error {
    let (reason, message) = match err.kind() {
        ErrorKind::ExpiredSignature => (ErrorReason::Expired, "the token has expired"),
        ErrorKind::InvalidSignature => (
            ErrorReason::SignatureInvalid,
            "the signature does not verify under the key its kid names",
        ),
        ErrorKind::InvalidAlgorithm => (
            ErrorReason::WrongAlgorithm,
            "the token is not signed with ES256",
        ),
        ErrorKind::MissingRequiredClaim(_) => {
            (ErrorReason::MissingClaim, "the token has no exp claim")
        }
        ErrorKind::Json(e) if e.classify() == serde_json::error::Category::Data => (
            ErrorReason::MissingClaim,
            "a required claim is missing or of the wrong type",
        ),
        _ => (ErrorReason::Malformed, "the token could not be decoded"),
    };
    Error::with_source(reason, message, err)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::claims::EnrichmentStatus;
    use crate::keys::StaticKeys;
    use crate::test_support::{
        block_on, degraded_payload, generate_key, header, now, ok_payload, sign, TestKey,
    };

    fn keys_of(key: &TestKey) -> StaticKeys {
        let jwks = serde_json::json!({ "keys": [key.jwk()] });
        StaticKeys::from_jwks_json(&serde_json::to_vec(&jwks).unwrap()).unwrap()
    }

    fn verify(token: &str, keys: &StaticKeys, tenant: &str) -> Result<InternalClaims, Error> {
        block_on(verify_internal_jwt(token, keys, tenant))
    }

    fn reason(result: Result<InternalClaims, Error>) -> ErrorReason {
        result.expect_err("the token verified").reason()
    }

    #[test]
    fn a_valid_token_verifies_with_its_tenant_from_the_header() {
        let key = generate_key("k1");
        let token = sign(&key, &header(&key, "acme"), &ok_payload());
        let claims = verify(&token, &keys_of(&key), "acme").unwrap();
        assert_eq!(claims.tenant, "acme");
        assert_eq!(claims.email(), "admin@example.com");
        assert_eq!(claims.enrichment_status, EnrichmentStatus::Ok);
        assert_eq!(claims.roles, vec!["member"]);
        assert_eq!(claims.permissions, vec!["tenant:manage"]);
    }

    #[test]
    fn a_degraded_token_verifies_and_returns_its_claims() {
        let key = generate_key("k1");
        let token = sign(&key, &header(&key, "acme"), &degraded_payload());
        let claims = verify(&token, &keys_of(&key), "acme").unwrap();
        assert_eq!(claims.enrichment_status, EnrichmentStatus::Degraded);
        assert!(claims.roles.is_empty() && claims.permissions.is_empty());
    }

    #[test]
    fn an_expired_token_is_expired() {
        let key = generate_key("k1");
        let mut payload = ok_payload();
        payload["exp"] = (now() - 60).into();
        let token = sign(&key, &header(&key, "acme"), &payload);
        assert_eq!(
            reason(verify(&token, &keys_of(&key), "acme")),
            ErrorReason::Expired
        );
    }

    #[test]
    fn a_token_just_past_exp_is_inside_the_leeway() {
        let key = generate_key("k1");
        let mut payload = ok_payload();
        payload["exp"] = (now() - 2).into();
        let token = sign(&key, &header(&key, "acme"), &payload);
        assert!(verify(&token, &keys_of(&key), "acme").is_ok());
    }

    #[test]
    fn verify_at_checks_exp_against_the_time_given_not_the_clock() {
        use std::time::{Duration, UNIX_EPOCH};
        let key = generate_key("k1");
        let payload = ok_payload();
        let exp = payload["exp"].as_u64().unwrap();
        let token = sign(&key, &header(&key, "acme"), &payload);
        let at = |secs: u64| UNIX_EPOCH + Duration::from_secs(secs);
        let keys = keys_of(&key);
        assert!(block_on(verify_internal_jwt_at(&token, &keys, "acme", at(exp + 5))).is_ok());
        assert_eq!(
            reason(block_on(verify_internal_jwt_at(
                &token,
                &keys,
                "acme",
                at(exp + 6)
            ))),
            ErrorReason::Expired
        );
        let mut past = ok_payload();
        past["exp"] = 1_000.into();
        let old = sign(&key, &header(&key, "acme"), &past);
        assert!(block_on(verify_internal_jwt_at(&old, &keys, "acme", at(990))).is_ok());
    }

    #[test]
    fn a_token_for_another_tenant_is_wrong_tenant() {
        let key = generate_key("k1");
        let token = sign(&key, &header(&key, "globex"), &ok_payload());
        assert_eq!(
            reason(verify(&token, &keys_of(&key), "acme")),
            ErrorReason::WrongTenant
        );
    }

    #[test]
    fn a_token_without_a_tenant_is_missing_claim() {
        let key = generate_key("k1");
        let mut h = header(&key, "acme");
        h.as_object_mut().unwrap().remove("tenant");
        let token = sign(&key, &h, &ok_payload());
        assert_eq!(
            reason(verify(&token, &keys_of(&key), "acme")),
            ErrorReason::MissingClaim
        );
    }

    #[test]
    fn an_unknown_kid_is_unknown_kid() {
        let (known, other) = (generate_key("k1"), generate_key("k2"));
        let token = sign(&other, &header(&other, "acme"), &ok_payload());
        assert_eq!(
            reason(verify(&token, &keys_of(&known), "acme")),
            ErrorReason::UnknownKid
        );
    }

    #[test]
    fn a_token_signed_by_another_key_under_a_known_kid_is_signature_invalid() {
        let (known, forger) = (generate_key("k1"), generate_key("k1"));
        let token = sign(&forger, &header(&forger, "acme"), &ok_payload());
        assert_eq!(
            reason(verify(&token, &keys_of(&known), "acme")),
            ErrorReason::SignatureInvalid
        );
    }

    #[test]
    fn a_non_es256_token_is_wrong_algorithm() {
        let key = generate_key("k1");
        let hs256 = jsonwebtoken::encode(
            &jsonwebtoken::Header {
                alg: Algorithm::HS256,
                kid: Some("k1".to_string()),
                ..Default::default()
            },
            &ok_payload(),
            &jsonwebtoken::EncodingKey::from_secret(b"shared"),
        )
        .unwrap();
        assert_eq!(
            reason(verify(&hs256, &keys_of(&key), "acme")),
            ErrorReason::WrongAlgorithm
        );
        let none = format!(
            "{}.{}.",
            URL_SAFE_NO_PAD.encode(
                serde_json::to_vec(
                    &serde_json::json!({"alg": "none", "kid": "k1", "tenant": "acme"})
                )
                .unwrap()
            ),
            URL_SAFE_NO_PAD.encode(serde_json::to_vec(&ok_payload()).unwrap()),
        );
        assert_eq!(
            reason(verify(&none, &keys_of(&key), "acme")),
            ErrorReason::WrongAlgorithm
        );
    }

    #[test]
    fn a_malformed_token_is_malformed() {
        let keys = keys_of(&generate_key("k1"));
        for token in ["", "abc", "a.b", "a.b.c.d", "!!.e30.sig"] {
            assert_eq!(
                reason(verify(token, &keys, "acme")),
                ErrorReason::Malformed,
                "{token}"
            );
        }
    }

    #[test]
    fn a_token_without_a_kid_is_malformed() {
        let key = generate_key("k1");
        let mut h = header(&key, "acme");
        h.as_object_mut().unwrap().remove("kid");
        let token = sign(&key, &h, &ok_payload());
        assert_eq!(
            reason(verify(&token, &keys_of(&key), "acme")),
            ErrorReason::Malformed
        );
    }

    #[test]
    fn a_token_missing_a_required_claim_is_missing_claim() {
        let key = generate_key("k1");
        for claim in ["sub", "identityHash", "enrichmentStatus", "exp"] {
            let mut payload = ok_payload();
            payload.as_object_mut().unwrap().remove(claim);
            let token = sign(&key, &header(&key, "acme"), &payload);
            assert_eq!(
                reason(verify(&token, &keys_of(&key), "acme")),
                ErrorReason::MissingClaim,
                "{claim}"
            );
        }
    }

    /// Each tenant's keys by tenant slug, for the per-tenant mode.
    struct ByTenant(std::collections::HashMap<String, StaticKeys>);

    impl TenantKeySource for ByTenant {
        fn key(
            &self,
            tenant: &str,
            kid: &str,
        ) -> impl std::future::Future<Output = Result<std::sync::Arc<DecodingKey>, Error>> + Send
        {
            let found = match self.0.get(tenant) {
                Some(keys) => keys
                    .get(kid)
                    .ok_or_else(|| Error::new(ErrorReason::UnknownKid, kid)),
                None => Err(Error::new(ErrorReason::KeyResolutionFailed, tenant)),
            };
            std::future::ready(found)
        }
    }

    fn by_tenant(entries: &[(&str, &TestKey)]) -> ByTenant {
        ByTenant(
            entries
                .iter()
                .map(|(tenant, key)| (tenant.to_string(), keys_of(key)))
                .collect(),
        )
    }

    #[test]
    fn per_tenant_verifies_each_tenants_token_under_its_own_keys() {
        let (acme, globex) = (generate_key("k1"), generate_key("k2"));
        let keys = by_tenant(&[("acme", &acme), ("globex", &globex)]);
        for (tenant, key) in [("acme", &acme), ("globex", &globex)] {
            let token = sign(key, &header(key, tenant), &ok_payload());
            let claims = block_on(verify_internal_jwt_per_tenant(&token, &keys)).unwrap();
            assert_eq!(claims.tenant, tenant);
        }
    }

    #[test]
    fn per_tenant_refuses_a_token_signed_by_another_tenants_key() {
        let (acme, globex) = (generate_key("k1"), generate_key("k1"));
        let keys = by_tenant(&[("acme", &acme), ("globex", &globex)]);
        // Signed with globex's key, but its header claims acme.
        let token = sign(&globex, &header(&globex, "acme"), &ok_payload());
        assert_eq!(
            reason(block_on(verify_internal_jwt_per_tenant(&token, &keys))),
            ErrorReason::SignatureInvalid
        );
    }

    #[test]
    fn per_tenant_refuses_a_token_without_a_tenant_and_an_expired_one() {
        let key = generate_key("k1");
        let keys = by_tenant(&[("acme", &key)]);
        let mut h = header(&key, "acme");
        h.as_object_mut().unwrap().remove("tenant");
        let token = sign(&key, &h, &ok_payload());
        assert_eq!(
            reason(block_on(verify_internal_jwt_per_tenant(&token, &keys))),
            ErrorReason::MissingClaim
        );
        let mut payload = ok_payload();
        payload["exp"] = (now() - 60).into();
        let token = sign(&key, &header(&key, "acme"), &payload);
        assert_eq!(
            reason(block_on(verify_internal_jwt_per_tenant(&token, &keys))),
            ErrorReason::Expired
        );
    }

    #[test]
    fn decode_header_reads_tenant_and_kid() {
        let key = generate_key("k1");
        let token = sign(&key, &header(&key, "acme"), &ok_payload());
        let h = decode_header(&token).unwrap();
        assert_eq!(h.alg, "ES256");
        assert_eq!(h.kid.as_deref(), Some("k1"));
        assert_eq!(h.tenant.as_deref(), Some("acme"));
    }
}
