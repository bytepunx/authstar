use std::collections::HashMap;
use std::future::Future;
use std::sync::Arc;

use jsonwebtoken::DecodingKey;
use serde::Deserialize;

use crate::error::{Error, ErrorReason};

/// Where verification finds the tenant's public key for a token's `kid`.
///
/// The lookup is a future so that a source may fetch on a miss, as a JWKS source does on an
/// unknown `kid`; [`StaticKeys`] answers at once. It answers `UnknownKid` when no key has the
/// `kid`, and `KeyResolutionFailed` when the key set itself could not be read.
pub trait KeySource {
    /// The ES256 public key whose `kid` is `kid`.
    fn key(&self, kid: &str) -> impl Future<Output = Result<Arc<DecodingKey>, Error>> + Send;
}

impl<K: KeySource + Sync + ?Sized> KeySource for Arc<K> {
    fn key(&self, kid: &str) -> impl Future<Output = Result<Arc<DecodingKey>, Error>> + Send {
        (**self).key(kid)
    }
}

impl<K: KeySource + Sync + ?Sized> KeySource for &K {
    fn key(&self, kid: &str) -> impl Future<Output = Result<Arc<DecodingKey>, Error>> + Send {
        (**self).key(kid)
    }
}

/// A key set the caller holds: ES256 public keys by `kid`, built from a JWKS document such as
/// `https://<tenant-host>/.well-known/jwks.json` serves (ADR-0086, ADR-0087), or key by key.
/// For tests, or a deployment that pins its keys rather than fetching them.
#[derive(Clone, Default)]
pub struct StaticKeys {
    keys: HashMap<String, Arc<DecodingKey>>,
}

/// One entry of a JWKS document, as portcullis's `jwks_handler` serves it.
#[derive(Deserialize)]
struct Jwk {
    kty: Option<String>,
    crv: Option<String>,
    kid: Option<String>,
    alg: Option<String>,
    x: Option<String>,
    y: Option<String>,
    #[serde(rename = "publicKeyPem")]
    public_key_pem: Option<String>,
}

#[derive(Deserialize)]
struct Jwks {
    keys: Vec<Jwk>,
}

impl StaticKeys {
    /// An empty key set: every token is refused with `UnknownKid`.
    pub fn new() -> Self {
        Self::default()
    }

    /// The ES256 keys of a JWKS document (`{"keys": [...]}`).
    ///
    /// An entry that is not a P-256 key with a `kid`, or names an `alg` other than `ES256`, is
    /// left out, as a JWKS consumer leaves out keys it cannot use. An ES256 entry whose `x`/`y`,
    /// or failing those `publicKeyPem`, is not a valid key refuses the whole document with
    /// `KeyResolutionFailed`, so a broken key set is seen rather than silently thinned.
    pub fn from_jwks_json(json: &[u8]) -> Result<Self, Error> {
        let jwks: Jwks = serde_json::from_slice(json).map_err(|e| {
            Error::with_source(
                ErrorReason::KeyResolutionFailed,
                "the JWKS document is not a JSON object with a keys array",
                e,
            )
        })?;
        let mut keys = Self::new();
        for jwk in jwks.keys {
            if let Some((kid, key)) = es256_key(jwk)? {
                keys.insert(kid, key);
            }
        }
        Ok(keys)
    }

    /// Adds `key` under `kid`, replacing any key that had it.
    pub fn insert(&mut self, kid: impl Into<String>, key: DecodingKey) {
        self.keys.insert(kid.into(), Arc::new(key));
    }

    /// The key whose `kid` is `kid`, if the set holds one.
    pub fn get(&self, kid: &str) -> Option<Arc<DecodingKey>> {
        self.keys.get(kid).cloned()
    }

    /// The `kid` of every key held.
    pub fn kids(&self) -> impl Iterator<Item = &str> {
        self.keys.keys().map(String::as_str)
    }

    /// How many keys are held.
    pub fn len(&self) -> usize {
        self.keys.len()
    }

    /// Whether no key is held.
    pub fn is_empty(&self) -> bool {
        self.keys.is_empty()
    }
}

impl std::fmt::Debug for StaticKeys {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let mut kids: Vec<&str> = self.kids().collect();
        kids.sort_unstable();
        f.debug_struct("StaticKeys").field("kids", &kids).finish()
    }
}

impl KeySource for StaticKeys {
    fn key(&self, kid: &str) -> impl Future<Output = Result<Arc<DecodingKey>, Error>> + Send {
        let found = self.get(kid).ok_or_else(|| {
            Error::new(
                ErrorReason::UnknownKid,
                format!("no key in the tenant's key set has kid {kid:?}"),
            )
        });
        std::future::ready(found)
    }
}

/// The `kid` and key of an ES256 entry, or `None` for an entry this crate cannot use.
fn es256_key(jwk: Jwk) -> Result<Option<(String, DecodingKey)>, Error> {
    let usable = jwk.kty.as_deref() == Some("EC")
        && jwk.crv.as_deref() == Some("P-256")
        && jwk.alg.as_deref().map_or(true, |alg| alg == "ES256");
    let kid = match jwk.kid {
        Some(kid) if usable && !kid.is_empty() => kid,
        _ => return Ok(None),
    };
    let key = match (&jwk.x, &jwk.y, &jwk.public_key_pem) {
        (Some(x), Some(y), _) => DecodingKey::from_ec_components(x, y),
        (_, _, Some(pem)) => DecodingKey::from_ec_pem(pem.as_bytes()),
        _ => {
            return Err(Error::new(
                ErrorReason::KeyResolutionFailed,
                format!("JWKS key {kid:?} has neither x/y nor publicKeyPem"),
            ))
        }
    }
    .map_err(|e| {
        Error::with_source(
            ErrorReason::KeyResolutionFailed,
            format!("JWKS key {kid:?} is not a valid P-256 public key"),
            e,
        )
    })?;
    Ok(Some((kid, key)))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_support::{block_on, generate_key};

    fn jwks(keys: Vec<serde_json::Value>) -> Vec<u8> {
        serde_json::to_vec(&serde_json::json!({ "keys": keys })).unwrap()
    }

    #[test]
    fn builds_es256_keys_by_kid_from_a_jwks_document() {
        let (a, b) = (generate_key("k1"), generate_key("k2"));
        let keys = StaticKeys::from_jwks_json(&jwks(vec![a.jwk(), b.jwk()])).unwrap();
        assert_eq!(keys.len(), 2);
        assert!(keys.get("k1").is_some());
        assert!(keys.get("k2").is_some());
    }

    #[test]
    fn leaves_out_keys_it_cannot_use() {
        let key = generate_key("k1");
        let mut rsa = key.jwk();
        rsa["kty"] = "RSA".into();
        rsa["kid"] = "rsa".into();
        let mut no_kid = key.jwk();
        no_kid.as_object_mut().unwrap().remove("kid");
        let keys = StaticKeys::from_jwks_json(&jwks(vec![rsa, no_kid, key.jwk()])).unwrap();
        assert_eq!(keys.kids().collect::<Vec<_>>(), vec!["k1"]);
    }

    #[test]
    fn refuses_a_document_that_is_not_a_jwks() {
        let err = StaticKeys::from_jwks_json(b"[]").unwrap_err();
        assert_eq!(err.reason(), ErrorReason::KeyResolutionFailed);
    }

    #[test]
    fn refuses_an_es256_key_without_key_material() {
        let mut jwk = generate_key("k1").jwk();
        let object = jwk.as_object_mut().unwrap();
        object.remove("x");
        object.remove("y");
        let err = StaticKeys::from_jwks_json(&jwks(vec![jwk])).unwrap_err();
        assert_eq!(err.reason(), ErrorReason::KeyResolutionFailed);
    }

    #[test]
    fn an_unknown_kid_is_unknown_kid() {
        let keys = StaticKeys::new();
        let err = block_on(keys.key("k9")).err().expect("an error");
        assert_eq!(err.reason(), ErrorReason::UnknownKid);
    }

    #[test]
    fn a_known_kid_resolves_through_the_key_source() {
        let keys = StaticKeys::from_jwks_json(&jwks(vec![generate_key("k1").jwk()])).unwrap();
        assert!(block_on(keys.key("k1")).is_ok());
        let shared = Arc::new(keys);
        assert!(block_on(shared.key("k1")).is_ok());
    }
}
