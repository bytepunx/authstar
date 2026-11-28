//! WebSocket upgrade passthrough (Story 011a). portcullis does not speak the WebSocket
//! protocol: it forwards the handshake, and after the upstream's `101 Switching Protocols` it
//! copies raw bytes between the client's connection and the upstream's until either closes, or
//! until no byte has crossed either way for the application's `websocket.idleTimeout`. Auth is
//! checked once, at the handshake: an open connection outlives its tokens (ADR-0115).

use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;

use axum::body::Body;
use axum::http::{header, HeaderMap, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use hyper::upgrade::OnUpgrade;
use hyper_util::rt::TokioIo;
use tokio::io::{AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt};
use tokio::time::Instant;

/// How long the relay waits, once one side has ended its stream, for the other side to end its
/// own before it drops both connections. A WebSocket close is a handshake: the side that closes
/// first may end its stream before the other side's close frame has crossed back, so the
/// remaining direction gets this long to deliver it. A peer that never ends its side is cut off
/// when it runs out, so no half-open pair outlives it.
pub const HALF_CLOSE_GRACE: Duration = Duration::from_secs(5);

/// The most bytes read from one side before they are written to the other. A read hands on
/// whatever it got, so a WebSocket message is never held back waiting for the rest of it.
const RELAY_CHUNK: usize = 8 * 1024;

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
/// connections are relayed until either closes or neither sends a byte for `idle_timeout`; any
/// other answer is relayed as a plain response is.
pub async fn forward_upgrade(
    client: &reqwest::Client,
    client_upgrade: OnUpgrade,
    upstream_url: &str,
    headers: HeaderMap,
    timeout: Duration,
    idle_timeout: Duration,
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
        relay(client_io, upstream_io, idle_timeout).await;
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
/// directions and without framing, then drops both. When one side ends its stream, writing to
/// the other is shut down and the other direction has [`HALF_CLOSE_GRACE`] to end too; an error
/// in either direction ends both at once, and so does `idle_timeout` passing with no byte read
/// from either side. WebSocket pings and pongs are bytes like any other, so they keep a
/// connection open.
pub async fn relay<C, U>(client: C, upstream: U, idle_timeout: Duration)
where
    C: AsyncRead + AsyncWrite,
    U: AsyncRead + AsyncWrite,
{
    relay_with_grace(client, upstream, HALF_CLOSE_GRACE, idle_timeout).await;
}

/// How a relay ended.
enum RelayEnd {
    /// Both sides ended their streams.
    Closed,
    /// One side ended its stream and the other did not end its own within the grace.
    GraceExpired,
    /// No byte was read from either side for the idle timeout.
    IdleTimeout,
    /// A read or write on either side failed.
    Failed(std::io::Error),
}

impl RelayEnd {
    fn as_str(&self) -> &'static str {
        match self {
            RelayEnd::Closed => "closed",
            RelayEnd::GraceExpired => "grace_expired",
            RelayEnd::IdleTimeout => "idle_timeout",
            RelayEnd::Failed(_) => "error",
        }
    }
}

/// [`relay`] with the half-close grace given, so that tests need not wait out the real one.
async fn relay_with_grace<C, U>(client: C, upstream: U, grace: Duration, idle_timeout: Duration)
where
    C: AsyncRead + AsyncWrite,
    U: AsyncRead + AsyncWrite,
{
    let (mut client_read, mut client_write) = tokio::io::split(client);
    let (mut upstream_read, mut upstream_write) = tokio::io::split(upstream);
    let mut to_upstream_bytes = 0u64;
    let mut to_client_bytes = 0u64;
    let activity = Activity::new();

    let end = {
        let to_upstream = pump(
            &mut client_read,
            &mut upstream_write,
            &mut to_upstream_bytes,
            &activity,
        );
        let to_client = pump(
            &mut upstream_read,
            &mut client_write,
            &mut to_client_bytes,
            &activity,
        );
        let idle = activity.idle_for(idle_timeout);
        tokio::pin!(to_upstream, to_client, idle);

        let first = tokio::select! {
            r = &mut to_upstream => Some((r, true)),
            r = &mut to_client => Some((r, false)),
            () = &mut idle => None,
        };
        match first {
            None => RelayEnd::IdleTimeout,
            Some((Err(e), _)) => RelayEnd::Failed(e),
            Some((Ok(()), upstream_still_sending)) => {
                let rest = async {
                    if upstream_still_sending {
                        tokio::time::timeout(grace, &mut to_client).await
                    } else {
                        tokio::time::timeout(grace, &mut to_upstream).await
                    }
                };
                tokio::select! {
                    rest = rest => match rest {
                        Ok(Ok(())) => RelayEnd::Closed,
                        Ok(Err(e)) => RelayEnd::Failed(e),
                        Err(_) => RelayEnd::GraceExpired,
                    },
                    () = &mut idle => RelayEnd::IdleTimeout,
                }
            }
        }
    };

    match &end {
        RelayEnd::Failed(e) => tracing::debug!(
            ended = end.as_str(),
            to_upstream_bytes,
            to_client_bytes,
            err = %e,
            "websocket relay ended"
        ),
        RelayEnd::IdleTimeout => tracing::debug!(
            ended = end.as_str(),
            idle_timeout_secs = idle_timeout.as_secs_f64(),
            to_upstream_bytes,
            to_client_bytes,
            "websocket relay ended"
        ),
        _ => tracing::debug!(
            ended = end.as_str(),
            to_upstream_bytes,
            to_client_bytes,
            "websocket relay ended"
        ),
    }
    // The four halves drop here, which closes both connections.
}

/// When the relay last read a byte from either side, as nanoseconds since it started, shared by
/// its two directions and the idle watch, all polled on the relay's one task.
struct Activity {
    started: Instant,
    last_nanos: AtomicU64,
}

impl Activity {
    fn new() -> Self {
        Activity {
            started: Instant::now(),
            last_nanos: AtomicU64::new(0),
        }
    }

    /// Records that a byte was read just now, which pushes the idle deadline back.
    fn touch(&self) {
        let nanos = u64::try_from(self.started.elapsed().as_nanos()).unwrap_or(u64::MAX);
        self.last_nanos.store(nanos, Ordering::Relaxed);
    }

    /// Completes once `idle_timeout` has passed since the last byte read from either side.
    async fn idle_for(&self, idle_timeout: Duration) {
        loop {
            let last = self.started + Duration::from_nanos(self.last_nanos.load(Ordering::Relaxed));
            let deadline = last + idle_timeout;
            if Instant::now() >= deadline {
                return;
            }
            tokio::time::sleep_until(deadline).await;
        }
    }
}

/// Copies `reader` to `writer` a read at a time, counting into `copied`, recording each read in
/// `activity`, flushing each write so nothing waits in a buffer, and shuts down `writer` when
/// `reader` ends.
async fn pump<R, W>(
    reader: &mut R,
    writer: &mut W,
    copied: &mut u64,
    activity: &Activity,
) -> std::io::Result<()>
where
    R: AsyncRead + Unpin,
    W: AsyncWrite + Unpin,
{
    let mut buf = vec![0u8; RELAY_CHUNK];
    loop {
        let n = reader.read(&mut buf).await?;
        if n == 0 {
            writer.shutdown().await?;
            return Ok(());
        }
        activity.touch();
        writer.write_all(&buf[..n]).await?;
        writer.flush().await?;
        *copied += n as u64;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io;
    use std::pin::Pin;
    use std::task::{Context, Poll};
    use tokio::io::{duplex, DuplexStream, ReadBuf};

    /// An idle timeout no test reaches, for the tests about closing and errors.
    const NO_IDLE: Duration = Duration::from_secs(3600);

    /// A connection whose every read fails, as a reset one does.
    struct Reset;

    impl AsyncRead for Reset {
        fn poll_read(
            self: Pin<&mut Self>,
            _cx: &mut Context<'_>,
            _buf: &mut ReadBuf<'_>,
        ) -> Poll<io::Result<()>> {
            Poll::Ready(Err(io::ErrorKind::ConnectionReset.into()))
        }
    }

    impl AsyncWrite for Reset {
        fn poll_write(
            self: Pin<&mut Self>,
            _cx: &mut Context<'_>,
            buf: &[u8],
        ) -> Poll<io::Result<usize>> {
            Poll::Ready(Ok(buf.len()))
        }
        fn poll_flush(self: Pin<&mut Self>, _cx: &mut Context<'_>) -> Poll<io::Result<()>> {
            Poll::Ready(Ok(()))
        }
        fn poll_shutdown(self: Pin<&mut Self>, _cx: &mut Context<'_>) -> Poll<io::Result<()>> {
            Poll::Ready(Ok(()))
        }
    }

    /// Asserts that the relay has let go of `peer`'s other end: reads end and writes fail.
    async fn assert_released(peer: &mut DuplexStream) {
        let mut rest = Vec::new();
        peer.read_to_end(&mut rest).await.unwrap();
        assert!(
            peer.write_all(b"late").await.is_err(),
            "the relay still holds the connection"
        );
    }

    #[tokio::test]
    async fn the_reply_to_a_close_still_crosses_before_both_end() {
        let (relay_client, mut client) = duplex(64);
        let (relay_upstream, mut upstream) = duplex(64);
        let relay = tokio::spawn(relay_with_grace(
            relay_client,
            relay_upstream,
            Duration::from_secs(10),
            NO_IDLE,
        ));

        client.write_all(b"close").await.unwrap();
        client.shutdown().await.unwrap();
        let mut got = Vec::new();
        upstream.read_to_end(&mut got).await.unwrap();
        assert_eq!(got, b"close");

        upstream.write_all(b"close-reply").await.unwrap();
        upstream.shutdown().await.unwrap();
        let mut got = Vec::new();
        client.read_to_end(&mut got).await.unwrap();
        assert_eq!(got, b"close-reply");

        tokio::time::timeout(Duration::from_secs(1), relay)
            .await
            .expect("the relay ends once both sides have")
            .unwrap();
    }

    #[tokio::test]
    async fn a_side_that_never_ends_is_cut_off_after_the_grace() {
        let (relay_client, client) = duplex(64);
        let (relay_upstream, mut upstream) = duplex(64);
        let grace = Duration::from_millis(100);
        let relay = tokio::spawn(relay_with_grace(
            relay_client,
            relay_upstream,
            grace,
            NO_IDLE,
        ));

        drop(client);
        // The upstream holds its side open and never ends it.
        tokio::time::timeout(grace + Duration::from_secs(1), relay)
            .await
            .expect("the relay ends when the grace runs out")
            .unwrap();
        assert_released(&mut upstream).await;
    }

    #[tokio::test]
    async fn an_error_on_one_side_drops_the_other_at_once() {
        let (relay_upstream, mut upstream) = duplex(64);
        let relay = tokio::spawn(relay_with_grace(
            Reset,
            relay_upstream,
            Duration::from_secs(10),
            NO_IDLE,
        ));

        tokio::time::timeout(Duration::from_secs(1), relay)
            .await
            .expect("the relay ends without waiting for the grace")
            .unwrap();
        assert_released(&mut upstream).await;
    }

    #[tokio::test(start_paused = true)]
    async fn a_pair_that_sends_nothing_is_dropped_after_the_idle_timeout() {
        let (relay_client, mut client) = duplex(64);
        let (relay_upstream, mut upstream) = duplex(64);
        let idle = Duration::from_millis(200);
        let started = Instant::now();
        let relay = tokio::spawn(relay_with_grace(
            relay_client,
            relay_upstream,
            Duration::from_secs(10),
            idle,
        ));

        tokio::time::timeout(Duration::from_secs(2), relay)
            .await
            .expect("the relay ends when the idle timeout passes")
            .unwrap();
        assert!(started.elapsed() >= idle, "ended before the idle timeout");
        assert_released(&mut client).await;
        assert_released(&mut upstream).await;
    }

    #[tokio::test(start_paused = true)]
    async fn bytes_either_way_push_the_idle_timeout_back() {
        let (relay_client, mut client) = duplex(64);
        let (relay_upstream, mut upstream) = duplex(64);
        let idle = Duration::from_millis(300);
        let relay = tokio::spawn(relay_with_grace(
            relay_client,
            relay_upstream,
            Duration::from_secs(10),
            idle,
        ));

        let mut byte = [0u8; 1];
        // Four idle timeouts' worth of traffic, one way and then the other.
        for _ in 0..6 {
            tokio::time::sleep(Duration::from_millis(100)).await;
            client.write_all(b"c").await.unwrap();
            upstream.read_exact(&mut byte).await.unwrap();
        }
        for _ in 0..6 {
            tokio::time::sleep(Duration::from_millis(100)).await;
            upstream.write_all(b"u").await.unwrap();
            client.read_exact(&mut byte).await.unwrap();
        }
        assert!(!relay.is_finished(), "traffic did not keep the relay open");

        tokio::time::timeout(Duration::from_secs(2), relay)
            .await
            .expect("the relay ends once the traffic stops")
            .unwrap();
        assert_released(&mut client).await;
        assert_released(&mut upstream).await;
    }
}
