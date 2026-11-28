//! WebSocket upgrade passthrough (Story 011a): the handshake is forwarded to the upstream and its
//! answer relayed, and after a `101` messages cross both ways until either side closes. The app
//! and the upstream each run on a real loopback listener, since an upgrade needs a real
//! connection; the gate is stood in for by a layer that inserts the `ForwardContext` it would
//! have. The message tests drive both ends with tungstenite's blocking API on threads of their
//! own, which reads and sends messages without a futures crate.

use std::net::SocketAddr;
use std::sync::mpsc;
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
use tokio_tungstenite::tungstenite::protocol::frame::coding::CloseCode;
use tokio_tungstenite::tungstenite::protocol::CloseFrame;
use tokio_tungstenite::tungstenite::{self, Message, WebSocket};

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
