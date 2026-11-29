use std::future::Future;
use std::sync::Arc;
use std::time::{Duration, Instant};

use jsonwebtoken::DecodingKey;
use reqwest::Url;
use tokio::sync::Mutex;

use crate::error::{Error, ErrorReason};
use crate::keys::{KeySource, StaticKeys};

/// How long after a fetch an unknown `kid` is answered from the cache rather than by fetching
/// again, as `jose`'s `createRemoteJWKSet` waits: a stream of tokens with forged `kid`s makes
/// at most one fetch per cooldown.
pub const DEFAULT_COOLDOWN: Duration = Duration::from_secs(30);

/// How long fetched keys are used before they are fetched again, as `jose` keeps them.
pub const DEFAULT_MAX_AGE: Duration = Duration::from_secs(600);

/// How long one fetch of the JWKS may take, as `jose` allows.
pub const DEFAULT_TIMEOUT: Duration = Duration::from_secs(5);

/// One tenant's keys, fetched from its JWKS URL, such as
/// `https://<tenant-host>/.well-known/jwks.json` (ADR-0086, ADR-0091), and cached.
///
/// A `kid` the cache lacks is fetched for once more before it is answered unknown, so a key
/// rotation (ADR-0080, ADR-0088) needs no restart; within the cooldown after a fetch it is
/// answered unknown without fetching. A fetch that fails answers `KeyResolutionFailed`, never
/// `UnknownKid`. Concurrent lookups share one fetch. Clones share the cache.
#[derive(Clone)]
pub struct JwksKeys {
    url: Url,
    client: reqwest::Client,
    cooldown: Duration,
    max_age: Duration,
    timeout: Duration,
    cache: Arc<Mutex<Cache>>,
}

#[derive(Default)]
struct Cache {
    keys: StaticKeys,
    fetched_at: Option<Instant>,
}

impl JwksKeys {
    /// A key source for the JWKS at `url`, which must be `https://`.
    pub fn new(url: &str) -> Result<Self, Error> {
        Self::with_client(url, reqwest::Client::new())
    }

    /// A key source for the JWKS at `url`, which must be `https://`, fetched with `client`.
    pub fn with_client(url: &str, client: reqwest::Client) -> Result<Self, Error> {
        let url = parse_url(url)?;
        if url.scheme() != "https" {
            return Err(Error::new(
                ErrorReason::KeyResolutionFailed,
                format!("the JWKS URL {url} is not https://; give the tenant's https:// JWKS URL"),
            ));
        }
        Ok(Self::unchecked(url, client))
    }

    /// A key source for a plain-HTTP mock server, for this crate's tests alone.
    #[cfg(test)]
    pub(crate) fn for_test_server(url: &str) -> Self {
        Self::unchecked(parse_url(url).unwrap(), reqwest::Client::new())
    }

    fn unchecked(url: Url, client: reqwest::Client) -> Self {
        Self {
            url,
            client,
            cooldown: DEFAULT_COOLDOWN,
            max_age: DEFAULT_MAX_AGE,
            timeout: DEFAULT_TIMEOUT,
            cache: Arc::default(),
        }
    }

    /// Sets how long after a fetch an unknown `kid` is answered without fetching again.
    pub fn cooldown(mut self, cooldown: Duration) -> Self {
        self.cooldown = cooldown;
        self
    }

    /// Sets how long fetched keys are used before they are fetched again.
    pub fn max_age(mut self, max_age: Duration) -> Self {
        self.max_age = max_age;
        self
    }

    /// Sets how long one fetch may take.
    pub fn timeout(mut self, timeout: Duration) -> Self {
        self.timeout = timeout;
        self
    }

    /// The JWKS URL keys are fetched from.
    pub fn url(&self) -> &str {
        self.url.as_str()
    }

    async fn lookup(&self, kid: &str) -> Result<Arc<DecodingKey>, Error> {
        // Held across the fetch, so that concurrent lookups that miss share one fetch.
        let mut cache = self.cache.lock().await;
        if let Some(fetched_at) = cache.fetched_at {
            let age = fetched_at.elapsed();
            let cached = cache.keys.get(kid);
            if let Some(key) = cached.clone().filter(|_| age < self.max_age) {
                return Ok(key);
            }
            if age < self.cooldown {
                return cached.ok_or_else(|| self.unknown(kid));
            }
        }
        cache.keys = self.fetch().await?;
        cache.fetched_at = Some(Instant::now());
        cache.keys.get(kid).ok_or_else(|| self.unknown(kid))
    }

    async fn fetch(&self) -> Result<StaticKeys, Error> {
        let failed = |what: &str, e: reqwest::Error| {
            Error::with_source(
                ErrorReason::KeyResolutionFailed,
                format!("{what} the tenant's JWKS from {}", self.url),
                e,
            )
        };
        let response = self
            .client
            .get(self.url.clone())
            .timeout(self.timeout)
            .send()
            .await
            .map_err(|e| failed("could not fetch", e))?
            .error_for_status()
            .map_err(|e| failed("got an error status fetching", e))?;
        let body = response
            .bytes()
            .await
            .map_err(|e| failed("could not read", e))?;
        StaticKeys::from_jwks_json(&body)
    }

    fn unknown(&self, kid: &str) -> Error {
        Error::new(
            ErrorReason::UnknownKid,
            format!("no key in the JWKS at {} has kid {kid:?}", self.url),
        )
    }
}

impl std::fmt::Debug for JwksKeys {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("JwksKeys")
            .field("url", &self.url.as_str())
            .field("cooldown", &self.cooldown)
            .field("max_age", &self.max_age)
            .field("timeout", &self.timeout)
            .finish_non_exhaustive()
    }
}

impl KeySource for JwksKeys {
    fn key(&self, kid: &str) -> impl Future<Output = Result<Arc<DecodingKey>, Error>> + Send {
        self.lookup(kid)
    }
}

fn parse_url(url: &str) -> Result<Url, Error> {
    Url::parse(url).map_err(|e| {
        Error::with_source(
            ErrorReason::KeyResolutionFailed,
            format!("the JWKS URL {url:?} is not a URL"),
            e,
        )
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_support::{generate_key, header, ok_payload, sign, TestKey};
    use crate::verify_internal_jwt;
    use wiremock::matchers::{method, path};
    use wiremock::{Mock, MockServer, ResponseTemplate};

    const JWKS_PATH: &str = "/.well-known/jwks.json";

    fn jwks(keys: &[&TestKey]) -> serde_json::Value {
        serde_json::json!({ "keys": keys.iter().map(|k| k.jwk()).collect::<Vec<_>>() })
    }

    async fn serve(server: &MockServer, keys: &[&TestKey], times: u64) {
        Mock::given(method("GET"))
            .and(path(JWKS_PATH))
            .respond_with(ResponseTemplate::new(200).set_body_json(jwks(keys)))
            .expect(times)
            .mount(server)
            .await;
    }

    fn source(server: &MockServer) -> JwksKeys {
        JwksKeys::for_test_server(&format!("{}{JWKS_PATH}", server.uri()))
    }

    #[tokio::test]
    async fn the_first_lookup_fetches_the_jwks() {
        let server = MockServer::start().await;
        let key = generate_key("k1");
        serve(&server, &[&key], 1).await;
        assert!(source(&server).key("k1").await.is_ok());
    }

    #[tokio::test]
    async fn a_cached_kid_is_answered_without_a_second_fetch() {
        let server = MockServer::start().await;
        let key = generate_key("k1");
        serve(&server, &[&key], 1).await;
        let keys = source(&server);
        assert!(keys.key("k1").await.is_ok());
        assert!(keys.clone().key("k1").await.is_ok());
    }

    #[tokio::test]
    async fn a_token_from_a_rotated_key_verifies_after_one_refetch() {
        let server = MockServer::start().await;
        let (old, new) = (generate_key("k1"), generate_key("k2"));
        serve(&server, &[&old], 1).await;
        let keys = source(&server).cooldown(Duration::ZERO);
        let token = sign(&old, &header(&old, "acme"), &ok_payload());
        assert!(verify_internal_jwt(&token, &keys, "acme").await.is_ok());

        server.verify().await;
        server.reset().await;
        serve(&server, &[&old, &new], 1).await;
        let token = sign(&new, &header(&new, "acme"), &ok_payload());
        let claims = verify_internal_jwt(&token, &keys, "acme").await.unwrap();
        assert_eq!(claims.tenant, "acme");
    }

    #[tokio::test]
    async fn an_unknown_kid_within_the_cooldown_does_not_fetch() {
        let server = MockServer::start().await;
        let key = generate_key("k1");
        serve(&server, &[&key], 1).await;
        let keys = source(&server);
        assert!(keys.key("k1").await.is_ok());
        for _ in 0..3 {
            let err = keys.key("forged").await.err().expect("an error");
            assert_eq!(err.reason(), ErrorReason::UnknownKid);
        }
    }

    #[tokio::test]
    async fn an_unknown_kid_after_the_cooldown_fetches_once_and_stays_unknown() {
        let server = MockServer::start().await;
        let key = generate_key("k1");
        serve(&server, &[&key], 2).await;
        let keys = source(&server).cooldown(Duration::ZERO);
        assert!(keys.key("k1").await.is_ok());
        let err = keys.key("k9").await.err().expect("an error");
        assert_eq!(err.reason(), ErrorReason::UnknownKid);
    }

    #[tokio::test]
    async fn keys_past_their_max_age_are_fetched_again() {
        let server = MockServer::start().await;
        let key = generate_key("k1");
        serve(&server, &[&key], 2).await;
        let keys = source(&server)
            .cooldown(Duration::ZERO)
            .max_age(Duration::ZERO);
        assert!(keys.key("k1").await.is_ok());
        assert!(keys.key("k1").await.is_ok());
    }

    #[tokio::test]
    async fn a_failed_fetch_is_key_resolution_failed() {
        let server = MockServer::start().await;
        Mock::given(method("GET"))
            .respond_with(ResponseTemplate::new(503))
            .mount(&server)
            .await;
        let err = source(&server).key("k1").await.err().expect("an error");
        assert_eq!(err.reason(), ErrorReason::KeyResolutionFailed);
    }

    #[tokio::test]
    async fn a_body_that_is_not_a_jwks_is_key_resolution_failed() {
        let server = MockServer::start().await;
        Mock::given(method("GET"))
            .respond_with(ResponseTemplate::new(200).set_body_string("<html>"))
            .mount(&server)
            .await;
        let err = source(&server).key("k1").await.err().expect("an error");
        assert_eq!(err.reason(), ErrorReason::KeyResolutionFailed);
    }

    #[tokio::test]
    async fn an_unreachable_jwks_is_key_resolution_failed() {
        // A port that was free a moment ago: nothing listens on it.
        let port = std::net::TcpListener::bind("127.0.0.1:0")
            .unwrap()
            .local_addr()
            .unwrap()
            .port();
        let keys = JwksKeys::for_test_server(&format!("http://127.0.0.1:{port}{JWKS_PATH}"))
            .timeout(Duration::from_secs(1));
        let err = keys.key("k1").await.err().expect("an error");
        assert_eq!(err.reason(), ErrorReason::KeyResolutionFailed);
    }

    #[test]
    fn a_plain_http_url_is_refused() {
        let err = JwksKeys::new("http://acme.example/.well-known/jwks.json").unwrap_err();
        assert_eq!(err.reason(), ErrorReason::KeyResolutionFailed);
        assert!(err.message().contains("https://"));
    }

    #[test]
    fn an_https_url_is_taken() {
        let keys = JwksKeys::new("https://authstar.acme.example/.well-known/jwks.json").unwrap();
        assert_eq!(
            keys.url(),
            "https://authstar.acme.example/.well-known/jwks.json"
        );
    }

    #[test]
    fn a_string_that_is_not_a_url_is_refused() {
        let err = JwksKeys::new("not a url").unwrap_err();
        assert_eq!(err.reason(), ErrorReason::KeyResolutionFailed);
    }
}
