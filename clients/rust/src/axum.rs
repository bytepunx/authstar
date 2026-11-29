//! Verifies the internal JWT on every request of an axum, or any tower, server (the `axum`
//! feature).
//!
//! [`InternalJwtLayer`] is a plain [`tower::Layer`]: it reads `Authorization: Bearer <token>`,
//! verifies the token with [`verify_internal_jwt`] for the tenant the upstream serves, and puts
//! the [`InternalClaims`] in the request's extensions before it calls the inner service. A
//! WebSocket upgrade request is verified like any other: portcullis sends the token on the
//! upgrade request. The [`Claims`] extractor hands those claims to an axum handler.
//!
//! The layer answers with an empty body, and the inner service never sees the request:
//!
//! - 401, with `WWW-Authenticate: Bearer`, when the header is missing or not `Bearer`, or the
//!   token does not verify
//! - 503 when the key source cannot be read (`KeyResolutionFailed`), as the TypeScript core
//!   answers it
//!
//! The response's extensions hold the [`Rejection`], so an outer layer can log why. A
//! `degraded` token passes: what a degraded identity may do is the handler's choice.
//!
//! ```no_run
//! use authstar_client::axum::{Claims, InternalJwtLayer};
//! use authstar_client::{EnrichmentStatus, JwksKeys};
//! use axum::{routing::get, Router};
//!
//! async fn me(Claims(claims): Claims) -> String {
//!     match claims.enrichment_status {
//!         EnrichmentStatus::Ok => format!("{} holds {:?}", claims.email(), claims.roles),
//!         EnrichmentStatus::Degraded => format!("{}: roles unavailable", claims.email()),
//!     }
//! }
//!
//! #[tokio::main(flavor = "current_thread")]
//! async fn main() -> Result<(), Box<dyn std::error::Error>> {
//!     let keys = JwksKeys::new("https://acme.example.com/.well-known/jwks.json")?;
//!     let app = Router::new()
//!         .route("/me", get(me))
//!         .layer(InternalJwtLayer::new(keys, "acme"));
//!     let listener = tokio::net::TcpListener::bind("0.0.0.0:8080").await?;
//!     axum::serve(listener, app).await?;
//!     Ok(())
//! }
//! ```

use std::future::Future;
use std::pin::Pin;
use std::sync::Arc;
use std::task::{Context, Poll};

use ::axum::extract::FromRequestParts;
use ::axum::response::{IntoResponse, Response as AxumResponse};
use http::header::{AUTHORIZATION, WWW_AUTHENTICATE};
use http::request::Parts;
use http::{HeaderMap, HeaderValue, Request, Response, StatusCode};
use tower::{Layer, Service};

use crate::claims::InternalClaims;
use crate::error::ErrorReason;
use crate::keys::KeySource;
use crate::verify::verify_internal_jwt;

/// A [`tower::Layer`] that verifies the internal JWT on every request for one tenant.
pub struct InternalJwtLayer<K> {
    keys: Arc<K>,
    tenant: Arc<str>,
}

impl<K> InternalJwtLayer<K> {
    /// A layer that verifies tokens for `expected_tenant` against `keys`, such as a
    /// [`crate::JwksKeys`] for `https://<tenant-host>/.well-known/jwks.json`.
    pub fn new(keys: K, expected_tenant: impl Into<String>) -> Self {
        Self {
            keys: Arc::new(keys),
            tenant: Arc::from(expected_tenant.into()),
        }
    }
}

impl<K> Clone for InternalJwtLayer<K> {
    fn clone(&self) -> Self {
        Self {
            keys: Arc::clone(&self.keys),
            tenant: Arc::clone(&self.tenant),
        }
    }
}

impl<S, K> Layer<S> for InternalJwtLayer<K> {
    type Service = InternalJwtService<S, K>;

    fn layer(&self, inner: S) -> Self::Service {
        InternalJwtService {
            inner,
            keys: Arc::clone(&self.keys),
            tenant: Arc::clone(&self.tenant),
        }
    }
}

/// The service [`InternalJwtLayer`] wraps around an inner service.
pub struct InternalJwtService<S, K> {
    inner: S,
    keys: Arc<K>,
    tenant: Arc<str>,
}

impl<S: Clone, K> Clone for InternalJwtService<S, K> {
    fn clone(&self) -> Self {
        Self {
            inner: self.inner.clone(),
            keys: Arc::clone(&self.keys),
            tenant: Arc::clone(&self.tenant),
        }
    }
}

impl<S, K, ReqBody, ResBody> Service<Request<ReqBody>> for InternalJwtService<S, K>
where
    S: Service<Request<ReqBody>, Response = Response<ResBody>> + Clone + Send + 'static,
    S::Future: Send + 'static,
    K: KeySource + Send + Sync + 'static,
    ReqBody: Send + 'static,
    ResBody: Default,
{
    type Response = Response<ResBody>;
    type Error = S::Error;
    type Future = Pin<Box<dyn Future<Output = Result<Self::Response, Self::Error>> + Send>>;

    fn poll_ready(&mut self, cx: &mut Context<'_>) -> Poll<Result<(), Self::Error>> {
        self.inner.poll_ready(cx)
    }

    fn call(&mut self, mut request: Request<ReqBody>) -> Self::Future {
        // The clone that was polled ready serves this request; the fresh clone waits for the next.
        let clone = self.inner.clone();
        let mut inner = std::mem::replace(&mut self.inner, clone);
        let keys = Arc::clone(&self.keys);
        let tenant = Arc::clone(&self.tenant);
        Box::pin(async move {
            let token = match bearer_token(request.headers()) {
                Some(token) => token.to_owned(),
                None => return Ok(Rejection::MissingToken.into_http()),
            };
            match verify_internal_jwt(&token, &*keys, &tenant).await {
                Ok(claims) => {
                    request.extensions_mut().insert(claims);
                    inner.call(request).await
                }
                Err(error) => Ok(Rejection::Refused(error.reason()).into_http()),
            }
        })
    }
}

/// The token of an `Authorization: Bearer <token>` header; the scheme is case-insensitive
/// (RFC 7235).
fn bearer_token(headers: &HeaderMap) -> Option<&str> {
    let value = headers.get(AUTHORIZATION)?.to_str().ok()?;
    let (scheme, token) = value.split_once(' ')?;
    let token = token.trim();
    (scheme.eq_ignore_ascii_case("bearer") && !token.is_empty()).then_some(token)
}

/// Why a request was refused: in the refusal's response extensions, and the extractor's
/// rejection.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Rejection {
    /// No `Authorization: Bearer` token: 401. Also the extractor's answer when the layer did not
    /// run.
    MissingToken,
    /// The token did not verify, for this reason: 503 for `KeyResolutionFailed`, 401 otherwise.
    Refused(ErrorReason),
}

impl Rejection {
    /// The status the refusal answers with.
    pub fn status(self) -> StatusCode {
        match self {
            Rejection::Refused(ErrorReason::KeyResolutionFailed) => StatusCode::SERVICE_UNAVAILABLE,
            _ => StatusCode::UNAUTHORIZED,
        }
    }

    /// The refusal as a response with an empty body, the rejection in its extensions.
    fn into_http<B: Default>(self) -> Response<B> {
        let mut response = Response::new(B::default());
        *response.status_mut() = self.status();
        if self.status() == StatusCode::UNAUTHORIZED {
            response
                .headers_mut()
                .insert(WWW_AUTHENTICATE, HeaderValue::from_static("Bearer"));
        }
        response.extensions_mut().insert(self);
        response
    }
}

impl IntoResponse for Rejection {
    fn into_response(self) -> AxumResponse {
        self.into_http()
    }
}

/// The verified claims [`InternalJwtLayer`] put in the request, for an axum handler.
///
/// Answers 401 when the layer did not run on the route.
#[derive(Debug, Clone, PartialEq)]
pub struct Claims(pub InternalClaims);

impl<S: Send + Sync> FromRequestParts<S> for Claims {
    type Rejection = Rejection;

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        parts
            .extensions
            .get::<InternalClaims>()
            .cloned()
            .map(Claims)
            .ok_or(Rejection::MissingToken)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn headers(value: &str) -> HeaderMap {
        let mut headers = HeaderMap::new();
        headers.insert(AUTHORIZATION, HeaderValue::from_str(value).unwrap());
        headers
    }

    #[test]
    fn bearer_token_reads_the_token_of_any_case_of_the_scheme() {
        assert_eq!(bearer_token(&headers("Bearer abc")), Some("abc"));
        assert_eq!(bearer_token(&headers("bearer abc")), Some("abc"));
        assert_eq!(bearer_token(&headers("BEARER  abc ")), Some("abc"));
    }

    #[test]
    fn bearer_token_is_none_without_a_bearer_token() {
        assert_eq!(bearer_token(&HeaderMap::new()), None);
        assert_eq!(bearer_token(&headers("Basic dXNlcjpwYXNz")), None);
        assert_eq!(bearer_token(&headers("Bearer")), None);
        assert_eq!(bearer_token(&headers("Bearer   ")), None);
    }

    #[test]
    fn a_rejection_answers_503_only_when_the_keys_cannot_be_read() {
        assert_eq!(
            Rejection::Refused(ErrorReason::KeyResolutionFailed).status(),
            StatusCode::SERVICE_UNAVAILABLE
        );
        assert_eq!(
            Rejection::Refused(ErrorReason::Expired).status(),
            StatusCode::UNAUTHORIZED
        );
        assert_eq!(Rejection::MissingToken.status(), StatusCode::UNAUTHORIZED);
    }
}
