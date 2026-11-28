//! WebSocket upgrade passthrough (Story 011a): the handshake is forwarded to the upstream and its
//! answer relayed. The app and the upstream each run on a real loopback listener, since an
//! upgrade needs a real connection; the gate is stood in for by a layer that inserts the
//! `ForwardContext` it would have.

use std::net::SocketAddr;
use std::sync::{Arc, Mutex};
use std::time::Duration;

use authstar_config::bundle::{CookieConfig, TenantJwtConfig, TenantStatus, UpstreamConfig};
use authstar_middleware::analytics::AnalyticsEmitter;
use authstar_middleware::api_key_verifier::UnreachableApiKeyVerifier;
use authstar_middleware::context::ForwardContext;
use authstar_middleware::enricher::{ClaimsEnricher, EnrichmentContext, EnrichmentOutcome};
use authstar_middleware::identity_hash::IdentityHashKeys;
use authstar_middleware::keys::EcKeyGenerations;
use authstar_middleware::rate_limit::ApiKeyRateLimiter;
use authstar_middleware::state::{ApplicationRuntime, PortcullisState, TenantRuntime};
use authstar_proxy::proxy::proxy_handler;
use axum::async_trait;
use axum::extract::Request;
use axum::http::{HeaderMap, HeaderValue};
use axum::middleware::Next;
use axum::response::Response;
use axum::Router;
use indexmap::IndexMap;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};
use tokio_tungstenite::tungstenite::client::IntoClientRequest;
use tokio_tungstenite::tungstenite::handshake::server::{
    Request as WsRequest, Response as WsResponse,
};

const HOST: &str = "loci.bytepunx.test";
const INTERNAL_TOKEN: &str = "ey.internal.token";

struct NeverEnricher;
#[async_trait]
impl ClaimsEnricher for NeverEnricher {
    async fn enrich(&self, _ctx: &EnrichmentContext) -> EnrichmentOutcome {
        EnrichmentOutcome::Unreachable("not used in websocket tests".to_string())
    }
}

fn test_state(upstream_base: String, timeout: u64) -> Arc<PortcullisState> {
    let application = ApplicationRuntime {
        slug: "loci".to_string(),
        hosts: vec![HOST.to_string()],
        public_url: format!("https://{HOST}"),
        upstream: UpstreamConfig {
            base: upstream_base,
            routes: IndexMap::new(),
            timeout,
        },
        cors: None,
        exempt: vec![],
        login_url: None,
        exposed_providers: vec![],
    };
    let mut applications = IndexMap::new();
    applications.insert("loci".to_string(), application);
    let tenant = TenantRuntime {
        slug: "bytepunx".to_string(),
        status: TenantStatus::Active,
        cookie: CookieConfig {
            domain: ".bytepunx.test".to_string(),
            path: "/".to_string(),
            max_age: 604800,
            http_only: true,
            secure: true,
        },
        jwt: TenantJwtConfig {
            issuer: "authstar".to_string(),
            audience: "bytepunx".to_string(),
            expires_in: "168h".to_string(),
        },
        branding: None,
        session_keys: EcKeyGenerations::new(vec![]),
        internal_keys: EcKeyGenerations::new(vec![]),
        identity_hash_keys: IdentityHashKeys::new(vec![]),
        providers: IndexMap::new(),
        provider_client_secrets: IndexMap::new(),
        resolved_providers: IndexMap::new(),
        applications,
    };
    let mut tenants = IndexMap::new();
    let mut host_index = IndexMap::new();
    host_index.insert(
        HOST.to_string(),
        ("bytepunx".to_string(), "loci".to_string()),
    );
    tenants.insert("bytepunx".to_string(), tenant);
    Arc::new(PortcullisState {
        tenants,
        host_index,
        web_upstream: None,
        http_client: reqwest::Client::new(),
        proxy_http_client: reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .unwrap(),
        enricher: Arc::new(NeverEnricher),
        api_key_verifier: Arc::new(UnreachableApiKeyVerifier),
        api_key_rate_limiter: ApiKeyRateLimiter::new(),
        tower_http_client: reqwest::Client::new(),
        tower_base_url: String::new(),
        keep_base_url: String::new(),
        analytics: AnalyticsEmitter::disabled(),
    })
}

/// Stands in for the gate: inserts the `ForwardContext` it inserts on a request it lets through.
async fn insert_forward_context(mut req: Request, next: Next) -> Response {
    req.extensions_mut().insert(ForwardContext {
        tenant_slug: "bytepunx".to_string(),
        application_slug: "loci".to_string(),
        internal_token: Some(INTERNAL_TOKEN.to_string()),
    });
    next.run(req).await
}

/// Serves the proxy handler on a loopback listener, as `main.rs` serves the app, and answers
/// its address.
async fn serve_portcullis(upstream_base: String, timeout: u64) -> SocketAddr {
    let app = Router::new()
        .fallback(proxy_handler)
        .layer(axum::middleware::from_fn(insert_forward_context))
        .with_state(test_state(upstream_base, timeout));
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    tokio::spawn(async move {
        axum::serve(
            listener,
            app.into_make_service_with_connect_info::<SocketAddr>(),
        )
        .await
        .unwrap();
    });
    addr
}

/// What a WebSocket upstream saw of the handshake it accepted.
#[derive(Default, Clone)]
struct Handshake {
    uri: String,
    headers: HeaderMap,
}

/// A WebSocket upstream on a loopback listener that accepts one connection, records its
/// handshake, and answers `101` with `chat` as the subprotocol and a header of its own.
async fn websocket_upstream() -> (String, Arc<Mutex<Option<Handshake>>>) {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let seen = Arc::new(Mutex::new(None));
    let record = seen.clone();
    tokio::spawn(async move {
        let (stream, _) = listener.accept().await.unwrap();
        let callback = move |req: &WsRequest, mut resp: WsResponse| {
            *record.lock().unwrap() = Some(Handshake {
                uri: req.uri().to_string(),
                headers: req.headers().clone(),
            });
            resp.headers_mut()
                .insert("sec-websocket-protocol", HeaderValue::from_static("chat"));
            resp.headers_mut()
                .insert("x-upstream-handshake", HeaderValue::from_static("yes"));
            Ok(resp)
        };
        let ws = tokio_tungstenite::accept_hdr_async(stream, callback)
            .await
            .unwrap();
        // Hold the connection open until the client goes away.
        let _ws = ws;
        tokio::time::sleep(Duration::from_secs(5)).await;
    });
    (format!("http://{addr}"), seen)
}

/// An upstream on a loopback listener that answers every connection with `raw`, a whole
/// HTTP/1.1 response, after reading the request head.
async fn raw_upstream(raw: &'static str) -> String {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    tokio::spawn(async move {
        loop {
            let (mut stream, _) = listener.accept().await.unwrap();
            tokio::spawn(async move {
                read_head(&mut stream).await;
                stream.write_all(raw.as_bytes()).await.unwrap();
                stream.shutdown().await.ok();
            });
        }
    });
    format!("http://{addr}")
}

/// An upstream that accepts connections and never answers.
async fn silent_upstream() -> String {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    tokio::spawn(async move {
        let mut held = Vec::new();
        loop {
            let (stream, _) = listener.accept().await.unwrap();
            held.push(stream);
        }
    });
    format!("http://{addr}")
}

async fn read_head(stream: &mut TcpStream) {
    let mut head = Vec::new();
    let mut byte = [0u8; 1];
    while !head.ends_with(b"\r\n\r\n") {
        if stream.read(&mut byte).await.unwrap() == 0 {
            return;
        }
        head.push(byte[0]);
    }
}

/// Sends a WebSocket handshake to portcullis over plain HTTP, so that a non-`101` answer can be
/// read whole.
async fn send_handshake(addr: SocketAddr) -> reqwest::Response {
    reqwest::Client::builder()
        .timeout(Duration::from_secs(10))
        .build()
        .unwrap()
        .get(format!("http://{addr}/socket"))
        .header("host", HOST)
        .header("connection", "Upgrade")
        .header("upgrade", "websocket")
        .header("sec-websocket-version", "13")
        .header("sec-websocket-key", "dGhlIHNhbXBsZSBub25jZQ==")
        .send()
        .await
        .unwrap()
}

#[tokio::test]
async fn forwards_the_handshake_with_its_upgrade_headers_and_the_internal_token() {
    let (upstream, seen) = websocket_upstream().await;
    let upstream_authority = upstream.trim_start_matches("http://").to_string();
    let addr = serve_portcullis(upstream, 2).await;

    let mut request = format!("ws://{HOST}/socket?room=1")
        .into_client_request()
        .unwrap();
    let key = request.headers()["sec-websocket-key"].clone();
    request.headers_mut().insert(
        "authorization",
        HeaderValue::from_static("Bearer client-token"),
    );
    request
        .headers_mut()
        .insert("sec-websocket-protocol", HeaderValue::from_static("chat"));
    let stream = TcpStream::connect(addr).await.unwrap();
    let (_ws, response) = tokio_tungstenite::client_async(request, stream)
        .await
        .expect("the handshake through portcullis completes");

    assert_eq!(response.status(), 101);
    assert_eq!(response.headers()["sec-websocket-protocol"], "chat");
    assert_eq!(response.headers()["x-upstream-handshake"], "yes");

    let handshake = seen
        .lock()
        .unwrap()
        .clone()
        .expect("the upstream saw a handshake");
    let h = &handshake.headers;
    assert_eq!(handshake.uri, "/socket?room=1");
    assert!(h["connection"]
        .to_str()
        .unwrap()
        .to_ascii_lowercase()
        .contains("upgrade"));
    assert_eq!(
        h["upgrade"].to_str().unwrap().to_ascii_lowercase(),
        "websocket"
    );
    assert_eq!(h["sec-websocket-key"], key);
    assert_eq!(h["sec-websocket-version"], "13");
    assert_eq!(h["sec-websocket-protocol"], "chat");
    assert_eq!(h["x-forwarded-for"], "127.0.0.1");
    assert_eq!(h["x-forwarded-proto"], "https");
    assert_eq!(h["x-forwarded-host"], HOST);
    assert_eq!(h["host"], upstream_authority.as_str());
    let authorization: Vec<_> = h
        .get_all("authorization")
        .iter()
        .map(|v| v.to_str().unwrap().to_string())
        .collect();
    assert_eq!(authorization, vec![format!("Bearer {INTERNAL_TOKEN}")]);
}

#[tokio::test]
async fn relays_an_upstream_400_unchanged() {
    let upstream = raw_upstream(
        "HTTP/1.1 400 Bad Request\r\ncontent-type: text/plain\r\nx-upstream: refused\r\n\
         content-length: 21\r\nconnection: close\r\n\r\nunsupported version\r\n",
    )
    .await;
    let addr = serve_portcullis(upstream, 2).await;

    let response = send_handshake(addr).await;
    assert_eq!(response.status(), 400);
    assert_eq!(response.headers()["x-upstream"], "refused");
    assert_eq!(response.headers()["content-type"], "text/plain");
    assert_eq!(response.text().await.unwrap(), "unsupported version\r\n");
}

#[tokio::test]
async fn relays_an_upstream_403_unchanged() {
    let upstream = raw_upstream(
        "HTTP/1.1 403 Forbidden\r\ncontent-type: application/json\r\nx-upstream: refused\r\n\
         content-length: 21\r\nconnection: close\r\n\r\n{\"error\":\"forbidden\"}",
    )
    .await;
    let addr = serve_portcullis(upstream, 2).await;

    let response = send_handshake(addr).await;
    assert_eq!(response.status(), 403);
    assert_eq!(response.headers()["x-upstream"], "refused");
    assert_eq!(response.headers()["content-type"], "application/json");
    assert_eq!(response.text().await.unwrap(), r#"{"error":"forbidden"}"#);
}

#[tokio::test]
async fn answers_502_when_the_upstream_is_unreachable() {
    let closed = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let upstream = format!("http://{}", closed.local_addr().unwrap());
    drop(closed);
    let addr = serve_portcullis(upstream, 2).await;

    let response = send_handshake(addr).await;
    assert_eq!(response.status(), 502);
    assert_eq!(
        response.text().await.unwrap(),
        r#"{"error":"upstream unavailable"}"#
    );
}

#[tokio::test]
async fn answers_504_when_the_handshake_outlasts_the_upstream_timeout() {
    let upstream = silent_upstream().await;
    let addr = serve_portcullis(upstream, 1).await;

    let response = send_handshake(addr).await;
    assert_eq!(response.status(), 504);
    assert_eq!(
        response.text().await.unwrap(),
        r#"{"error":"upstream timeout"}"#
    );
}
