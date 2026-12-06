//! The restart supervisor portcullis's image runs as PID 1 (ADR-0121, refining ADR-0117).
//!
//! It runs the server as a child and starts it again at once when it exits with
//! [`RESTART_EXIT_CODE`], the exit of a signet-coordinated restart, so the container never
//! exits for one and the kubelet never backs off a second restart within minutes (I-0062).
//! Each restart is still a fresh process with a fresh bundle fetch (ADR-0004). Any other end
//! of the server ends the supervisor with the server's code, so a crash still reaches the
//! kubelet and its back-off.
//!
//! [`RestartPolicy`] holds the rules and decides without I/O; [`supervise`] drives a
//! [`Launcher`] by them; [`CommandLauncher`] is the real one, over `tokio::process`.

use std::collections::VecDeque;
use std::ffi::OsString;
use std::future::Future;
use std::io;
use std::os::unix::process::ExitStatusExt;
use std::time::{Duration, Instant};

use tokio::sync::mpsc;

/// The exit code of a restart-lock exit, which the supervisor answers by starting the server
/// again: EX_TEMPFAIL, which no other path of the server exits with.
pub const RESTART_EXIT_CODE: i32 = 75;

/// How many restarts the supervisor makes within [`RESTART_WINDOW`] before it exits and leaves a
/// restart loop to the kubelet's back-off.
pub const RESTART_LIMIT: usize = 5;

/// The window [`RESTART_LIMIT`] counts restarts over.
pub const RESTART_WINDOW: Duration = Duration::from_secs(60);

/// How the server child ended.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ServerExit {
    /// It exited with this code.
    Code(i32),
    /// This signal, by number, killed it.
    Signal(i32),
}

/// What the supervisor does once the server has ended.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Decision {
    /// Start the server again.
    Restart,
    /// End the supervisor, and with it the container, with this code.
    Exit(i32),
}

/// The supervisor's rules: when a server's end starts it again and when it ends the supervisor.
#[derive(Debug)]
pub struct RestartPolicy {
    limit: usize,
    window: Duration,
    restarts: VecDeque<Instant>,
    stopping: bool,
}

impl Default for RestartPolicy {
    fn default() -> Self {
        Self::new(RESTART_LIMIT, RESTART_WINDOW)
    }
}

impl RestartPolicy {
    /// A policy that allows `limit` restarts within any `window`.
    pub fn new(limit: usize, window: Duration) -> Self {
        Self {
            limit,
            window,
            restarts: VecDeque::new(),
            stopping: false,
        }
    }

    /// Records that a shutdown signal went on to the server, so that its next end ends the
    /// supervisor rather than starting it again.
    pub fn stop(&mut self) {
        self.stopping = true;
    }

    /// The restarts counted within the window as of the last decision.
    pub fn restarts_in_window(&self) -> usize {
        self.restarts.len()
    }

    /// Decides what follows the server's end at `now`.
    pub fn on_exit(&mut self, exit: ServerExit, now: Instant) -> Decision {
        match exit {
            ServerExit::Code(RESTART_EXIT_CODE) if !self.stopping => {
                while self
                    .restarts
                    .front()
                    .is_some_and(|at| now.duration_since(*at) >= self.window)
                {
                    self.restarts.pop_front();
                }
                if self.restarts.len() >= self.limit {
                    return Decision::Exit(RESTART_EXIT_CODE);
                }
                self.restarts.push_back(now);
                Decision::Restart
            }
            ServerExit::Code(code) => Decision::Exit(code),
            ServerExit::Signal(signal) => Decision::Exit(128 + signal),
        }
    }
}

/// A running server child.
pub trait Server {
    /// The child's process id, which [`Launcher::signal`] takes.
    fn id(&self) -> u32;
    /// Resolves once the child has ended, with how it ended.
    fn wait(&mut self) -> impl Future<Output = ServerExit>;
}

/// Starts server children and sends them signals.
pub trait Launcher {
    /// The child this launcher starts.
    type Server: Server;
    /// Starts a server child.
    fn start(&mut self) -> io::Result<Self::Server>;
    /// Sends the signal, by number, to the child with this id.
    fn signal(&mut self, id: u32, signal: i32);
}

/// Runs the server and starts it again by `policy` until it ends the supervisor, forwarding each
/// signal number that arrives on `signals` to the server. Returns the code the supervisor exits
/// with, or the error of a start that failed.
pub async fn supervise<L: Launcher>(
    launcher: &mut L,
    mut policy: RestartPolicy,
    signals: &mut mpsc::UnboundedReceiver<i32>,
) -> io::Result<i32> {
    let mut server = launcher.start()?;
    loop {
        let id = server.id();
        // Biased so that a server that has ended is answered before a signal that came with it.
        tokio::select! {
            biased;
            exit = server.wait() => {
                match policy.on_exit(exit, Instant::now()) {
                    Decision::Restart => {
                        tracing::info!(
                            restarts_in_window = policy.restarts_in_window(),
                            "server exited for a restart -- starting it again"
                        );
                        server = launcher.start()?;
                    }
                    Decision::Exit(code) => {
                        log_exit(exit, code, policy.restarts_in_window());
                        return Ok(code);
                    }
                }
            }
            Some(signal) = signals.recv() => {
                tracing::info!(signal, "forwarding a shutdown signal to the server");
                policy.stop();
                launcher.signal(id, signal);
            }
        }
    }
}

fn log_exit(exit: ServerExit, code: i32, restarts_in_window: usize) {
    match exit {
        ServerExit::Code(RESTART_EXIT_CODE) if code == RESTART_EXIT_CODE => {
            tracing::error!(
                restarts = restarts_in_window,
                "server restarted too often -- exiting for the kubelet to restart the container"
            )
        }
        _ if code == 0 => tracing::info!(?exit, exit_code = code, "server exited -- exiting"),
        _ => tracing::error!(?exit, exit_code = code, "server failed -- exiting"),
    }
}

/// Starts the server as a child process with the supervisor's stdio and environment.
#[derive(Debug, Clone)]
pub struct CommandLauncher {
    program: OsString,
    args: Vec<OsString>,
}

impl CommandLauncher {
    /// A launcher that runs `program` with `args`.
    pub fn new(program: impl Into<OsString>, args: Vec<OsString>) -> Self {
        Self {
            program: program.into(),
            args,
        }
    }
}

/// A server child started by [`CommandLauncher`].
#[derive(Debug)]
pub struct ProcessServer {
    child: tokio::process::Child,
    id: u32,
}

impl Server for ProcessServer {
    fn id(&self) -> u32 {
        self.id
    }

    async fn wait(&mut self) -> ServerExit {
        match self.child.wait().await {
            Ok(status) => match (status.code(), status.signal()) {
                (Some(code), _) => ServerExit::Code(code),
                (None, Some(signal)) => ServerExit::Signal(signal),
                (None, None) => ServerExit::Code(1),
            },
            Err(err) => {
                tracing::error!(error = %err, pid = self.id, "could not wait for the server");
                ServerExit::Code(1)
            }
        }
    }
}

impl Launcher for CommandLauncher {
    type Server = ProcessServer;

    fn start(&mut self) -> io::Result<ProcessServer> {
        let child = tokio::process::Command::new(&self.program)
            .args(&self.args)
            .spawn()?;
        let id = child
            .id()
            .ok_or_else(|| io::Error::other("the server exited before its id was read"))?;
        Ok(ProcessServer { child, id })
    }

    fn signal(&mut self, id: u32, signal: i32) {
        let Ok(pid) = libc::pid_t::try_from(id) else {
            return;
        };
        // SAFETY: kill(2) takes plain integers and touches no memory of this process; a pid that
        // has exited already only makes it fail with ESRCH.
        if unsafe { libc::kill(pid, signal) } != 0 {
            tracing::warn!(
                error = %io::Error::last_os_error(),
                pid,
                signal,
                "could not forward the signal to the server"
            );
        }
    }
}
