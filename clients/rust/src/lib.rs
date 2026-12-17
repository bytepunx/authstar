//! Verifies the internal JWT authstar's portcullis mints for its upstreams: the 60-second,
//! ES256 `Authorization: Bearer` token whose protected header carries the tenant (ADR-0089).
//!
//! The Rust counterpart of `@bytepunx/authstar-core`: verify the token against the tenant's
//! keys with [`verify_internal_jwt`], or at a time the caller gives with
//! [`verify_internal_jwt_at`], and read the typed [`InternalClaims`] it returns. A
//! `degraded` token verifies like any other; what a degraded identity may do is the caller's
//! choice.
//!
//! Keys come from a [`KeySource`]: [`JwksKeys`] fetches the tenant's JWKS over HTTPS and
//! caches it (the default `jwks` feature), and [`StaticKeys`] holds keys the caller supplies.
//!
//! A service that serves every tenant verifies with [`verify_internal_jwt_per_tenant`] and a
//! [`TenantKeySource`] instead, naming no expected tenant: [`PerTenantJwksKeys`] (the `jwks`
//! feature) reads the token's own `tenant`, resolves the tenant's domain through a resolver
//! the caller gives, and fetches `https://authstar.<domain>/.well-known/jwks.json`
//! (ADR-0091), one cached [`JwksKeys`] per tenant.
//!
//! With the `axum` feature, the `axum` module verifies the `Authorization: Bearer` token on
//! every request in a tower layer and hands its claims to an axum handler. With the `actix`
//! feature, the `actix` module does the same in an actix-web 4 middleware, for one tenant or
//! for the token's own.

#[cfg(feature = "actix")]
pub mod actix;
#[cfg(feature = "axum")]
pub mod axum;
mod claims;
mod error;
#[cfg(feature = "jwks")]
mod jwks;
mod keys;
mod tenant;
mod verify;

pub use claims::{EnrichmentStatus, InternalClaims, OrganizationMembership};
pub use error::{Error, ErrorReason};
#[cfg(feature = "jwks")]
pub use jwks::{JwksKeys, DEFAULT_COOLDOWN, DEFAULT_MAX_AGE, DEFAULT_TIMEOUT};
pub use keys::{KeySource, StaticKeys};
pub use tenant::TenantKeySource;
#[cfg(feature = "jwks")]
pub use tenant::{BoxError, PerTenantJwksKeys};
pub use verify::{
    decode_header, verify_internal_jwt, verify_internal_jwt_at, verify_internal_jwt_per_tenant,
    verify_internal_jwt_per_tenant_at, UnverifiedHeader, CLOCK_LEEWAY_SECS,
};

/// Keys and tokens made in the test, signed the way portcullis's `sign_internal` signs.
#[cfg(test)]
pub(crate) mod test_support {
    use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
    use jsonwebtoken::{Algorithm, EncodingKey};
    use ring::rand::SystemRandom;
    use ring::signature::{EcdsaKeyPair, KeyPair, ECDSA_P256_SHA256_FIXED_SIGNING};
    use std::future::Future;
    use std::pin::pin;
    use std::task::{Context, Poll, RawWaker, RawWakerVTable, Waker};

    /// One P-256 keypair: the signing half and its public point as JWK `x`/`y`.
    pub struct TestKey {
        pub kid: String,
        pub encoding: EncodingKey,
        pub x: String,
        pub y: String,
    }

    pub fn generate_key(kid: &str) -> TestKey {
        let rng = SystemRandom::new();
        let pkcs8 = EcdsaKeyPair::generate_pkcs8(&ECDSA_P256_SHA256_FIXED_SIGNING, &rng).unwrap();
        let pair = EcdsaKeyPair::from_pkcs8(&ECDSA_P256_SHA256_FIXED_SIGNING, pkcs8.as_ref(), &rng)
            .unwrap();
        let point = pair.public_key().as_ref();
        TestKey {
            kid: kid.to_string(),
            encoding: EncodingKey::from_ec_der(pkcs8.as_ref()),
            x: URL_SAFE_NO_PAD.encode(&point[1..33]),
            y: URL_SAFE_NO_PAD.encode(&point[33..65]),
        }
    }

    impl TestKey {
        pub fn jwk(&self) -> serde_json::Value {
            serde_json::json!({
                "kty": "EC", "crv": "P-256", "kid": self.kid, "use": "sig", "alg": "ES256",
                "x": self.x, "y": self.y,
            })
        }
    }

    pub fn now() -> u64 {
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs()
    }

    /// A payload as portcullis's `allow_claims` writes it, valid for 60 seconds.
    pub fn ok_payload() -> serde_json::Value {
        let now = now();
        serde_json::json!({
            "sub": "admin@example.com",
            "idp": "dex",
            "identityHash": "abc123",
            "enrichmentStatus": "ok",
            "accountId": "acct-1",
            "organizationMemberships": [{"organizationId": "org-1", "roles": ["manager"]}],
            "roles": ["member"],
            "permissions": ["tenant:manage"],
            "iat": now,
            "exp": now + 60,
        })
    }

    /// A payload as portcullis's `degraded_claims` writes it: identity only.
    pub fn degraded_payload() -> serde_json::Value {
        let now = now();
        serde_json::json!({
            "sub": "admin@example.com",
            "idp": "dex",
            "identityHash": "abc123",
            "enrichmentStatus": "degraded",
            "iat": now,
            "exp": now + 60,
        })
    }

    /// Signs `payload` under `header` with ES256, as `sign_internal` does.
    pub fn sign(key: &TestKey, header: &serde_json::Value, payload: &serde_json::Value) -> String {
        let message = format!(
            "{}.{}",
            URL_SAFE_NO_PAD.encode(serde_json::to_vec(header).unwrap()),
            URL_SAFE_NO_PAD.encode(serde_json::to_vec(payload).unwrap()),
        );
        let signature =
            jsonwebtoken::crypto::sign(message.as_bytes(), &key.encoding, Algorithm::ES256)
                .unwrap();
        format!("{message}.{signature}")
    }

    /// The header `sign_internal` writes for `tenant`.
    pub fn header(key: &TestKey, tenant: &str) -> serde_json::Value {
        serde_json::json!({"typ": "JWT", "alg": "ES256", "kid": key.kid, "tenant": tenant})
    }

    /// Runs a future that never waits, such as a [`crate::StaticKeys`] lookup, to completion.
    pub fn block_on<F: Future>(future: F) -> F::Output {
        fn noop_raw() -> RawWaker {
            fn clone(_: *const ()) -> RawWaker {
                noop_raw()
            }
            fn noop(_: *const ()) {}
            static VTABLE: RawWakerVTable = RawWakerVTable::new(clone, noop, noop, noop);
            RawWaker::new(std::ptr::null(), &VTABLE)
        }
        // SAFETY: every function of the vtable ignores the data pointer.
        let waker = unsafe { Waker::from_raw(noop_raw()) };
        let mut context = Context::from_waker(&waker);
        let mut future = pin!(future);
        match future.as_mut().poll(&mut context) {
            Poll::Ready(output) => output,
            Poll::Pending => panic!("block_on: the future waited"),
        }
    }
}
