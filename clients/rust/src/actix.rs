//! Verifies the internal JWT on every request of an actix-web 4 application (the `actix`
//! feature).
//!
//! [`InternalJwt`] is an actix-web middleware: it reads `Authorization: Bearer <token>`,
//! verifies the token, and puts the [`InternalClaims`] in the request's extensions before it
//! calls the wrapped service. It verifies for one tenant, [`InternalJwt::new`] with a
//! [`KeySource`], as [`verify_internal_jwt`] does, or for the token's own tenant,
//! [`InternalJwt::per_tenant`] with a [`TenantKeySource`] such as
//! [`PerTenantJwksKeys`](crate::PerTenantJwksKeys), as [`verify_internal_jwt_per_tenant`]
//! does. A WebSocket upgrade request is verified like any other: portcullis sends the token on
//! the upgrade request. The [`Claims`] extractor hands those claims to a handler.
//!
//! The middleware answers as the `axum` layer does, with an empty body, and the wrapped service
//! never sees the request:
//!
//! - 401, with `WWW-Authenticate: Bearer`, when the header is missing or not `Bearer`, or the
//!   token does not verify
//! - 503 when the key source cannot be read (`KeyResolutionFailed`), as the TypeScript core
//!   answers it
//!
//! The response's extensions hold the [`Rejection`], so an outer middleware can log why. A
//! `degraded` token passes: what a degraded identity may do is the handler's choice.
//!
//! ```no_run
//! use authstar_client::actix::{Claims, InternalJwt};
//! use authstar_client::{EnrichmentStatus, JwksKeys};
//! use actix_web::{web, App, HttpServer};
//!
//! async fn me(Claims(claims): Claims) -> String {
//!     match claims.enrichment_status {
//!         EnrichmentStatus::Ok => format!("{} holds {:?}", claims.email(), claims.roles),
//!         EnrichmentStatus::Degraded => format!("{}: roles unavailable", claims.email()),
//!     }
//! }
//!
//! #[actix_web::main]
//! async fn main() -> Result<(), Box<dyn std::error::Error>> {
//!     let keys = JwksKeys::new("https://acme.example.com/.well-known/jwks.json")?;
//!     let jwt = InternalJwt::new(keys, "acme");
//!     HttpServer::new(move || {
//!         App::new()
//!             .wrap(jwt.clone())
//!             .route("/me", web::get().to(me))
//!     })
//!     .bind(("0.0.0.0", 8080))?
//!     .run()
//!     .await?;
//!     Ok(())
//! }
//! ```

use std::fmt;
use std::future::{ready, Future, Ready};
use std::pin::Pin;
use std::rc::Rc;
use std::sync::Arc;

use actix_web::body::EitherBody;
use actix_web::dev::{forward_ready, Payload, Service, ServiceRequest, ServiceResponse, Transform};
use actix_web::http::header::{HeaderMap, HeaderValue, AUTHORIZATION, WWW_AUTHENTICATE};
use actix_web::http::StatusCode;
use actix_web::{FromRequest, HttpMessage, HttpRequest, HttpResponse, ResponseError};

use crate::claims::InternalClaims;
use crate::error::{Error, ErrorReason};
use crate::keys::KeySource;
use crate::tenant::TenantKeySource;
use crate::verify::{verify_internal_jwt, verify_internal_jwt_per_tenant};

type LocalBoxFuture<'a, T> = Pin<Box<dyn Future<Output = T> + 'a>>;

/// How the middleware verifies a token: for one tenant, or for the token's own.
trait Verifier {
    fn verify<'a>(&'a self, token: &'a str) -> LocalBoxFuture<'a, Result<InternalClaims, Error>>;
}

/// One tenant's tokens, against that tenant's keys.
struct OneTenant<K> {
    keys: K,
    tenant: String,
}

impl<K: KeySource> Verifier for OneTenant<K> {
    fn verify<'a>(&'a self, token: &'a str) -> LocalBoxFuture<'a, Result<InternalClaims, Error>> {
        Box::pin(verify_internal_jwt(token, &self.keys, &self.tenant))
    }
}

/// Every tenant's tokens, each against its own tenant's keys.
struct EveryTenant<K>(K);

impl<K: TenantKeySource> Verifier for EveryTenant<K> {
    fn verify<'a>(&'a self, token: &'a str) -> LocalBoxFuture<'a, Result<InternalClaims, Error>> {
        Box::pin(verify_internal_jwt_per_tenant(token, &self.0))
    }
}

/// An actix-web middleware that verifies the internal JWT on every request: give it to
/// `App::wrap` or `Scope::wrap`. Clones share the key source.
#[derive(Clone)]
pub struct InternalJwt {
    verifier: Arc<dyn Verifier + Send + Sync>,
}

impl InternalJwt {
    /// A middleware that verifies tokens for `expected_tenant` against `keys`, such as a
    /// [`crate::JwksKeys`] for `https://<tenant-host>/.well-known/jwks.json`.
    pub fn new<K>(keys: K, expected_tenant: impl Into<String>) -> Self
    where
        K: KeySource + Send + Sync + 'static,
    {
        Self {
            verifier: Arc::new(OneTenant {
                keys,
                tenant: expected_tenant.into(),
            }),
        }
    }

    /// A middleware that verifies each token for the tenant its header names, against that
    /// tenant's keys from `keys`, such as a [`PerTenantJwksKeys`](crate::PerTenantJwksKeys):
    /// the mode of a service that serves every tenant.
    pub fn per_tenant<K>(keys: K) -> Self
    where
        K: TenantKeySource + Send + Sync + 'static,
    {
        Self {
            verifier: Arc::new(EveryTenant(keys)),
        }
    }
}

impl fmt::Debug for InternalJwt {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("InternalJwt").finish_non_exhaustive()
    }
}

impl<S, B> Transform<S, ServiceRequest> for InternalJwt
where
    S: Service<ServiceRequest, Response = ServiceResponse<B>, Error = actix_web::Error> + 'static,
    B: 'static,
{
    type Response = ServiceResponse<EitherBody<B>>;
    type Error = actix_web::Error;
    type Transform = InternalJwtMiddleware<S>;
    type InitError = ();
    type Future = Ready<Result<Self::Transform, Self::InitError>>;

    fn new_transform(&self, service: S) -> Self::Future {
        ready(Ok(InternalJwtMiddleware {
            service: Rc::new(service),
            verifier: Arc::clone(&self.verifier),
        }))
    }
}

/// The service [`InternalJwt`] wraps around the application's service.
pub struct InternalJwtMiddleware<S> {
    service: Rc<S>,
    verifier: Arc<dyn Verifier + Send + Sync>,
}

impl<S, B> Service<ServiceRequest> for InternalJwtMiddleware<S>
where
    S: Service<ServiceRequest, Response = ServiceResponse<B>, Error = actix_web::Error> + 'static,
    B: 'static,
{
    type Response = ServiceResponse<EitherBody<B>>;
    type Error = actix_web::Error;
    type Future = LocalBoxFuture<'static, Result<Self::Response, Self::Error>>;

    forward_ready!(service);

    fn call(&self, request: ServiceRequest) -> Self::Future {
        let service = Rc::clone(&self.service);
        let verifier = Arc::clone(&self.verifier);
        Box::pin(async move {
            let token = match bearer_token(request.headers()) {
                Some(token) => token.to_owned(),
                None => return Ok(refuse(request, Rejection::MissingToken)),
            };
            match verifier.verify(&token).await {
                Ok(claims) => {
                    request.extensions_mut().insert(claims);
                    service
                        .call(request)
                        .await
                        .map(ServiceResponse::map_into_left_body)
                }
                Err(error) => Ok(refuse(request, Rejection::Refused(error.reason()))),
            }
        })
    }
}

/// The request answered with the rejection's response, never reaching the wrapped service.
fn refuse<B>(request: ServiceRequest, rejection: Rejection) -> ServiceResponse<EitherBody<B>> {
    request
        .into_response(rejection.error_response())
        .map_into_right_body()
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
/// error.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Rejection {
    /// No `Authorization: Bearer` token: 401. Also the extractor's answer when the middleware
    /// did not run.
    MissingToken,
    /// The token did not verify, for this reason: 503 for `KeyResolutionFailed`, 401 otherwise.
    Refused(ErrorReason),
}

impl fmt::Display for Rejection {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Rejection::MissingToken => f.write_str("no Authorization: Bearer token"),
            Rejection::Refused(reason) => write!(f, "the internal JWT was refused: {reason:?}"),
        }
    }
}

impl ResponseError for Rejection {
    fn status_code(&self) -> StatusCode {
        match self {
            Rejection::Refused(ErrorReason::KeyResolutionFailed) => StatusCode::SERVICE_UNAVAILABLE,
            _ => StatusCode::UNAUTHORIZED,
        }
    }

    /// The refusal with an empty body, `WWW-Authenticate: Bearer` on a 401, and the rejection
    /// in its extensions.
    fn error_response(&self) -> HttpResponse {
        let status = self.status_code();
        let mut response = HttpResponse::new(status);
        if status == StatusCode::UNAUTHORIZED {
            response
                .headers_mut()
                .insert(WWW_AUTHENTICATE, HeaderValue::from_static("Bearer"));
        }
        response.extensions_mut().insert(*self);
        response
    }
}

/// The verified claims [`InternalJwt`] put in the request, for a handler.
///
/// Answers 401 when the middleware did not run on the route.
#[derive(Debug, Clone, PartialEq)]
pub struct Claims(pub InternalClaims);

impl FromRequest for Claims {
    type Error = Rejection;
    type Future = Ready<Result<Self, Self::Error>>;

    fn from_request(request: &HttpRequest, _payload: &mut Payload) -> Self::Future {
        ready(
            request
                .extensions()
                .get::<InternalClaims>()
                .cloned()
                .map(Claims)
                .ok_or(Rejection::MissingToken),
        )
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
            Rejection::Refused(ErrorReason::KeyResolutionFailed).status_code(),
            StatusCode::SERVICE_UNAVAILABLE
        );
        assert_eq!(
            Rejection::Refused(ErrorReason::Expired).status_code(),
            StatusCode::UNAUTHORIZED
        );
        assert_eq!(
            Rejection::MissingToken.status_code(),
            StatusCode::UNAUTHORIZED
        );
    }
}
