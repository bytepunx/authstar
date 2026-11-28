//! WebSocket upgrade passthrough (Story 011a). portcullis does not speak the WebSocket
//! protocol: it forwards the handshake, and after the upstream's `101 Switching Protocols` it
//! copies raw bytes between the client's connection and the upstream's until either closes.

use std::time::Duration;

use axum::body::Body;
use axum::http::{header, HeaderMap, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use hyper::upgrade::OnUpgrade;
use hyper_util::rt::TokioIo;
use tokio::io::{AsyncRead, AsyncWrite};

/// Response headers that describe the upstream's own connection rather than the handshake, and
/// so are not relayed on a `101`. `Connection` and `Upgrade` are the handshake and are kept.
const NOT_RELAYED_ON_101: &[&str] = &[
    "keep-alive",
    "transfer-encoding",
    "content-length",
    "proxy-authenticate",
    "te",
    "trailers",
];

/// Whether a request asks to upgrade to the WebSocket protocol: a `Connection` header naming
/// `upgrade` and an `Upgrade` header naming `websocket`, each compared without case.
pub fn is_websocket_upgrade(headers: &HeaderMap) -> bool {
    let names = |name: header::HeaderName, token: &str| {
        headers
            .get_all(name)
            .iter()
            .filter_map(|v| v.to_str().ok())
            .flat_map(|v| v.split(','))
            .any(|t| t.trim().eq_ignore_ascii_case(token))
    };
    names(header::CONNECTION, "upgrade") && names(header::UPGRADE, "websocket")
}

/// Forwards a WebSocket handshake to `upstream_url` with `headers`, the forwarded headers the
/// plain path builds with the handshake's own kept, bounded by `timeout` until the upstream
/// answers. A `101` is answered to the client with the upstream's handshake headers and the two
/// connections are relayed; any other answer is relayed as a plain response is.
pub async fn forward_upgrade(
    client: &reqwest::Client,
    client_upgrade: OnUpgrade,
    upstream_url: &str,
    headers: HeaderMap,
    timeout: Duration,
) -> Response {
    let result = client
        .get(upstream_url)
        .version(reqwest::Version::HTTP_11)
        .headers(headers)
        .timeout(timeout)
        .send()
        .await;

    let resp = match result {
        Ok(resp) => resp,
        Err(e) if e.is_timeout() => return super::upstream_timeout(),
        Err(_) => return super::upstream_unavailable(),
    };

    if resp.status() != reqwest::StatusCode::SWITCHING_PROTOCOLS {
        return super::build_response(resp).await;
    }

    let mut handshake = HeaderMap::new();
    for (name, value) in resp.headers().iter() {
        if NOT_RELAYED_ON_101.contains(&name.as_str()) {
            continue;
        }
        handshake.append(name.clone(), value.clone());
    }

    tokio::spawn(async move {
        let (client_io, upstream_io) = match tokio::join!(client_upgrade, resp.upgrade()) {
            (Ok(c), Ok(u)) => (TokioIo::new(c), u),
            (Err(e), _) => {
                tracing::warn!(err = %e, "websocket client upgrade failed");
                return;
            }
            (_, Err(e)) => {
                tracing::warn!(err = %e, "websocket upstream upgrade failed");
                return;
            }
        };
        relay(client_io, upstream_io).await;
    });

    let mut response = Response::new(Body::empty());
    *response.status_mut() = StatusCode::SWITCHING_PROTOCOLS;
    *response.headers_mut() = handshake;
    if !response.headers().contains_key(header::CONNECTION) {
        response
            .headers_mut()
            .insert(header::CONNECTION, HeaderValue::from_static("upgrade"));
    }
    response.into_response()
}

/// Copies bytes between the client's upgraded connection and the upstream's, in both
/// directions and without framing, until both directions end. An end of stream on one side
/// shuts down writing to the other; an error on either drops both connections.
pub async fn relay<C, U>(mut client: C, mut upstream: U)
where
    C: AsyncRead + AsyncWrite + Unpin,
    U: AsyncRead + AsyncWrite + Unpin,
{
    match tokio::io::copy_bidirectional(&mut client, &mut upstream).await {
        Ok((to_upstream, to_client)) => tracing::debug!(
            to_upstream_bytes = to_upstream,
            to_client_bytes = to_client,
            "websocket relay ended"
        ),
        Err(e) => tracing::debug!(err = %e, "websocket relay ended with an error"),
    }
}
