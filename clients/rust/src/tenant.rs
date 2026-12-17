use std::future::Future;
use std::sync::Arc;

use jsonwebtoken::DecodingKey;

use crate::error::Error;

/// Where verification finds a key when the tenant is the token's own rather than one fixed
/// tenant: the key whose `kid` is `kid` in the key set of `tenant`, the slug the token's
/// protected header names (ADR-0089).
///
/// The tenant is read before the signature is checked, so a source must treat it as untrusted
/// input: [`PerTenantJwksKeys`] refuses one that is not a slug before it builds any URL. It
/// answers `UnknownKid` when the tenant's key set has no key with the `kid`, and
/// `KeyResolutionFailed` when the tenant's key set could not be found or read.
pub trait TenantKeySource {
    /// The ES256 public key whose `kid` is `kid` in the key set of `tenant`.
    fn key(
        &self,
        tenant: &str,
        kid: &str,
    ) -> impl Future<Output = Result<Arc<DecodingKey>, Error>> + Send;
}

impl<K: TenantKeySource + Sync + ?Sized> TenantKeySource for Arc<K> {
    fn key(
        &self,
        tenant: &str,
        kid: &str,
    ) -> impl Future<Output = Result<Arc<DecodingKey>, Error>> + Send {
        (**self).key(tenant, kid)
    }
}

impl<K: TenantKeySource + Sync + ?Sized> TenantKeySource for &K {
    fn key(
        &self,
        tenant: &str,
        kid: &str,
    ) -> impl Future<Output = Result<Arc<DecodingKey>, Error>> + Send {
        (**self).key(tenant, kid)
    }
}

/// Whether `tenant` is a tenant slug: one DNS label of lower-case letters, digits, and inner
/// hyphens, at most 63 characters, as `perTenantJwksKeyProvider` requires before it hands the
/// value to its resolver and into a URL.
pub(crate) fn is_tenant_slug(tenant: &str) -> bool {
    let bytes = tenant.as_bytes();
    let alnum = |b: &u8| b.is_ascii_lowercase() || b.is_ascii_digit();
    match (bytes.first(), bytes.last()) {
        (Some(first), Some(last)) => {
            bytes.len() <= 63
                && alnum(first)
                && alnum(last)
                && bytes.iter().all(|b| alnum(b) || *b == b'-')
        }
        _ => false,
    }
}

#[cfg(feature = "jwks")]
pub use per_tenant::{BoxError, PerTenantJwksKeys};

#[cfg(feature = "jwks")]
mod per_tenant {
    use std::collections::HashMap;
    use std::future::Future;
    use std::sync::{Arc, Mutex};
    use std::time::Duration;

    use jsonwebtoken::DecodingKey;
    use reqwest::Url;

    use super::{is_tenant_slug, TenantKeySource};
    use crate::error::{Error, ErrorReason};
    use crate::jwks::{JwksKeys, DEFAULT_COOLDOWN, DEFAULT_MAX_AGE, DEFAULT_TIMEOUT};
    use crate::keys::KeySource;

    /// The error a domain resolver may fail with.
    pub type BoxError = Box<dyn std::error::Error + Send + Sync + 'static>;

    /// Every tenant's keys, each fetched from the JWKS of the tenant's reserved `authstar`
    /// host, `https://authstar.<domain>/.well-known/jwks.json` (ADR-0091), as
    /// `perTenantJwksKeyProvider` fetches them for TypeScript: the source a service needs when
    /// it serves every tenant and nothing about how a request arrives says which.
    ///
    /// The tenant is the token's own header `tenant`. A value that is not a tenant slug is
    /// refused with `MissingClaim` before the resolver is asked or any URL is built. The
    /// resolver the caller gives, an async function from tenant slug to the tenant's domain,
    /// is asked once per tenant for the life of the source; `Ok(None)`, an unknown tenant, and
    /// an `Err` are `KeyResolutionFailed` and are not kept, so a tenant created later is found.
    /// Each tenant's keys are a [`JwksKeys`], with its cache, refetch on an unknown `kid`, and
    /// cooldown. Clones share the tenants and their caches.
    pub struct PerTenantJwksKeys<R> {
        resolve: Arc<R>,
        client: reqwest::Client,
        cooldown: Duration,
        max_age: Duration,
        timeout: Duration,
        tenants: Arc<Mutex<HashMap<String, JwksKeys>>>,
    }

    impl<R, Fut> PerTenantJwksKeys<R>
    where
        R: Fn(String) -> Fut + Send + Sync,
        Fut: Future<Output = Result<Option<String>, BoxError>> + Send,
    {
        /// A source whose `resolve` gives each tenant slug's domain, or `None` for a tenant it
        /// does not know.
        pub fn new(resolve: R) -> Self {
            Self::with_client(resolve, reqwest::Client::new())
        }

        /// A source as [`PerTenantJwksKeys::new`] makes, fetching every tenant's JWKS with
        /// `client`, such as one that trusts a private CA.
        pub fn with_client(resolve: R, client: reqwest::Client) -> Self {
            Self {
                resolve: Arc::new(resolve),
                client,
                cooldown: DEFAULT_COOLDOWN,
                max_age: DEFAULT_MAX_AGE,
                timeout: DEFAULT_TIMEOUT,
                tenants: Arc::default(),
            }
        }

        /// Sets each tenant's [`JwksKeys::cooldown`].
        pub fn cooldown(mut self, cooldown: Duration) -> Self {
            self.cooldown = cooldown;
            self
        }

        /// Sets each tenant's [`JwksKeys::max_age`].
        pub fn max_age(mut self, max_age: Duration) -> Self {
            self.max_age = max_age;
            self
        }

        /// Sets each tenant's [`JwksKeys::timeout`].
        pub fn timeout(mut self, timeout: Duration) -> Self {
            self.timeout = timeout;
            self
        }

        async fn lookup(&self, tenant: &str, kid: &str) -> Result<Arc<DecodingKey>, Error> {
            if !is_tenant_slug(tenant) {
                return Err(Error::new(
                    ErrorReason::MissingClaim,
                    format!("the token's header tenant {tenant:?} is not a tenant slug"),
                ));
            }
            let held = self.tenants().get(tenant).cloned();
            let keys = match held {
                Some(keys) => keys,
                None => {
                    let keys = self.keys_for(tenant).await?;
                    self.tenants()
                        .entry(tenant.to_string())
                        .or_insert(keys)
                        .clone()
                }
            };
            keys.key(kid).await
        }

        /// The tenant's keys, from the domain the resolver gives for it.
        async fn keys_for(&self, tenant: &str) -> Result<JwksKeys, Error> {
            let domain = (self.resolve)(tenant.to_string())
                .await
                .map_err(|e| {
                    Error::with_source(
                        ErrorReason::KeyResolutionFailed,
                        format!("the domain resolver failed for tenant {tenant:?}"),
                        e,
                    )
                })?
                .ok_or_else(|| {
                    Error::new(
                        ErrorReason::KeyResolutionFailed,
                        format!("the domain resolver knows no domain for tenant {tenant:?}"),
                    )
                })?;
            let url = jwks_url(tenant, &domain)?;
            Ok(JwksKeys::with_client(&url, self.client.clone())?
                .cooldown(self.cooldown)
                .max_age(self.max_age)
                .timeout(self.timeout))
        }

        fn tenants(&self) -> std::sync::MutexGuard<'_, HashMap<String, JwksKeys>> {
            // A panic while the map was held leaves it whole: every write is one insert.
            self.tenants
                .lock()
                .unwrap_or_else(std::sync::PoisonError::into_inner)
        }
    }

    /// `https://authstar.<domain>/.well-known/jwks.json`, refused unless `domain` is a host
    /// name that the URL keeps as it is.
    fn jwks_url(tenant: &str, domain: &str) -> Result<String, Error> {
        let url = format!("https://authstar.{domain}/.well-known/jwks.json");
        let host = format!("authstar.{}", domain.to_ascii_lowercase());
        let parsed = Url::parse(&url).ok();
        let labelled = !domain.is_empty() && !domain.starts_with('.') && !domain.ends_with('.');
        let kept = labelled
            && parsed.as_ref().is_some_and(|u| {
                u.host_str() == Some(host.as_str())
                    && u.port().is_none()
                    && u.path() == "/.well-known/jwks.json"
                    && u.query().is_none()
            });
        if !kept {
            return Err(Error::new(
                ErrorReason::KeyResolutionFailed,
                format!(
                    "the domain resolver gave {domain:?} for tenant {tenant:?}, which is not a \
                     host name; give the tenant's registered domain"
                ),
            ));
        }
        Ok(url)
    }

    impl<R> Clone for PerTenantJwksKeys<R> {
        fn clone(&self) -> Self {
            Self {
                resolve: Arc::clone(&self.resolve),
                client: self.client.clone(),
                cooldown: self.cooldown,
                max_age: self.max_age,
                timeout: self.timeout,
                tenants: Arc::clone(&self.tenants),
            }
        }
    }

    impl<R> std::fmt::Debug for PerTenantJwksKeys<R> {
        fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
            let mut tenants: Vec<String> = self
                .tenants
                .lock()
                .map(|t| t.keys().cloned().collect())
                .unwrap_or_default();
            tenants.sort_unstable();
            f.debug_struct("PerTenantJwksKeys")
                .field("tenants", &tenants)
                .field("cooldown", &self.cooldown)
                .field("max_age", &self.max_age)
                .field("timeout", &self.timeout)
                .finish_non_exhaustive()
        }
    }

    impl<R, Fut> TenantKeySource for PerTenantJwksKeys<R>
    where
        R: Fn(String) -> Fut + Send + Sync,
        Fut: Future<Output = Result<Option<String>, BoxError>> + Send,
    {
        fn key(
            &self,
            tenant: &str,
            kid: &str,
        ) -> impl Future<Output = Result<Arc<DecodingKey>, Error>> + Send {
            self.lookup(tenant, kid)
        }
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn the_jwks_url_is_the_tenants_authstar_host() {
            assert_eq!(
                jwks_url("acme", "acme.example").unwrap(),
                "https://authstar.acme.example/.well-known/jwks.json"
            );
        }

        #[test]
        fn a_domain_that_is_not_a_host_name_is_refused() {
            for domain in [
                "evil.example/x",
                "evil.example:8443",
                "evil.example?q",
                "evil.example#f",
                "user@evil.example",
                "",
                ".acme.example",
                "acme.example.",
                "a b",
            ] {
                let err = jwks_url("acme", domain).unwrap_err();
                assert_eq!(err.reason(), ErrorReason::KeyResolutionFailed, "{domain}");
            }
        }

        #[tokio::test]
        async fn a_tenant_that_is_not_a_slug_never_reaches_the_resolver() {
            use std::sync::atomic::{AtomicUsize, Ordering};
            let asked = Arc::new(AtomicUsize::new(0));
            let counter = Arc::clone(&asked);
            let source = PerTenantJwksKeys::new(move |_tenant: String| {
                counter.fetch_add(1, Ordering::SeqCst);
                async { Ok(Some("acme.example".to_string())) }
            });
            for tenant in ["", "a.b", "a/b", "../x", "Acme", "-acme", "acme-", "a_b"] {
                let err = source.key(tenant, "k1").await.err().expect("an error");
                assert_eq!(err.reason(), ErrorReason::MissingClaim, "{tenant}");
            }
            assert_eq!(asked.load(Ordering::SeqCst), 0);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::is_tenant_slug;

    #[test]
    fn a_slug_is_one_lower_case_dns_label() {
        for ok in ["acme", "a", "a1", "acme-co", "0", &"a".repeat(63)] {
            assert!(is_tenant_slug(ok), "{ok}");
        }
        for bad in [
            "",
            "Acme",
            "-acme",
            "acme-",
            "a.b",
            "a/b",
            "a_b",
            "a b",
            "ács",
            &"a".repeat(64),
        ] {
            assert!(!is_tenant_slug(bad), "{bad}");
        }
    }
}
