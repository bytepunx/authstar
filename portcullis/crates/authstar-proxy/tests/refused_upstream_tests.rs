//! The refused-upstream helper's guarantee (I-0065): while its guard lives, its port cannot be
//! given to another bind, so no parallel test's server can answer on it, and a connect to it is
//! refused, which is what the unreachable-upstream tests rely on to get 502.

mod common;

use std::io::ErrorKind;

use tokio::net::TcpStream;

#[tokio::test]
async fn its_port_cannot_be_bound_again_while_the_guard_lives() {
    let upstream = common::refused_upstream();

    let err = std::net::TcpListener::bind(upstream.addr)
        .expect_err("a listener must not be given the held port");
    assert_eq!(err.kind(), ErrorKind::AddrInUse);
}

#[tokio::test]
async fn a_connect_to_it_is_refused() {
    let upstream = common::refused_upstream();

    let err = TcpStream::connect(upstream.addr)
        .await
        .expect_err("a connect to the held port must fail");
    assert_eq!(err.kind(), ErrorKind::ConnectionRefused);
}
