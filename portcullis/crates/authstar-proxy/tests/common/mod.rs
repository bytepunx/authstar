//! Helpers shared by authstar-proxy's test binaries, each of which includes this module with
//! `mod common;`.

use std::net::SocketAddr;

use tokio::net::TcpSocket;

/// An upstream address that refuses every connection, and holds its port while it lives.
pub struct RefusedUpstream {
    /// The address to give the proxy as its upstream.
    pub addr: SocketAddr,
    _socket: TcpSocket,
}

/// Binds a loopback socket that never listens, so a connect to its address is refused.
///
/// A refusal, not a silent drop, is what makes the proxy answer 502 rather than time out with
/// 504, so the address must refuse at once. Binding and dropping a listener to free a port is not
/// enough: a parallel test, or wiremock's `MockServer`, can be given the freed port and answer
/// (I-0065). This socket keeps the port bound while the returned guard lives, and on Linux a
/// connect to a port that is bound but not listening gets `ECONNREFUSED`.
///
/// The socket deliberately leaves `SO_REUSEADDR` unset. std's and tokio's listeners set it, and
/// Linux lets two sockets that both set it and neither listens share a port, so a guard that set
/// it could still have its port given to another test's bind.
pub fn refused_upstream() -> RefusedUpstream {
    let socket = TcpSocket::new_v4().expect("create a loopback socket");
    socket
        .bind(SocketAddr::from(([127, 0, 0, 1], 0)))
        .expect("bind a loopback socket to an ephemeral port");
    let addr = socket.local_addr().expect("read the bound socket's address");
    RefusedUpstream { addr, _socket: socket }
}
