//! The restart supervisor's rules (ADR-0121, ADR-0117), each tested three ways: the policy
//! alone, the loop over a fake launcher, and the `portcullis-supervisor` binary over real
//! `/bin/sh` children.

use std::collections::VecDeque;
use std::ffi::OsString;
use std::io;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use authstar_supervisor::{
    supervise, CommandLauncher, Decision, Launcher, RestartPolicy, Server, ServerExit,
    RESTART_EXIT_CODE, RESTART_LIMIT, RESTART_WINDOW,
};
use tokio::sync::{mpsc, Notify};

// ---- the policy ----

#[test]
fn a_restart_exit_starts_the_server_again() {
    let mut policy = RestartPolicy::default();
    assert_eq!(
        policy.on_exit(ServerExit::Code(RESTART_EXIT_CODE), Instant::now()),
        Decision::Restart
    );
}

#[test]
fn any_other_exit_code_ends_the_supervisor_with_it() {
    let mut policy = RestartPolicy::default();
    let now = Instant::now();
    assert_eq!(policy.on_exit(ServerExit::Code(0), now), Decision::Exit(0));
    assert_eq!(policy.on_exit(ServerExit::Code(1), now), Decision::Exit(1));
    assert_eq!(policy.on_exit(ServerExit::Code(3), now), Decision::Exit(3));
}

#[test]
fn a_signal_death_ends_the_supervisor_with_128_plus_the_signal() {
    let mut policy = RestartPolicy::default();
    assert_eq!(
        policy.on_exit(ServerExit::Signal(9), Instant::now()),
        Decision::Exit(137)
    );
}

#[test]
fn after_a_forwarded_signal_even_a_restart_exit_ends_the_supervisor() {
    let mut policy = RestartPolicy::default();
    policy.stop();
    assert_eq!(
        policy.on_exit(ServerExit::Code(RESTART_EXIT_CODE), Instant::now()),
        Decision::Exit(RESTART_EXIT_CODE)
    );
}

#[test]
fn more_than_the_limit_of_restarts_within_the_window_ends_the_supervisor_with_75() {
    let mut policy = RestartPolicy::default();
    let start = Instant::now();
    for i in 0..RESTART_LIMIT {
        let at = start + Duration::from_secs(i as u64);
        assert_eq!(
            policy.on_exit(ServerExit::Code(RESTART_EXIT_CODE), at),
            Decision::Restart,
            "restart {}",
            i + 1
        );
    }
    let at = start + Duration::from_secs(RESTART_LIMIT as u64);
    assert_eq!(
        policy.on_exit(ServerExit::Code(RESTART_EXIT_CODE), at),
        Decision::Exit(RESTART_EXIT_CODE)
    );
}

#[test]
fn restarts_older_than_the_window_no_longer_count() {
    let mut policy = RestartPolicy::default();
    let start = Instant::now();
    for _ in 0..RESTART_LIMIT {
        assert_eq!(
            policy.on_exit(ServerExit::Code(RESTART_EXIT_CODE), start),
            Decision::Restart
        );
    }
    assert_eq!(
        policy.on_exit(ServerExit::Code(RESTART_EXIT_CODE), start + RESTART_WINDOW),
        Decision::Restart
    );
    assert_eq!(policy.restarts_in_window(), 1);
}

// ---- the loop over a fake launcher ----

/// What a fake server does once started: end at once, or wait for a signal and end as given.
#[derive(Clone, Copy)]
enum Script {
    Exit(ServerExit),
    UntilSignal(ServerExit),
}

struct FakeServer {
    id: u32,
    script: Script,
    signalled: Arc<Notify>,
}

impl Server for FakeServer {
    fn id(&self) -> u32 {
        self.id
    }

    async fn wait(&mut self) -> ServerExit {
        match self.script {
            Script::Exit(exit) => exit,
            Script::UntilSignal(exit) => {
                self.signalled.notified().await;
                exit
            }
        }
    }
}

#[derive(Default)]
struct FakeLauncher {
    scripts: VecDeque<Script>,
    started: u32,
    signals: Arc<Mutex<Vec<(u32, i32)>>>,
    signalled: Arc<Notify>,
}

impl FakeLauncher {
    fn new(scripts: impl IntoIterator<Item = Script>) -> Self {
        Self {
            scripts: scripts.into_iter().collect(),
            ..Self::default()
        }
    }
}

impl Launcher for FakeLauncher {
    type Server = FakeServer;

    fn start(&mut self) -> io::Result<FakeServer> {
        let script = self
            .scripts
            .pop_front()
            .ok_or_else(|| io::Error::other("no more servers scripted"))?;
        self.started += 1;
        Ok(FakeServer {
            id: 100 + self.started,
            script,
            signalled: self.signalled.clone(),
        })
    }

    fn signal(&mut self, id: u32, signal: i32) {
        self.signals.lock().unwrap().push((id, signal));
        self.signalled.notify_one();
    }
}

fn no_signals() -> (mpsc::UnboundedSender<i32>, mpsc::UnboundedReceiver<i32>) {
    mpsc::unbounded_channel()
}

#[tokio::test]
async fn the_loop_starts_the_server_again_after_each_restart_exit_and_ends_with_its_next_code() {
    let mut launcher = FakeLauncher::new([
        Script::Exit(ServerExit::Code(RESTART_EXIT_CODE)),
        Script::Exit(ServerExit::Code(RESTART_EXIT_CODE)),
        Script::Exit(ServerExit::Code(3)),
    ]);
    let (_tx, mut rx) = no_signals();
    let code = supervise(&mut launcher, RestartPolicy::default(), &mut rx)
        .await
        .unwrap();
    assert_eq!(code, 3);
    assert_eq!(launcher.started, 3);
}

#[tokio::test]
async fn the_loop_ends_with_128_plus_the_signal_that_killed_the_server() {
    let mut launcher = FakeLauncher::new([Script::Exit(ServerExit::Signal(15))]);
    let (_tx, mut rx) = no_signals();
    let code = supervise(&mut launcher, RestartPolicy::default(), &mut rx)
        .await
        .unwrap();
    assert_eq!(code, 143);
    assert_eq!(launcher.started, 1);
}

#[tokio::test]
async fn the_loop_forwards_a_signal_to_the_running_server_and_does_not_start_it_again() {
    let mut launcher = FakeLauncher::new([
        Script::Exit(ServerExit::Code(RESTART_EXIT_CODE)),
        Script::UntilSignal(ServerExit::Code(RESTART_EXIT_CODE)),
        Script::Exit(ServerExit::Code(0)),
    ]);
    let signals = launcher.signals.clone();
    let (tx, mut rx) = no_signals();
    tx.send(15).unwrap();
    let code = supervise(&mut launcher, RestartPolicy::default(), &mut rx)
        .await
        .unwrap();
    assert_eq!(code, RESTART_EXIT_CODE);
    assert_eq!(launcher.started, 2, "the third server was never started");
    assert_eq!(*signals.lock().unwrap(), vec![(102, 15)]);
}

#[tokio::test]
async fn the_loop_ends_with_75_once_restarts_exceed_the_limit() {
    let mut launcher = FakeLauncher::new(std::iter::repeat_n(
        Script::Exit(ServerExit::Code(RESTART_EXIT_CODE)),
        10,
    ));
    let (_tx, mut rx) = no_signals();
    let code = supervise(
        &mut launcher,
        RestartPolicy::new(2, Duration::from_secs(60)),
        &mut rx,
    )
    .await
    .unwrap();
    assert_eq!(code, RESTART_EXIT_CODE);
    assert_eq!(launcher.started, 3, "the first start and two restarts");
}

#[tokio::test]
async fn the_loop_answers_a_failed_start_with_its_error() {
    let mut launcher = FakeLauncher::new([]);
    let (_tx, mut rx) = no_signals();
    let err = supervise(&mut launcher, RestartPolicy::default(), &mut rx)
        .await
        .unwrap_err();
    assert_eq!(err.to_string(), "no more servers scripted");
}

// ---- real processes ----

/// SIGTERM's number on Linux and macOS.
const SIGTERM: i32 = 15;

/// A file unique to this test, under the system's temporary folder, for a child's counter.
fn counter_file(name: &str) -> PathBuf {
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    std::env::temp_dir().join(format!(
        "authstar-supervisor-{name}-{}-{nanos}",
        std::process::id()
    ))
}

/// A `/bin/sh` script that exits 75 the first `restarts` times it runs and `code` after.
fn restarting_script(counter: &Path, restarts: u32, code: i32) -> Vec<OsString> {
    let script = format!(
        "n=$(cat '{c}' 2>/dev/null || echo 0); echo $((n+1)) > '{c}'; \
         [ \"$n\" -lt {restarts} ] && exit 75; exit {code}",
        c = counter.display()
    );
    vec!["-c".into(), script.into()]
}

#[tokio::test]
async fn a_real_child_that_exits_75_is_started_again() {
    let counter = counter_file("restart");
    let mut launcher = CommandLauncher::new("/bin/sh", restarting_script(&counter, 2, 4));
    let (_tx, mut rx) = no_signals();
    let code = supervise(&mut launcher, RestartPolicy::default(), &mut rx)
        .await
        .unwrap();
    let runs = std::fs::read_to_string(&counter).unwrap();
    std::fs::remove_file(&counter).ok();
    assert_eq!(code, 4);
    assert_eq!(runs.trim(), "3", "two restarts, then the exit with 4");
}

#[tokio::test]
async fn a_real_child_gets_the_forwarded_signal() {
    let mut launcher = CommandLauncher::new("/bin/sh", vec!["-c".into(), "exec sleep 30".into()]);
    let (tx, mut rx) = no_signals();
    tx.send(SIGTERM).unwrap();
    let started = Instant::now();
    let code = supervise(&mut launcher, RestartPolicy::default(), &mut rx)
        .await
        .unwrap();
    assert_eq!(code, 128 + SIGTERM);
    assert!(started.elapsed() < Duration::from_secs(10));
}

#[test]
fn the_binary_exits_with_the_servers_code_after_its_restarts() {
    let counter = counter_file("binary");
    let status = Command::new(env!("CARGO_BIN_EXE_portcullis-supervisor"))
        .arg("/bin/sh")
        .args(restarting_script(&counter, 1, 6))
        .status()
        .unwrap();
    let runs = std::fs::read_to_string(&counter).unwrap();
    std::fs::remove_file(&counter).ok();
    assert_eq!(status.code(), Some(6));
    assert_eq!(runs.trim(), "2");
}

#[test]
fn the_binary_exits_1_when_the_server_cannot_be_started() {
    let status = Command::new(env!("CARGO_BIN_EXE_portcullis-supervisor"))
        .arg("/nonexistent/portcullis")
        .status()
        .unwrap();
    assert_eq!(status.code(), Some(1));
}
