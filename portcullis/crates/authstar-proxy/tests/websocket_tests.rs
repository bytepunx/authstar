//! WebSocket upgrade passthrough (Story 011a): the handshake is forwarded to the upstream and its
//! answer relayed, and after a `101` messages cross both ways until either side closes. The app
//! and the upstream each run on a real loopback listener, since an upgrade needs a real
//! connection. Most tests stand in for the gate with a layer that inserts the `ForwardContext` it
//! would have; the last ones serve the whole app, real gate included. The message tests drive
//! both ends with tungstenite's blocking API on threads of their own, which reads and sends
//! messages without a futures crate.

mod common;

use std::net::SocketAddr;
use std::sync::mpsc;
use std::sync::{Arc, Mutex};
use std::time::Duration;

use authstar_config::bundle::{
    Bundle, CookieConfig, TenantJwtConfig, TenantStatus, UpstreamConfig,
};
use authstar_config::RawSecrets;
use authstar_middleware::analytics::AnalyticsEmitter;
use authstar_middleware::api_key_verifier::{TowerApiKeyVerifier, UnreachableApiKeyVerifier};
use authstar_middleware::context::ForwardContext;
use authstar_middleware::enricher::{
    ClaimsEnricher, EnrichmentContext, EnrichmentOutcome, TowerClaimsEnricher,
};
use authstar_middleware::identity_hash::IdentityHashKeys;
use authstar_middleware::jwt::session::{sign_session, SignSessionParams};
use authstar_middleware::keys::{EcKeyGenerations, EcKeyPair};
use authstar_middleware::rate_limit::ApiKeyRateLimiter;
use authstar_middleware::state::{
    build_state, ApplicationRuntime, HttpClients, PortcullisState, TenantRuntime,
};
use authstar_proxy::build_app;
use authstar_proxy::proxy::proxy_handler;
use axum::async_trait;
use axum::extract::Request;
use axum::http::{HeaderMap, HeaderValue};
use axum::middleware::Next;
use axum::response::Response;
use axum::Router;
use indexmap::IndexMap;
use jsonwebtoken::{Algorithm, DecodingKey, Validation};
use serde_json::json;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};
use tokio_tungstenite::tungstenite::client::IntoClientRequest;
use tokio_tungstenite::tungstenite::handshake::server::{
    Request as WsRequest, Response as WsResponse,
};
use tokio_tungstenite::tungstenite::protocol::frame::coding::CloseCode;
use tokio_tungstenite::tungstenite::protocol::CloseFrame;
use tokio_tungstenite::tungstenite::{self, Message, WebSocket};
use wiremock::matchers::{method, path};
use wiremock::{Mock, MockServer, ResponseTemplate};

/// How long a blocking test socket waits on a read before the test fails rather than hangs.
const READ_TIMEOUT: Duration = Duration::from_secs(5);

/// The message the echo upstream sends as soon as a connection opens, before the client asks.
const GREETING: &str = "hello from upstream";

const HOST: &str = "loci.bytepunx.test";
const INTERNAL_TOKEN: &str = "ey.internal.token";

struct NeverEnricher;
#[async_trait]
impl ClaimsEnricher for NeverEnricher {
    async fn enrich(&self, _ctx: &EnrichmentContext) -> EnrichmentOutcome {
        EnrichmentOutcome::Unreachable("not used in websocket tests".to_string())
    }
}

fn test_state(
    upstream_base: String,
    routes: IndexMap<String, String>,
    timeout: u64,
    websocket_idle_timeout: Duration,
) -> Arc<PortcullisState> {
    let application = ApplicationRuntime {
        slug: "loci".to_string(),
        hosts: vec![HOST.to_string()],
        public_url: format!("https://{HOST}"),
        upstream: UpstreamConfig {
            base: upstream_base,
            routes,
            timeout,
        },
        cors: None,
        exempt: vec![],
        login_url: None,
        exposed_providers: vec![],
        websocket_idle_timeout,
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
    serve_portcullis_idle(upstream_base, timeout, Duration::from_secs(300)).await
}

/// [`serve_portcullis`] with the application's WebSocket idle timeout given. The runtime holds
/// it as a `Duration`, so a test may give less than the config's whole second.
async fn serve_portcullis_idle(
    upstream_base: String,
    timeout: u64,
    websocket_idle_timeout: Duration,
) -> SocketAddr {
    serve_state(test_state(
        upstream_base,
        IndexMap::new(),
        timeout,
        websocket_idle_timeout,
    ))
    .await
}

/// [`serve_portcullis`] with the application's prefix routes (Story 012) given.
async fn serve_portcullis_routed(
    upstream_base: String,
    routes: IndexMap<String, String>,
) -> SocketAddr {
    serve_state(test_state(
        upstream_base,
        routes,
        2,
        Duration::from_secs(300),
    ))
    .await
}

async fn serve_state(state: Arc<PortcullisState>) -> SocketAddr {
    let app = Router::new()
        .fallback(proxy_handler)
        .layer(axum::middleware::from_fn(insert_forward_context))
        .with_state(state);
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
        // tungstenite's `Callback` trait fixes the error type as `ErrorResponse` (`http::Response<Option<String>>`), so it cannot be boxed.
        #[allow(clippy::result_large_err)]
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
async fn a_handshake_under_a_prefix_route_reaches_that_routes_upstream_with_the_prefix_stripped() {
    let (default_upstream, default_seen) = websocket_upstream().await;
    let (live_upstream, live_seen) = websocket_upstream().await;
    let mut routes = IndexMap::new();
    routes.insert("/live".to_string(), live_upstream);
    let addr = serve_portcullis_routed(default_upstream, routes).await;

    let mut request = format!("ws://{HOST}/live/socket?room=1")
        .into_client_request()
        .unwrap();
    request
        .headers_mut()
        .insert("sec-websocket-protocol", HeaderValue::from_static("chat"));
    let stream = TcpStream::connect(addr).await.unwrap();
    let (_ws, response) = tokio_tungstenite::client_async(request, stream)
        .await
        .expect("the handshake through portcullis completes");

    assert_eq!(response.status(), 101);
    let handshake = live_seen
        .lock()
        .unwrap()
        .clone()
        .expect("the prefix route's upstream saw the handshake");
    assert_eq!(handshake.uri, "/socket?room=1");
    assert!(
        default_seen.lock().unwrap().is_none(),
        "the default upstream saw no handshake"
    );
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
    let refused = common::refused_upstream();
    let addr = serve_portcullis(format!("http://{}", refused.addr), 2).await;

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

/// What the echo upstream saw on its connection.
#[derive(Debug, PartialEq)]
enum Seen {
    Message(Message),
    Close,
    Ended,
}

/// What the echo upstream does once it has greeted the client.
#[derive(Clone, Copy)]
enum Then {
    Echo,
    Close,
}

/// A WebSocket upstream on a loopback listener that accepts one connection, sends
/// [`GREETING`] unasked, and then echoes every text and binary message back, or with
/// `Then::Close` closes with code 1000 and reason `bye`. Each message, close, and the end of
/// its connection is reported on the receiver.
fn echo_upstream(then: Then) -> (String, mpsc::Receiver<Seen>) {
    let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = listener.local_addr().unwrap();
    let (seen, rx) = mpsc::channel();
    std::thread::spawn(move || {
        let (stream, _) = listener.accept().unwrap();
        stream.set_read_timeout(Some(READ_TIMEOUT)).unwrap();
        let mut ws = match tungstenite::accept(stream) {
            Ok(ws) => ws,
            Err(e) => panic!("the upstream's handshake failed: {e}"),
        };
        ws.send(Message::Text(GREETING.to_string())).unwrap();
        if let Then::Close = then {
            ws.close(Some(CloseFrame {
                code: CloseCode::Normal,
                reason: "bye".into(),
            }))
            .unwrap();
        }
        loop {
            match ws.read() {
                Ok(Message::Close(_)) => {
                    let _ = seen.send(Seen::Close);
                }
                Ok(message @ (Message::Text(_) | Message::Binary(_))) => {
                    let _ = seen.send(Seen::Message(message.clone()));
                    if ws.send(message).is_err() {
                        let _ = seen.send(Seen::Ended);
                        break;
                    }
                }
                Ok(_) => {}
                Err(_) => {
                    let _ = seen.send(Seen::Ended);
                    break;
                }
            }
        }
    });
    (format!("http://{addr}"), rx)
}

/// Opens a WebSocket to portcullis, blocking, and checks that the handshake ends in `101`.
fn connect_client(addr: SocketAddr) -> WebSocket<std::net::TcpStream> {
    let stream = std::net::TcpStream::connect(addr).unwrap();
    stream.set_read_timeout(Some(READ_TIMEOUT)).unwrap();
    let request = format!("ws://{HOST}/socket").into_client_request().unwrap();
    match tungstenite::client(request, stream) {
        Ok((ws, response)) => {
            assert_eq!(response.status(), 101);
            ws
        }
        Err(e) => panic!("the handshake through portcullis failed: {e}"),
    }
}

/// Reads until the WebSocket's close handshake completes, answering the messages read on the
/// way, and fails if the connection breaks instead.
fn read_until_closed(ws: &mut WebSocket<std::net::TcpStream>) -> Vec<Message> {
    let mut got = Vec::new();
    loop {
        match ws.read() {
            Ok(message) => got.push(message),
            Err(tungstenite::Error::ConnectionClosed) => return got,
            Err(e) => panic!("the connection failed instead of closing: {e}"),
        }
    }
}

/// Asserts that portcullis has closed the client's connection: a read on it ends at once
/// rather than waiting out [`READ_TIMEOUT`].
fn assert_connection_ended(ws: &mut WebSocket<std::net::TcpStream>) {
    use std::io::{ErrorKind, Read};
    let mut buf = [0u8; 16];
    match ws.get_mut().read(&mut buf) {
        Ok(0) => {}
        Ok(n) => panic!("{n} more bytes arrived after the close"),
        Err(e) if matches!(e.kind(), ErrorKind::WouldBlock | ErrorKind::TimedOut) => {
            panic!("portcullis left the client's connection open")
        }
        Err(_) => {}
    }
}

/// The upstream's reports until its connection ends, failing if it does not end.
fn seen_until_ended(seen: &mpsc::Receiver<Seen>) -> Vec<Seen> {
    let mut got = Vec::new();
    loop {
        let next = seen
            .recv_timeout(READ_TIMEOUT)
            .expect("the upstream's connection ends");
        let ended = next == Seen::Ended;
        got.push(next);
        if ended {
            return got;
        }
    }
}

#[tokio::test]
async fn text_and_binary_messages_cross_both_ways() {
    let (upstream, seen) = echo_upstream(Then::Echo);
    let addr = serve_portcullis(upstream, 2).await;

    tokio::task::spawn_blocking(move || {
        let mut ws = connect_client(addr);
        assert_eq!(ws.read().unwrap(), Message::Text(GREETING.to_string()));

        let text = Message::Text("ping".to_string());
        let binary = Message::Binary(vec![0, 1, 2, 254, 255]);
        // Larger than the relay's chunk, so it crosses in more than one read.
        let large = Message::Binary((0..64 * 1024).map(|i| (i % 251) as u8).collect());
        for message in [&text, &binary, &large] {
            ws.send(message.clone()).unwrap();
            assert_eq!(&ws.read().unwrap(), message);
            assert_eq!(
                seen.recv_timeout(READ_TIMEOUT).unwrap(),
                Seen::Message(message.clone())
            );
        }
    })
    .await
    .unwrap();
}

#[tokio::test]
async fn a_close_from_the_client_reaches_the_upstream_and_ends_both_connections() {
    let (upstream, seen) = echo_upstream(Then::Echo);
    let addr = serve_portcullis(upstream, 2).await;

    tokio::task::spawn_blocking(move || {
        let mut ws = connect_client(addr);
        assert_eq!(ws.read().unwrap(), Message::Text(GREETING.to_string()));
        ws.close(None).unwrap();
        read_until_closed(&mut ws);
        assert_connection_ended(&mut ws);
        assert_eq!(seen_until_ended(&seen), vec![Seen::Close, Seen::Ended]);
    })
    .await
    .unwrap();
}

#[tokio::test]
async fn a_close_from_the_upstream_reaches_the_client_and_ends_both_connections() {
    let (upstream, seen) = echo_upstream(Then::Close);
    let addr = serve_portcullis(upstream, 2).await;

    tokio::task::spawn_blocking(move || {
        let mut ws = connect_client(addr);
        let got = read_until_closed(&mut ws);
        assert_eq!(got[0], Message::Text(GREETING.to_string()));
        let Some(Message::Close(Some(frame))) = got.get(1) else {
            panic!("the client got no close frame: {got:?}");
        };
        assert_eq!(frame.code, CloseCode::Normal);
        assert_eq!(frame.reason, "bye");
        assert_connection_ended(&mut ws);
        assert_eq!(seen_until_ended(&seen).last(), Some(&Seen::Ended));
    })
    .await
    .unwrap();
}

// ---------------------------------------------------------------------------------------------
// Through the real gate: the whole app (`build_app`) authenticates the handshake, by session
// cookie or by API key, and mints the internal JWT; tower's `/enrich` and `/verify-api-key` are
// faked with wiremock. The upstream checks the token it receives with the tenant's internal
// public key, as an upstream verifying independently (ADR 0030, ADR 0089) does.
// ---------------------------------------------------------------------------------------------

const GATED_HOST: &str = "app.acme.test";
const GATED_TENANT: &str = "acme";
const API_KEY_ID: &str = "apikey-1";

struct OsRngAdapter;

impl p256::elliptic_curve::rand_core::RngCore for OsRngAdapter {
    fn next_u32(&mut self) -> u32 {
        rand::RngCore::next_u32(&mut rand::rngs::OsRng)
    }
    fn next_u64(&mut self) -> u64 {
        rand::RngCore::next_u64(&mut rand::rngs::OsRng)
    }
    fn fill_bytes(&mut self, dest: &mut [u8]) {
        rand::RngCore::fill_bytes(&mut rand::rngs::OsRng, dest)
    }
    fn try_fill_bytes(&mut self, dest: &mut [u8]) -> Result<(), rand::Error> {
        rand::RngCore::fill_bytes(&mut rand::rngs::OsRng, dest);
        Ok(())
    }
}
impl p256::elliptic_curve::rand_core::CryptoRng for OsRngAdapter {}

fn generate_pem_key() -> String {
    use p256::pkcs8::{EncodePrivateKey, LineEnding};
    p256::SecretKey::random(&mut OsRngAdapter)
        .to_pkcs8_pem(LineEnding::LF)
        .unwrap()
        .to_string()
}

fn b64(s: &str) -> String {
    use base64::Engine;
    base64::engine::general_purpose::STANDARD.encode(s)
}

/// portcullis serving the whole app for tenant `acme` on a loopback listener, with the keys it
/// was provisioned with.
struct GatedPortcullis {
    addr: SocketAddr,
    session_key: EcKeyPair,
    internal_key: EcKeyPair,
    tower: MockServer,
}

async fn serve_gated_portcullis(upstream_base: String) -> GatedPortcullis {
    serve_gated_portcullis_with(upstream_base, json!(null)).await
}

/// [`serve_gated_portcullis`] with `websocket` as the application's `websocket` object, left out
/// when null.
async fn serve_gated_portcullis_with(
    upstream_base: String,
    websocket: serde_json::Value,
) -> GatedPortcullis {
    let tower = MockServer::start().await;
    Mock::given(method("POST"))
        .and(path("/enrich"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "accountId": "acct-1",
            "grantedRoles": ["member"],
            "trialRoles": [],
            "trialExpiresAt": null,
            "usage": {},
        })))
        .mount(&tower)
        .await;
    Mock::given(method("POST"))
        .and(path("/verify-api-key"))
        .respond_with(ResponseTemplate::new(200).set_body_json(json!({
            "outcome": "allow",
            "apiKeyId": API_KEY_ID,
            "sub": "robot@example.com",
            "accountId": "acct-2",
            "grantedRoles": ["read"],
            "permissions": [],
            "usage": [],
            "rateLimit": null,
        })))
        .mount(&tower)
        .await;

    let session_pem = generate_pem_key();
    let internal_pem = generate_pem_key();
    let bundle_json = json!({
        "tenants": {
            GATED_TENANT: {
                "status": "active",
                "cookie": {
                    "domain": GATED_HOST,
                    "path": "/",
                    "maxAge": 604800,
                    "httpOnly": true,
                    "secure": false,
                },
                "jwt": {
                    "issuer": "authstar",
                    "audience": GATED_TENANT,
                    "expiresIn": "168h",
                },
                "identityHashKeyGenerations": [{ "version": 1 }],
                "applications": {
                    "app": {
                        "hosts": [GATED_HOST],
                        "server": { "publicUrl": format!("http://{GATED_HOST}") },
                        "upstream": {
                            "base": upstream_base,
                            "routes": {},
                            "timeout": 2,
                        },
                    }
                }
            }
        },
        "secrets": {
            "tenant-acme-session-key": b64(&session_pem),
            "tenant-acme-internal-key": b64(&internal_pem),
            "tenant-acme-identity-hash-key-1": b64("identity-hash-key-material"),
        }
    });
    let mut bundle_json = bundle_json;
    if !websocket.is_null() {
        bundle_json["tenants"][GATED_TENANT]["applications"]["app"]["websocket"] = websocket;
    }
    let config: Bundle = serde_json::from_value(bundle_json.clone()).unwrap();
    let secrets = RawSecrets::from_bundle_json(&bundle_json).unwrap();
    let http_client = reqwest::Client::new();
    let proxy_http_client = reqwest::Client::builder()
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .unwrap();
    let (state, warnings) = build_state(
        config,
        secrets,
        HttpClients {
            http_client: http_client.clone(),
            proxy_http_client,
            tower_http_client: http_client.clone(),
        },
        Arc::new(TowerClaimsEnricher::new(http_client.clone(), tower.uri())),
        Arc::new(TowerApiKeyVerifier::new(http_client, tower.uri())),
        tower.uri(),
        String::new(),
    )
    .await;
    assert!(
        warnings.is_empty(),
        "expected no startup warnings, got: {:?}",
        warnings.iter().map(|w| w.to_string()).collect::<Vec<_>>()
    );

    let app = build_app(Arc::new(state));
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
    GatedPortcullis {
        addr,
        session_key: EcKeyPair::from_pem_bytes(session_pem.as_bytes()).unwrap(),
        internal_key: EcKeyPair::from_pem_bytes(internal_pem.as_bytes()).unwrap(),
        tower,
    }
}

/// A session cookie for `acme`, signed with its session key as a login would sign it.
fn session_cookie(portcullis: &GatedPortcullis) -> String {
    let token = sign_session(
        &portcullis.session_key,
        SignSessionParams {
            email: "admin@example.com",
            idp: "dex",
            identity_hash: "abc123",
            issuer: "authstar",
            audience: GATED_TENANT,
            expires_in: "168h",
        },
    )
    .unwrap();
    format!("jwt={token}")
}

/// A WebSocket upstream on a loopback listener that accepts one connection, reports every
/// `Authorization` value of its handshake, and echoes every text and binary message back.
fn authorization_recording_echo_upstream() -> (String, mpsc::Receiver<Vec<String>>) {
    let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = listener.local_addr().unwrap();
    let (seen, rx) = mpsc::channel();
    std::thread::spawn(move || {
        let (stream, _) = listener.accept().unwrap();
        stream.set_read_timeout(Some(READ_TIMEOUT)).unwrap();
        // tungstenite's `Callback` trait fixes the error type as `ErrorResponse` (`http::Response<Option<String>>`), so it cannot be boxed.
        #[allow(clippy::result_large_err)]
        let callback = move |req: &WsRequest, resp: WsResponse| {
            let authorization = req
                .headers()
                .get_all("authorization")
                .iter()
                .map(|v| v.to_str().unwrap().to_string())
                .collect();
            let _ = seen.send(authorization);
            Ok(resp)
        };
        let mut ws = match tungstenite::accept_hdr(stream, callback) {
            Ok(ws) => ws,
            Err(e) => panic!("the upstream's handshake failed: {e}"),
        };
        while let Ok(message) = ws.read() {
            if matches!(message, Message::Text(_) | Message::Binary(_)) && ws.send(message).is_err()
            {
                break;
            }
        }
    });
    (format!("http://{addr}"), rx)
}

/// Opens a WebSocket to the gated portcullis, blocking, with `headers` on the handshake, and
/// checks that it ends in `101`.
fn connect_gated(
    addr: SocketAddr,
    headers: &[(&'static str, String)],
) -> WebSocket<std::net::TcpStream> {
    let stream = std::net::TcpStream::connect(addr).unwrap();
    stream.set_read_timeout(Some(READ_TIMEOUT)).unwrap();
    let mut request = format!("ws://{GATED_HOST}/socket")
        .into_client_request()
        .unwrap();
    for (name, value) in headers {
        request
            .headers_mut()
            .insert(*name, HeaderValue::from_str(value).unwrap());
    }
    match tungstenite::client(request, stream) {
        Ok((ws, response)) => {
            assert_eq!(response.status(), 101);
            ws
        }
        Err(e) => panic!("the handshake through the gate failed: {e}"),
    }
}

/// Sends a text and a binary message and reads each back from the echo upstream.
fn exchange_messages(ws: &mut WebSocket<std::net::TcpStream>) {
    for message in [
        Message::Text("ping".to_string()),
        Message::Binary(vec![0, 1, 2, 254, 255]),
    ] {
        ws.send(message.clone()).unwrap();
        assert_eq!(ws.read().unwrap(), message);
    }
}

/// Verifies the internal JWT in `authorization` as an upstream would: ES256 against `key`'s
/// public half, selected by `kid`, for the tenant named in the protected header. Answers its
/// claims.
fn verify_internal_token(authorization: &str, key: &EcKeyPair) -> serde_json::Value {
    use base64::Engine;
    let token = authorization
        .strip_prefix("Bearer ")
        .expect("the upstream got a Bearer token");

    let header_json = base64::engine::general_purpose::URL_SAFE_NO_PAD
        .decode(token.split('.').next().unwrap())
        .unwrap();
    let header: serde_json::Value = serde_json::from_slice(&header_json).unwrap();
    assert_eq!(header["alg"], "ES256");
    assert_eq!(header["kid"], key.kid.as_str());
    assert_eq!(header["tenant"], GATED_TENANT);

    let mut validation = Validation::new(Algorithm::ES256);
    validation.validate_aud = false;
    validation.set_required_spec_claims(&["exp"]);
    let public_key = DecodingKey::from_ec_pem(key.public_key_pem.as_bytes()).unwrap();
    jsonwebtoken::decode::<serde_json::Value>(token, &public_key, &validation)
        .expect("the internal JWT verifies against the tenant's internal public key")
        .claims
}

#[tokio::test]
async fn a_session_upgrade_reaches_the_upstream_with_a_verifiable_internal_jwt() {
    let (upstream, seen) = authorization_recording_echo_upstream();
    let portcullis = serve_gated_portcullis(upstream).await;
    let cookie = session_cookie(&portcullis);
    let addr = portcullis.addr;

    let authorization = tokio::task::spawn_blocking(move || {
        let mut ws = connect_gated(addr, &[("cookie", cookie)]);
        exchange_messages(&mut ws);
        seen.recv_timeout(READ_TIMEOUT).unwrap()
    })
    .await
    .unwrap();

    assert_eq!(authorization.len(), 1, "got {authorization:?}");
    let claims = verify_internal_token(&authorization[0], &portcullis.internal_key);
    assert_eq!(claims["sub"], "admin@example.com");
    assert_eq!(claims["accountId"], "acct-1");
    assert_eq!(claims["enrichmentStatus"], "ok");
    assert!(claims.get("apiKeyId").is_none());
}

#[tokio::test]
async fn an_api_key_upgrade_reaches_the_upstream_with_a_verifiable_internal_jwt() {
    let (upstream, seen) = authorization_recording_echo_upstream();
    let portcullis = serve_gated_portcullis(upstream).await;
    let addr = portcullis.addr;

    let authorization = tokio::task::spawn_blocking(move || {
        let mut ws = connect_gated(
            addr,
            &[(
                "authorization",
                format!("Bearer authstar_{API_KEY_ID}_c2VjcmV0"),
            )],
        );
        exchange_messages(&mut ws);
        seen.recv_timeout(READ_TIMEOUT).unwrap()
    })
    .await
    .unwrap();

    assert_eq!(authorization.len(), 1, "got {authorization:?}");
    assert!(!authorization[0].contains("authstar_"));
    let claims = verify_internal_token(&authorization[0], &portcullis.internal_key);
    assert_eq!(claims["apiKeyId"], API_KEY_ID);
    assert_eq!(claims["sub"], "robot@example.com");
    assert_eq!(claims["enrichmentStatus"], "ok");

    let verified = portcullis
        .tower
        .received_requests()
        .await
        .unwrap()
        .into_iter()
        .filter(|r| r.url.path() == "/verify-api-key")
        .count();
    assert_eq!(verified, 1);
}

#[tokio::test]
async fn a_session_upgrade_with_the_clients_own_authorization_forwards_only_the_internal_jwt() {
    let (upstream, seen) = authorization_recording_echo_upstream();
    let portcullis = serve_gated_portcullis(upstream).await;
    let cookie = session_cookie(&portcullis);
    let addr = portcullis.addr;

    let authorization = tokio::task::spawn_blocking(move || {
        let mut ws = connect_gated(
            addr,
            &[
                ("cookie", cookie),
                ("authorization", "Bearer client-token".to_string()),
            ],
        );
        exchange_messages(&mut ws);
        seen.recv_timeout(READ_TIMEOUT).unwrap()
    })
    .await
    .unwrap();

    assert_eq!(authorization.len(), 1, "got {authorization:?}");
    assert_ne!(authorization[0], "Bearer client-token");
    let claims = verify_internal_token(&authorization[0], &portcullis.internal_key);
    assert_eq!(claims["sub"], "admin@example.com");
}

// ---------------------------------------------------------------------------------------------
// The idle timeout (`websocket.idleTimeout`, S-0057) and a connection that outlives its tokens
// (ADR-0115). Real sockets and blocking clients run on real time, so the timeouts are short and
// the margins wide; the relay's own unit tests cover the deadline on in-memory pipes.
// ---------------------------------------------------------------------------------------------

/// The idle timeout the passthrough tests give the application: long beside the 200 ms between
/// their messages, short beside [`READ_TIMEOUT`].
const IDLE: Duration = Duration::from_secs(1);

/// The gap between the messages that keep a connection open.
const TICK: Duration = Duration::from_millis(200);

/// Messages per phase: enough that each phase lasts longer than [`IDLE`].
const TICKS: usize = 8;

/// Reads from `ws` until the connection fails, as it does when portcullis drops it without a
/// close frame, and answers how long that took. Fails if the read times out instead, or if a
/// message arrives.
fn time_until_dropped(ws: &mut WebSocket<std::net::TcpStream>) -> Duration {
    use std::io::ErrorKind;
    let started = std::time::Instant::now();
    match ws.read() {
        Ok(message) => panic!("a message arrived on an idle connection: {message:?}"),
        Err(tungstenite::Error::Io(e))
            if matches!(e.kind(), ErrorKind::WouldBlock | ErrorKind::TimedOut) =>
        {
            panic!("portcullis left the idle connection open")
        }
        Err(_) => started.elapsed(),
    }
}

/// Asserts that a drop measured from the last traffic came at the idle timeout, give or take
/// the scheduler, and well before a read would have timed out.
fn assert_dropped_at_idle(elapsed: Duration) {
    assert!(
        elapsed >= IDLE - Duration::from_millis(100),
        "dropped after {elapsed:?}, before the idle timeout of {IDLE:?}"
    );
    assert!(
        elapsed < IDLE + Duration::from_secs(2),
        "dropped after {elapsed:?}, long after the idle timeout of {IDLE:?}"
    );
}

#[tokio::test]
async fn a_silent_connection_is_closed_on_both_sides_at_the_idle_timeout() {
    let (upstream, seen) = echo_upstream(Then::Echo);
    let addr = serve_portcullis_idle(upstream, 2, IDLE).await;

    tokio::task::spawn_blocking(move || {
        let mut ws = connect_client(addr);
        assert_eq!(ws.read().unwrap(), Message::Text(GREETING.to_string()));
        let elapsed = time_until_dropped(&mut ws);
        assert_dropped_at_idle(elapsed);
        // The upstream's own read gives up only after READ_TIMEOUT, so an end sooner than that is
        // portcullis closing its side.
        let next = seen
            .recv_timeout(Duration::from_secs(2))
            .expect("the upstream's connection ends with the client's");
        assert_eq!(next, Seen::Ended);
    })
    .await
    .unwrap();
}

/// A WebSocket upstream on a loopback listener that accepts one connection and plays the other
/// half of [`traffic_one_way_then_the_other_keeps_a_connection_open`]: it reads [`TICKS`]
/// messages without answering, then sends [`TICKS`] of its own a [`TICK`] apart without reading,
/// then reads until its connection ends, which it reports.
fn one_way_upstream() -> (String, mpsc::Receiver<Seen>) {
    let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = listener.local_addr().unwrap();
    let (seen, rx) = mpsc::channel();
    std::thread::spawn(move || {
        let (stream, _) = listener.accept().unwrap();
        stream.set_read_timeout(Some(READ_TIMEOUT)).unwrap();
        let mut ws = match tungstenite::accept(stream) {
            Ok(ws) => ws,
            Err(e) => panic!("the upstream's handshake failed: {e}"),
        };
        for _ in 0..TICKS {
            match ws.read() {
                Ok(message) => {
                    let _ = seen.send(Seen::Message(message));
                }
                Err(_) => {
                    let _ = seen.send(Seen::Ended);
                    return;
                }
            }
        }
        for i in 0..TICKS {
            std::thread::sleep(TICK);
            if ws.send(Message::Text(format!("down {i}"))).is_err() {
                let _ = seen.send(Seen::Ended);
                return;
            }
        }
        let started = std::time::Instant::now();
        while ws.read().is_ok() {}
        // Reported only when portcullis, not the upstream's own read timeout, ended it.
        if started.elapsed() < READ_TIMEOUT {
            let _ = seen.send(Seen::Ended);
        }
    });
    (format!("http://{addr}"), rx)
}

#[tokio::test]
async fn traffic_one_way_then_the_other_keeps_a_connection_open() {
    let (upstream, seen) = one_way_upstream();
    let addr = serve_portcullis_idle(upstream, 2, IDLE).await;

    tokio::task::spawn_blocking(move || {
        let mut ws = connect_client(addr);
        let started = std::time::Instant::now();
        // Client to upstream only, for longer than the idle timeout.
        for i in 0..TICKS {
            std::thread::sleep(TICK);
            ws.send(Message::Text(format!("up {i}"))).unwrap();
        }
        for i in 0..TICKS {
            assert_eq!(
                seen.recv_timeout(READ_TIMEOUT).unwrap(),
                Seen::Message(Message::Text(format!("up {i}")))
            );
        }
        // Upstream to client only, for longer than the idle timeout again.
        for i in 0..TICKS {
            assert_eq!(ws.read().unwrap(), Message::Text(format!("down {i}")));
        }
        assert!(
            started.elapsed() > IDLE * 2,
            "the traffic lasted only {:?}",
            started.elapsed()
        );
        // Then silence, and the idle timeout closes both sides.
        assert_dropped_at_idle(time_until_dropped(&mut ws));
        assert_eq!(
            seen.recv_timeout(Duration::from_secs(2)).unwrap(),
            Seen::Ended
        );
    })
    .await
    .unwrap();
}

#[tokio::test]
async fn pings_and_pongs_alone_keep_a_connection_open() {
    let (upstream, seen) = echo_upstream(Then::Echo);
    let addr = serve_portcullis_idle(upstream, 2, IDLE).await;

    tokio::task::spawn_blocking(move || {
        let mut ws = connect_client(addr);
        assert_eq!(ws.read().unwrap(), Message::Text(GREETING.to_string()));
        let started = std::time::Instant::now();
        for i in 0..TICKS {
            std::thread::sleep(TICK);
            let payload = vec![i as u8];
            ws.send(Message::Ping(payload.clone())).unwrap();
            // The upstream's tungstenite answers each ping with a pong on its own.
            assert_eq!(ws.read().unwrap(), Message::Pong(payload));
        }
        assert!(
            started.elapsed() > IDLE,
            "the pings lasted only {:?}",
            started.elapsed()
        );
        // Still open: a message crosses and comes back.
        let text = Message::Text("still here".to_string());
        ws.send(text.clone()).unwrap();
        assert_eq!(ws.read().unwrap(), text);
        assert_eq!(
            seen.recv_timeout(READ_TIMEOUT).unwrap(),
            Seen::Message(text)
        );
        assert_dropped_at_idle(time_until_dropped(&mut ws));
    })
    .await
    .unwrap();
}

/// A session cookie for `acme` that the gate still accepts now, and refuses from about
/// `valid_for` on: its `exp` is set back by the gate's 30-second leeway, so that a test need not
/// wait the leeway out.
/// The wall-clock time in whole seconds since the Unix epoch, as JWT times are.
fn unix_now() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs()
}

fn session_cookie_expiring(portcullis: &GatedPortcullis, valid_for: Duration) -> String {
    use authstar_middleware::jwt::session::SessionClaims;
    const LEEWAY_SECS: u64 = 30;
    let exp = unix_now() + valid_for.as_secs() - LEEWAY_SECS;
    let claims = SessionClaims {
        sub: "admin@example.com".to_string(),
        idp: "dex".to_string(),
        identity_hash: "abc123".to_string(),
        iss: "authstar".to_string(),
        aud: GATED_TENANT.to_string(),
        iat: exp - 60,
        exp,
    };
    let mut header = jsonwebtoken::Header::new(Algorithm::ES256);
    header.kid = Some(portcullis.session_key.kid.clone());
    let token = jsonwebtoken::encode(&header, &claims, &portcullis.session_key.encoding).unwrap();
    format!("jwt={token}")
}

#[tokio::test]
async fn a_busy_connection_outlives_its_session_jwt_and_its_internal_jwt() {
    let (upstream, seen) = authorization_recording_echo_upstream();
    let portcullis =
        serve_gated_portcullis_with(upstream, json!({ "idleTimeout": IDLE.as_secs() })).await;
    let cookie = session_cookie_expiring(&portcullis, Duration::from_secs(2));
    let addr = portcullis.addr;

    let (mut ws, authorization) = {
        let cookie = cookie.clone();
        tokio::task::spawn_blocking(move || {
            let ws = connect_gated(addr, &[("cookie", cookie)]);
            (ws, seen.recv_timeout(READ_TIMEOUT).unwrap())
        })
        .await
        .unwrap()
    };
    let internal = verify_internal_token(&authorization[0], &portcullis.internal_key);

    // Traffic every TICK until both tokens have expired: the session that authenticated the
    // handshake, which the gate refuses for certain from 3 seconds on (JWT times are whole
    // seconds and the handshake came up to a second after `exp` was taken), and the internal JWT
    // the upstream got, whose `exp` is a minute after the handshake. A second past the later
    // leaves the scheduler room. The wait is real: the internal JWT's `exp` is wall-clock time.
    let internal_exp = internal["exp"].as_u64().expect("the internal JWT has an exp");
    let session_ended_at = std::time::Instant::now() + Duration::from_millis(3500);
    ws = tokio::task::spawn_blocking(move || {
        let mut i = 0u32;
        while std::time::Instant::now() < session_ended_at || unix_now() <= internal_exp + 1 {
            std::thread::sleep(TICK);
            let message = Message::Text(format!("tick {i}"));
            ws.send(message.clone()).unwrap();
            assert_eq!(ws.read().unwrap(), message);
            i += 1;
        }
        ws
    })
    .await
    .unwrap();

    // The same cookie no longer passes the gate on a request of its own (D-0086: JSON, so 401).
    let refused = reqwest::Client::new()
        .get(format!("http://{addr}/anything"))
        .header("host", GATED_HOST)
        .header("cookie", &cookie)
        .header("accept", "application/json")
        .send()
        .await
        .unwrap();
    assert_eq!(refused.status(), 401, "the session should have expired");

    // The connection it authenticated is still open and still carries traffic.
    tokio::task::spawn_blocking(move || {
        let message = Message::Binary(vec![1, 2, 3]);
        ws.send(message.clone()).unwrap();
        assert_eq!(ws.read().unwrap(), message);
    })
    .await
    .unwrap();

    // Portcullis authenticated the connection once, at the handshake: the upstream got one
    // internal JWT, and tower was asked to enrich once, for the handshake alone.
    assert_eq!(authorization.len(), 1, "got {authorization:?}");
    assert_eq!(internal["sub"], "admin@example.com");
    let enriched = portcullis
        .tower
        .received_requests()
        .await
        .unwrap()
        .into_iter()
        .filter(|r| r.url.path() == "/enrich")
        .count();
    assert_eq!(enriched, 1, "the gate ran again for the open connection");
}
