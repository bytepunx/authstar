//! `portcullis-supervisor`: the portcullis image's entrypoint and the container's PID 1
//! (ADR-0121). It runs `/portcullis`, or the program and arguments its own arguments name, and
//! starts it again when it exits for a signet restart. SIGTERM and SIGINT go on to the server,
//! and the supervisor then exits with the server's code.

use std::ffi::OsString;

use authstar_supervisor::{supervise, CommandLauncher, RestartPolicy};
use tokio::signal::unix::{signal, SignalKind};
use tokio::sync::mpsc;

/// The server the supervisor runs when its arguments name none.
const DEFAULT_SERVER: &str = "/portcullis";

#[tokio::main(flavor = "current_thread")]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(tracing_subscriber::EnvFilter::from_default_env())
        .init();

    let mut args = std::env::args_os().skip(1);
    let program = args
        .next()
        .unwrap_or_else(|| OsString::from(DEFAULT_SERVER));
    let args: Vec<OsString> = args.collect();

    let (tx, mut rx) = mpsc::unbounded_channel();
    for (kind, number) in [
        (SignalKind::terminate(), libc::SIGTERM),
        (SignalKind::interrupt(), libc::SIGINT),
    ] {
        let mut stream = match signal(kind) {
            Ok(s) => s,
            Err(e) => {
                tracing::error!(error = %e, signal = number, "could not listen for a shutdown signal -- exiting");
                std::process::exit(1);
            }
        };
        let tx = tx.clone();
        tokio::spawn(async move {
            while stream.recv().await.is_some() {
                if tx.send(number).is_err() {
                    break;
                }
            }
        });
    }

    let mut launcher = CommandLauncher::new(program.clone(), args);
    match supervise(&mut launcher, RestartPolicy::default(), &mut rx).await {
        Ok(code) => std::process::exit(code),
        Err(e) => {
            tracing::error!(error = %e, server = %program.to_string_lossy(), "could not start the server -- exiting");
            std::process::exit(1);
        }
    }
}
