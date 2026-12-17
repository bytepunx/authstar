//! Thin wrapper over `signet-client`'s workload API, scoped to exactly what portcullis needs:
//! dial once over SPIFFE mTLS, fetch the single-scope bundle, and later wait for the
//! coordinated-restart handoff. See Story 001 and the `signet-client` crate's own README for the
//! protocol this implements.
//!
//! The restart wait is portcullis's own composition of signet's primitives rather than
//! `signet_client::wait_for_restart`: it watches the bundle with its own loop, debounces, then
//! calls `signet_client::acquire_lock`. It behaves as `wait_for_restart` does, but logs each
//! stage (each open of the watch stream, an event it ignores, the change notice, the end of the
//! debounce, the lock taken, and every time the watch stream ends), each with the namespace and
//! service, so a notice signet never delivered, one it delivered that was not a change, and a wait
//! in the restart-lock queue no longer look the same in portcullis's log (I-0061, S-0118). The
//! open of the watch stream is raced against cancellation too.
//!
//! The watch keeps the bundle's last revision, from the fetch and from every event, across
//! reopens. signet opens each stream with `EVENT_TYPE_CURRENT` and the revision as it is now, and
//! that event is a change when its revision differs from the last one seen (signet ADR-0006).
//! signet ends every workload connection at the client SVID's expiry (signet ADR-0004), so the
//! watch reopens about once an SVID lifetime, and a change made while it was closed, or between
//! the fetch and the first open (signet I-0048, I-0052), is acted on when it reopens. signet gave
//! its own clients this catch-up in S-0074; portcullis's own composition lacked it until S-0118,
//! and missed such a change until the next restart.
//!
//! `acquire_lock` needs signet-client 0.7.2 or later. 0.6.0 awaited the `AcquireRestartLock` call
//! before sending its first request, and signet sends no response headers until it reads that
//! request, so portcullis waited for the lock forever and never restarted (I-0061, I-0078).

use std::future::Future;
use std::time::Duration;

use signet_client::signet::v1::secrets_service_client::SecretsServiceClient;
use signet_client::signet::v1::watch_service_bundle_response::EventType;
use signet_client::signet::v1::{
    GetServiceBundleRequest, WatchServiceBundleRequest, WatchServiceBundleResponse,
};
use signet_client::{acquire_lock, dial_workload, ClientError, Lock, RestartError};
use tokio_util::sync::CancellationToken;
use tonic::codec::Streaming;
use tonic::transport::Channel;

use crate::bundle::Bundle;
use crate::env::BootstrapEnv;
use crate::secrets::{RawSecrets, SecretsError};
use crate::struct_json::struct_to_json;

/// First wait before reopening a bundle watch that ended; doubled on each further end.
const WATCH_BACKOFF_MIN: Duration = Duration::from_secs(1);
/// Longest wait before reopening a bundle watch that ended.
const WATCH_BACKOFF_MAX: Duration = Duration::from_secs(30);

#[derive(Debug, thiserror::Error)]
pub enum SignetError {
    #[error("dial signet workload endpoint: {0}")]
    Dial(#[source] ClientError),
    #[error("fetch service bundle: {0}")]
    Fetch(#[source] tonic::Status),
    #[error("bundle response had no `bundle` payload (config_version={0})")]
    EmptyBundle(i32),
    #[error("decode bundle secrets: {0}")]
    Secrets(#[from] SecretsError),
    #[error("parse bundle config: {0}")]
    ParseConfig(#[from] serde_json::Error),
    #[error(transparent)]
    Restart(#[from] RestartError),
}

/// The result of one `GetServiceBundle` call: the typed non-secret config, decoded secrets,
/// signet's own version counter for the config document (useful for startup logging — never for
/// deciding whether to refetch, that's what the restart-lock watch is for), and the bundle's
/// revision, which the watch starts from (signet ADR-0011).
pub struct FetchedBundle {
    pub config: Bundle,
    pub secrets: RawSecrets,
    pub config_version: i32,
    /// The bundle's revision as fetched: opaque, only equality means anything. Empty from a
    /// signet that predates it.
    pub revision: String,
}

/// A dialed connection to signet's workload-facing `SecretsService`, scoped to one
/// namespace/service pair (portcullis's own `ns/authstar/sa/portcullis`, or whatever
/// `SIGNET_NAMESPACE`/`SIGNET_SERVICE` resolve to).
pub struct SignetSource {
    client: SecretsServiceClient<Channel>,
    namespace: String,
    service: String,
}

impl SignetSource {
    /// Opens the SPIFFE mTLS connection to signet's workload listener. Does not fetch anything
    /// yet — call [`SignetSource::fetch`] next.
    pub async fn dial(env: &BootstrapEnv) -> Result<Self, SignetError> {
        let channel = dial_workload(&env.addr, &env.socket, &env.trust_domain)
            .await
            .map_err(SignetError::Dial)?;
        Ok(Self {
            client: SecretsServiceClient::new(channel),
            namespace: env.namespace.clone(),
            service: env.service.clone(),
        })
    }

    /// Fetches the current bundle for this source's namespace/service, decoding config and
    /// secrets into typed/decoded form. Safe to call more than once on the same source (though
    /// portcullis's own startup flow only calls it once — see `wait_for_restart` below for how
    /// changes are picked up).
    pub async fn fetch(&mut self) -> Result<FetchedBundle, SignetError> {
        let response = self
            .client
            .get_service_bundle(GetServiceBundleRequest {
                namespace: self.namespace.clone(),
                service: self.service.clone(),
            })
            .await
            .map_err(SignetError::Fetch)?
            .into_inner();

        let Some(raw_struct) = response.bundle else {
            return Err(SignetError::EmptyBundle(response.config_version));
        };

        let json = struct_to_json(&raw_struct);
        let secrets = RawSecrets::from_bundle_json(&json)?;
        let config: Bundle = serde_json::from_value(json)?;

        Ok(FetchedBundle {
            config,
            secrets,
            config_version: response.config_version,
            revision: response.revision,
        })
    }

    /// Blocks until signet reports a bundle change, the changes settle for `debounce`, AND this
    /// replica has acquired the fleet-wide restart lock. Consumes `self`, as
    /// `signet_client::acquire_lock` takes the gRPC client by value. It does *not* refetch the
    /// bundle; the caller's own graceful shutdown + process exit is what hands off to a fresh
    /// process that fetches anew.
    ///
    /// Fails with `RestartError::WatchStopped` when `cancel` fires before the first change, and
    /// with `RestartError::Cancelled` when it fires during the debounce.
    ///
    /// Its watch starts with no revision, so a change made before the watch first opens is not
    /// acted on: portcullis calls [`SignetSource::wait_for_restart_from`].
    pub async fn wait_for_restart(
        self,
        ttl: Duration,
        debounce: Duration,
        cancel: CancellationToken,
    ) -> Result<Lock, SignetError> {
        self.wait_for_restart_from(String::new(), ttl, debounce, cancel)
            .await
    }

    /// Like [`SignetSource::wait_for_restart`], with the watch started from `revision`, the
    /// revision of the bundle the caller fetched ([`FetchedBundle::revision`]): a change made
    /// after that fetch and before the watch's first open is acted on too (signet I-0052).
    pub async fn wait_for_restart_from(
        self,
        revision: String,
        ttl: Duration,
        debounce: Duration,
        cancel: CancellationToken,
    ) -> Result<Lock, SignetError> {
        let mut opener = GrpcWatchOpener {
            client: self.client.clone(),
            namespace: self.namespace.clone(),
            service: self.service.clone(),
        };
        wait_for_settled_change(
            &mut opener,
            &self.namespace,
            &self.service,
            revision,
            debounce,
            &cancel,
        )
        .await?;
        let lock = acquire_lock(
            self.client,
            self.namespace.clone(),
            self.service.clone(),
            ttl,
        )
        .await?;
        // Matches the golden path's `restart_lock_logged` (integration/scripts/lib.sh).
        tracing::info!(
            namespace = self.namespace,
            service = self.service,
            "signet restart lock acquired"
        );
        Ok(lock)
    }
}

/// One event on a `WatchServiceBundle` stream, with the bundle's revision where it has one.
#[derive(Debug, Clone, PartialEq, Eq)]
enum WatchEvent {
    /// `EVENT_TYPE_CHANGED`: the bundle changed. Always a change.
    Changed { revision: String },
    /// `EVENT_TYPE_CURRENT`: sent once, first, when a stream opens, with the bundle as it is
    /// now. A change only when its revision differs from the last one the watch saw.
    Current { revision: String },
    /// Any other event type, by its raw value; the watch logs it and ignores it.
    Other(i32),
}

impl WatchEvent {
    fn from_response(event_type: i32, revision: String) -> Self {
        if event_type == EventType::Changed as i32 {
            Self::Changed { revision }
        } else if event_type == EventType::Current as i32 {
            Self::Current { revision }
        } else {
            Self::Other(event_type)
        }
    }
}

/// One open `WatchServiceBundle` stream.
trait WatchStream: Send {
    /// The next event, `Ok(None)` when the stream ended cleanly, `Err` when it broke.
    fn recv(&mut self) -> impl Future<Output = Result<Option<WatchEvent>, String>> + Send;
}

/// Opens a `WatchServiceBundle` stream for one namespace/service.
trait WatchOpener: Send {
    type Stream: WatchStream;

    /// Opens a fresh stream, or says why it could not.
    fn open(&mut self) -> impl Future<Output = Result<Self::Stream, String>> + Send;
}

/// The live gRPC-backed [`WatchOpener`].
struct GrpcWatchOpener {
    client: SecretsServiceClient<Channel>,
    namespace: String,
    service: String,
}

impl WatchOpener for GrpcWatchOpener {
    type Stream = Streaming<WatchServiceBundleResponse>;

    async fn open(&mut self) -> Result<Self::Stream, String> {
        self.client
            .watch_service_bundle(WatchServiceBundleRequest {
                namespace: self.namespace.clone(),
                service: self.service.clone(),
            })
            .await
            .map(tonic::Response::into_inner)
            .map_err(|status| status.to_string())
    }
}

impl WatchStream for Streaming<WatchServiceBundleResponse> {
    async fn recv(&mut self) -> Result<Option<WatchEvent>, String> {
        self.message()
            .await
            .map(|event| event.map(|e| WatchEvent::from_response(e.event_type, e.revision)))
            .map_err(|status| status.to_string())
    }
}

/// Portcullis's bundle watch: keeps one stream open, reopening it with backoff whenever it
/// ends, and logging each open, each ignored event, and each end.
struct BundleWatch<'a, O: WatchOpener> {
    opener: &'a mut O,
    stream: Option<O::Stream>,
    backoff: Duration,
    /// Opens attempted so far, the current one included; the first is 1.
    attempt: u64,
    /// The last non-empty revision seen, from the fetch or any stream, kept across reopens.
    last_revision: String,
    namespace: &'a str,
    service: &'a str,
}

impl<'a, O: WatchOpener> BundleWatch<'a, O> {
    /// A watch that starts from `revision`, the revision of the bundle the caller fetched.
    fn new(opener: &'a mut O, namespace: &'a str, service: &'a str, revision: String) -> Self {
        Self {
            opener,
            stream: None,
            backoff: WATCH_BACKOFF_MIN,
            attempt: 0,
            last_revision: revision,
            namespace,
            service,
        }
    }

    /// Keeps `revision` as the last one seen, unless it is empty.
    fn remember(&mut self, revision: String) {
        if !revision.is_empty() {
            self.last_revision = revision;
        }
    }

    /// Waits for the next change notice. Returns `false` once `cancel` fires.
    async fn next_change(&mut self, cancel: &CancellationToken) -> bool {
        loop {
            let Some(stream) = self.stream.as_mut() else {
                self.attempt += 1;
                // signet sends a server stream's headers only with its first message, so the
                // open below may not answer until the first change (TESTING.md, Anomaly #2):
                // "opening" with no "opened" after it is an open still waiting on signet.
                tracing::info!(
                    namespace = self.namespace,
                    service = self.service,
                    attempt = self.attempt,
                    reopen = self.attempt > 1,
                    "signet bundle watch opening"
                );
                let opened = tokio::select! {
                    () = cancel.cancelled() => return false,
                    opened = self.opener.open() => opened,
                };
                match opened {
                    Ok(stream) => {
                        tracing::info!(
                            namespace = self.namespace,
                            service = self.service,
                            attempt = self.attempt,
                            reopen = self.attempt > 1,
                            "signet bundle watch opened"
                        );
                        self.stream = Some(stream);
                    }
                    Err(err) => {
                        if !self.ended_then_back_off(&err, cancel).await {
                            return false;
                        }
                    }
                }
                continue;
            };

            let received = tokio::select! {
                () = cancel.cancelled() => return false,
                received = stream.recv() => received,
            };
            match received {
                Ok(Some(WatchEvent::Changed { revision })) => {
                    self.backoff = WATCH_BACKOFF_MIN;
                    self.remember(revision);
                    return true;
                }
                Ok(Some(WatchEvent::Current { revision })) => {
                    self.backoff = WATCH_BACKOFF_MIN;
                    // The opening event is a change only when its revision differs from the last
                    // one seen, from the fetch or an earlier stream: a change made while no
                    // stream was open (signet ADR-0006). An empty revision on either side, from
                    // a signet that predates it, proves nothing.
                    if !self.last_revision.is_empty()
                        && !revision.is_empty()
                        && self.last_revision != revision
                    {
                        tracing::info!(
                            namespace = self.namespace,
                            service = self.service,
                            last_revision = self.last_revision.as_str(),
                            revision = revision.as_str(),
                            "signet bundle changed while the watch was closed"
                        );
                        self.remember(revision);
                        return true;
                    }
                    tracing::info!(
                        namespace = self.namespace,
                        service = self.service,
                        event_type = EventType::Current as i32,
                        revision = revision.as_str(),
                        "signet bundle watch ignored event"
                    );
                    self.remember(revision);
                }
                Ok(Some(WatchEvent::Other(event_type))) => {
                    self.backoff = WATCH_BACKOFF_MIN;
                    tracing::info!(
                        namespace = self.namespace,
                        service = self.service,
                        event_type,
                        "signet bundle watch ignored event"
                    );
                }
                Ok(None) => {
                    self.stream = None;
                    if !self.ended_then_back_off("stream ended", cancel).await {
                        return false;
                    }
                }
                Err(err) => {
                    self.stream = None;
                    if !self.ended_then_back_off(&err, cancel).await {
                        return false;
                    }
                }
            }
        }
    }

    /// Logs that the watch ended, then waits out the backoff and doubles it. Returns `false`
    /// when `cancel` fires during the wait.
    async fn ended_then_back_off(&mut self, err: &str, cancel: &CancellationToken) -> bool {
        tracing::warn!(
            namespace = self.namespace,
            service = self.service,
            err,
            backoff_ms = u64::try_from(self.backoff.as_millis()).unwrap_or(u64::MAX),
            "signet bundle watch ended"
        );
        let waited = tokio::select! {
            () = cancel.cancelled() => false,
            () = tokio::time::sleep(self.backoff) => true,
        };
        self.backoff = (self.backoff * 2).min(WATCH_BACKOFF_MAX);
        waited
    }
}

/// Waits for the first bundle change, then for the changes to settle: each further change
/// within `debounce` starts the debounce again. Zero `debounce` acts on the first change.
async fn wait_for_settled_change<O: WatchOpener>(
    opener: &mut O,
    namespace: &str,
    service: &str,
    revision: String,
    debounce: Duration,
    cancel: &CancellationToken,
) -> Result<(), RestartError> {
    let mut watch = BundleWatch::new(opener, namespace, service, revision);

    if !watch.next_change(cancel).await {
        return Err(RestartError::WatchStopped);
    }
    tracing::info!(namespace, service, "signet bundle change noticed");

    if !debounce.is_zero() {
        let sleep = tokio::time::sleep(debounce);
        tokio::pin!(sleep);
        loop {
            tokio::select! {
                changed = watch.next_change(cancel) => {
                    if !changed {
                        return Err(RestartError::Cancelled);
                    }
                    sleep.as_mut().reset(tokio::time::Instant::now() + debounce);
                }
                () = &mut sleep => break,
            }
        }
    }

    tracing::info!(namespace, service, "waiting for signet restart lock");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::VecDeque;
    use tokio::sync::mpsc;
    use tokio::time::Instant;

    const NS: &str = "authstar";
    const SVC: &str = "portcullis";
    const DEBOUNCE: Duration = Duration::from_secs(5);

    /// `EVENT_TYPE_CHANGED` with no revision, as a signet that predates the revision sends it.
    const CHANGED: WatchEvent = WatchEvent::Changed {
        revision: String::new(),
    };
    /// `EVENT_TYPE_UNSPECIFIED`, the one event type signet's proto has besides a change and the
    /// opening event.
    const UNSPECIFIED: WatchEvent = WatchEvent::Other(0);
    /// Longer than any wait a test expects a change within; time is paused, so it costs nothing.
    const NO_CHANGE_WITHIN: Duration = Duration::from_secs(600);

    /// `EVENT_TYPE_CURRENT`, the event a stream opens with, at `revision`.
    fn current(revision: &str) -> WatchEvent {
        WatchEvent::Current {
            revision: revision.to_string(),
        }
    }

    /// `EVENT_TYPE_CHANGED` at `revision`.
    fn changed(revision: &str) -> WatchEvent {
        WatchEvent::Changed {
            revision: revision.to_string(),
        }
    }

    /// Whether a watch started from `seed` reports a change within [`NO_CHANGE_WITHIN`], given
    /// streams that each send their events and then stay open.
    async fn reports_a_change(seed: &str, streams: Vec<Vec<WatchEvent>>) -> bool {
        let mut senders = Vec::new();
        let mut script = Vec::new();
        for events in streams {
            let (tx, stream) = fake_stream();
            for event in events {
                tx.send(Ok(event)).unwrap();
            }
            senders.push(tx);
            script.push(Ok(stream));
        }
        let mut opener = opener(script);
        let cancel = CancellationToken::new();
        let result = tokio::time::timeout(
            NO_CHANGE_WITHIN,
            wait_for_settled_change(&mut opener, NS, SVC, seed.to_string(), Duration::ZERO, &cancel),
        )
        .await;
        drop(senders);
        result.is_ok()
    }

    type FakeSender = mpsc::UnboundedSender<Result<WatchEvent, String>>;

    /// A scripted stream: each item sent is the next `recv`; dropping the sender ends it cleanly.
    struct FakeStream(mpsc::UnboundedReceiver<Result<WatchEvent, String>>);

    impl WatchStream for FakeStream {
        async fn recv(&mut self) -> Result<Option<WatchEvent>, String> {
            match self.0.recv().await {
                Some(Ok(event)) => Ok(Some(event)),
                Some(Err(err)) => Err(err),
                None => Ok(None),
            }
        }
    }

    fn fake_stream() -> (FakeSender, FakeStream) {
        let (tx, rx) = mpsc::unbounded_channel();
        (tx, FakeStream(rx))
    }

    /// Answers each open with the next scripted result; once they run out, every open hangs.
    #[derive(Default)]
    struct FakeOpener {
        script: VecDeque<Result<FakeStream, String>>,
        opens: usize,
    }

    impl WatchOpener for FakeOpener {
        type Stream = FakeStream;

        async fn open(&mut self) -> Result<FakeStream, String> {
            self.opens += 1;
            match self.script.pop_front() {
                Some(result) => result,
                None => std::future::pending().await,
            }
        }
    }

    fn opener(script: Vec<Result<FakeStream, String>>) -> FakeOpener {
        FakeOpener {
            script: script.into(),
            opens: 0,
        }
    }

    #[tokio::test(start_paused = true)]
    async fn settles_one_debounce_after_the_first_change() {
        let (tx, stream) = fake_stream();
        let mut opener = opener(vec![Ok(stream)]);
        tx.send(Ok(CHANGED)).unwrap();
        let cancel = CancellationToken::new();
        let start = Instant::now();

        wait_for_settled_change(&mut opener, NS, SVC, String::new(), DEBOUNCE, &cancel)
            .await
            .unwrap();

        assert_eq!(start.elapsed().as_secs(), 5);
        drop(tx);
    }

    #[tokio::test(start_paused = true)]
    async fn a_later_change_restarts_the_debounce() {
        let (tx, stream) = fake_stream();
        let mut opener = opener(vec![Ok(stream)]);
        tx.send(Ok(CHANGED)).unwrap();
        let feeder = tokio::spawn(async move {
            tokio::time::sleep(Duration::from_secs(3)).await;
            tx.send(Ok(CHANGED)).unwrap();
            tx
        });
        let cancel = CancellationToken::new();
        let start = Instant::now();

        wait_for_settled_change(&mut opener, NS, SVC, String::new(), DEBOUNCE, &cancel)
            .await
            .unwrap();

        assert_eq!(start.elapsed().as_secs(), 8, "3 s to the second change, then 5 s");
        drop(feeder.await.unwrap());
    }

    #[tokio::test(start_paused = true)]
    async fn an_event_that_is_not_a_change_is_ignored() {
        let (tx, stream) = fake_stream();
        let mut opener = opener(vec![Ok(stream)]);
        tx.send(Ok(UNSPECIFIED)).unwrap();
        let feeder = tokio::spawn(async move {
            tokio::time::sleep(Duration::from_secs(2)).await;
            tx.send(Ok(CHANGED)).unwrap();
            tx
        });
        let cancel = CancellationToken::new();
        let start = Instant::now();

        wait_for_settled_change(&mut opener, NS, SVC, String::new(), Duration::ZERO, &cancel)
            .await
            .unwrap();

        assert_eq!(start.elapsed().as_secs(), 2);
        drop(feeder.await.unwrap());
    }

    #[tokio::test(start_paused = true)]
    async fn cancel_during_the_debounce_is_cancelled() {
        let (tx, stream) = fake_stream();
        let mut opener = opener(vec![Ok(stream)]);
        tx.send(Ok(CHANGED)).unwrap();
        let cancel = CancellationToken::new();
        let canceller = cancel.clone();
        tokio::spawn(async move {
            tokio::time::sleep(Duration::from_secs(2)).await;
            canceller.cancel();
        });
        let start = Instant::now();

        let result = wait_for_settled_change(&mut opener, NS, SVC, String::new(), DEBOUNCE, &cancel).await;

        assert!(matches!(result, Err(RestartError::Cancelled)), "{result:?}");
        assert_eq!(start.elapsed().as_secs(), 2);
        drop(tx);
    }

    #[tokio::test(start_paused = true)]
    async fn cancel_during_a_hung_open_stops_the_watch() {
        let mut opener = FakeOpener::default();
        let cancel = CancellationToken::new();
        let canceller = cancel.clone();
        tokio::spawn(async move {
            tokio::time::sleep(Duration::from_secs(1)).await;
            canceller.cancel();
        });
        let start = Instant::now();

        let result = wait_for_settled_change(&mut opener, NS, SVC, String::new(), DEBOUNCE, &cancel).await;

        assert!(matches!(result, Err(RestartError::WatchStopped)), "{result:?}");
        assert_eq!(start.elapsed().as_secs(), 1);
        assert_eq!(opener.opens, 1);
    }

    #[tokio::test(start_paused = true)]
    async fn a_broken_stream_is_reopened_after_the_backoff() {
        let (broken_tx, broken) = fake_stream();
        broken_tx.send(Err("transport error".to_string())).unwrap();
        let (tx, stream) = fake_stream();
        tx.send(Ok(CHANGED)).unwrap();
        let mut opener = opener(vec![Ok(broken), Ok(stream)]);
        let cancel = CancellationToken::new();
        let start = Instant::now();

        wait_for_settled_change(&mut opener, NS, SVC, String::new(), Duration::ZERO, &cancel)
            .await
            .unwrap();

        assert_eq!(opener.opens, 2);
        assert_eq!(start.elapsed().as_secs(), 1, "one 1 s backoff");
        drop((broken_tx, tx));
    }

    #[tokio::test(start_paused = true)]
    async fn a_cleanly_ended_stream_is_reopened() {
        let (ended_tx, ended) = fake_stream();
        drop(ended_tx);
        let (tx, stream) = fake_stream();
        tx.send(Ok(CHANGED)).unwrap();
        let mut opener = opener(vec![Ok(ended), Ok(stream)]);
        let cancel = CancellationToken::new();

        wait_for_settled_change(&mut opener, NS, SVC, String::new(), Duration::ZERO, &cancel)
            .await
            .unwrap();

        assert_eq!(opener.opens, 2);
        drop(tx);
    }

    #[tokio::test(start_paused = true)]
    async fn failed_opens_back_off_doubling() {
        let (tx, stream) = fake_stream();
        tx.send(Ok(CHANGED)).unwrap();
        let mut opener = opener(vec![
            Err("unavailable".to_string()),
            Err("unavailable".to_string()),
            Ok(stream),
        ]);
        let cancel = CancellationToken::new();
        let start = Instant::now();

        wait_for_settled_change(&mut opener, NS, SVC, String::new(), Duration::ZERO, &cancel)
            .await
            .unwrap();

        assert_eq!(opener.opens, 3);
        assert_eq!(start.elapsed().as_secs(), 3, "1 s, then 2 s");
        drop(tx);
    }

    /// A minimal `tracing` subscriber that keeps each event as its message and fields, so the
    /// tests can read the watch's log lines without a capture crate.
    mod capture {
        use std::fmt;
        use std::sync::{Arc, Mutex};

        use tracing::field::{Field, Visit};
        use tracing::span::{Attributes, Id, Record};
        use tracing::{Event, Metadata, Subscriber};

        /// One captured event: its `message` and every other field, as `name=value` text.
        #[derive(Debug, Clone)]
        pub struct Line {
            pub message: String,
            pub fields: Vec<(String, String)>,
        }

        impl Line {
            pub fn field(&self, name: &str) -> Option<&str> {
                self.fields
                    .iter()
                    .find(|(n, _)| n == name)
                    .map(|(_, v)| v.as_str())
            }
        }

        #[derive(Clone, Default)]
        pub struct Capture(pub Arc<Mutex<Vec<Line>>>);

        impl Capture {
            pub fn lines(&self, message: &str) -> Vec<Line> {
                self.0
                    .lock()
                    .unwrap()
                    .iter()
                    .filter(|l| l.message == message)
                    .cloned()
                    .collect()
            }
        }

        struct Visitor<'a>(&'a mut Line);

        impl Visit for Visitor<'_> {
            fn record_str(&mut self, field: &Field, value: &str) {
                self.put(field, value.to_string());
            }

            fn record_debug(&mut self, field: &Field, value: &dyn fmt::Debug) {
                self.put(field, format!("{value:?}"));
            }
        }

        impl Visitor<'_> {
            fn put(&mut self, field: &Field, value: String) {
                if field.name() == "message" {
                    self.0.message = value;
                } else {
                    self.0.fields.push((field.name().to_string(), value));
                }
            }
        }

        impl Subscriber for Capture {
            fn enabled(&self, _: &Metadata<'_>) -> bool {
                true
            }

            fn new_span(&self, _: &Attributes<'_>) -> Id {
                Id::from_u64(1)
            }

            fn record(&self, _: &Id, _: &Record<'_>) {}

            fn record_follows_from(&self, _: &Id, _: &Id) {}

            fn event(&self, event: &Event<'_>) {
                let mut line = Line {
                    message: String::new(),
                    fields: Vec::new(),
                };
                event.record(&mut Visitor(&mut line));
                self.0.lock().unwrap().push(line);
            }

            fn enter(&self, _: &Id) {}

            fn exit(&self, _: &Id) {}
        }
    }

    #[tokio::test(start_paused = true)]
    async fn a_reopened_stream_logs_its_open_with_the_namespace_and_service() {
        let capture = capture::Capture::default();
        let _guard = tracing::subscriber::set_default(capture.clone());
        let (ended_tx, ended) = fake_stream();
        drop(ended_tx);
        let (tx, stream) = fake_stream();
        tx.send(Ok(CHANGED)).unwrap();
        let mut opener = opener(vec![Ok(ended), Ok(stream)]);
        let cancel = CancellationToken::new();

        wait_for_settled_change(&mut opener, NS, SVC, String::new(), Duration::ZERO, &cancel)
            .await
            .unwrap();

        for message in ["signet bundle watch opening", "signet bundle watch opened"] {
            let lines = capture.lines(message);
            assert_eq!(lines.len(), 2, "{message}: {lines:?}");
            for (line, (attempt, reopen)) in lines.iter().zip([("1", "false"), ("2", "true")]) {
                assert_eq!(line.field("namespace"), Some(NS), "{line:?}");
                assert_eq!(line.field("service"), Some(SVC), "{line:?}");
                assert_eq!(line.field("attempt"), Some(attempt), "{line:?}");
                assert_eq!(line.field("reopen"), Some(reopen), "{line:?}");
            }
        }
        assert_eq!(capture.lines("signet bundle watch ended").len(), 1);
        drop(tx);
    }

    #[tokio::test(start_paused = true)]
    async fn an_ignored_event_logs_its_type() {
        let capture = capture::Capture::default();
        let _guard = tracing::subscriber::set_default(capture.clone());
        let (tx, stream) = fake_stream();
        tx.send(Ok(UNSPECIFIED)).unwrap();
        tx.send(Ok(CHANGED)).unwrap();
        let mut opener = opener(vec![Ok(stream)]);
        let cancel = CancellationToken::new();

        wait_for_settled_change(&mut opener, NS, SVC, String::new(), Duration::ZERO, &cancel)
            .await
            .unwrap();

        let ignored = capture.lines("signet bundle watch ignored event");
        assert_eq!(ignored.len(), 1, "{ignored:?}");
        assert_eq!(ignored[0].field("event_type"), Some("0"));
        assert_eq!(ignored[0].field("namespace"), Some(NS));
        assert_eq!(ignored[0].field("service"), Some(SVC));
        assert_eq!(capture.lines("signet bundle change noticed").len(), 1);
        drop(tx);
    }

    #[test]
    fn event_types_are_read_with_their_revision() {
        assert_eq!(
            WatchEvent::from_response(EventType::Changed as i32, "r1".to_string()),
            changed("r1")
        );
        assert_eq!(
            WatchEvent::from_response(EventType::Current as i32, "r2".to_string()),
            current("r2")
        );
        assert_eq!(
            WatchEvent::from_response(EventType::Unspecified as i32, "r3".to_string()),
            WatchEvent::Other(0)
        );
    }

    /// signet ends every workload connection at the client SVID's expiry (signet ADR-0004), so
    /// the watch reconnects about once an SVID lifetime. A change made while it was closed is
    /// reported by the next stream's opening event, at another revision (signet ADR-0006).
    #[tokio::test(start_paused = true)]
    async fn a_change_made_while_the_watch_was_reconnecting_is_a_change() {
        let (first_tx, first) = fake_stream();
        first_tx.send(Ok(current("r1"))).unwrap();
        drop(first_tx);
        let (tx, second) = fake_stream();
        tx.send(Ok(current("r2"))).unwrap();
        let mut opener = opener(vec![Ok(first), Ok(second)]);
        let cancel = CancellationToken::new();

        let result = tokio::time::timeout(
            NO_CHANGE_WITHIN,
            wait_for_settled_change(&mut opener, NS, SVC, String::new(), Duration::ZERO, &cancel),
        )
        .await;

        assert!(matches!(result, Ok(Ok(()))), "{result:?}");
        assert_eq!(opener.opens, 2);
        drop(tx);
    }

    /// A change made after portcullis fetched its bundle and before its watch first opened
    /// (signet I-0052) is reported by the first stream's opening event.
    #[tokio::test(start_paused = true)]
    async fn a_change_between_the_fetch_and_the_first_open_is_a_change() {
        assert!(reports_a_change("r1", vec![vec![current("r2")]]).await);
    }

    #[tokio::test(start_paused = true)]
    async fn an_opening_event_at_the_same_or_an_unknown_revision_is_not_a_change() {
        assert!(
            !reports_a_change("r1", vec![vec![current("r1")]]).await,
            "the revision portcullis fetched"
        );
        assert!(
            !reports_a_change("", vec![vec![current("r2")]]).await,
            "no revision fetched, as from a signet that predates it"
        );
        assert!(
            !reports_a_change("r1", vec![vec![current("")]]).await,
            "no revision sent, as by a signet that predates it"
        );
    }

    #[tokio::test(start_paused = true)]
    async fn a_change_is_a_change_and_its_revision_is_the_last_seen() {
        let (first_tx, first) = fake_stream();
        first_tx.send(Ok(changed("r2"))).unwrap();
        drop(first_tx);
        let (tx, second) = fake_stream();
        tx.send(Ok(current("r2"))).unwrap();
        let mut opener = opener(vec![Ok(first), Ok(second)]);
        let cancel = CancellationToken::new();
        let mut watch = BundleWatch::new(&mut opener, NS, SVC, "r1".to_string());

        assert!(watch.next_change(&cancel).await, "CHANGED is a change");
        assert_eq!(watch.last_revision, "r2");
        // The reopened stream opens at r2, the change already reported: not a second change.
        let again = tokio::time::timeout(NO_CHANGE_WITHIN, watch.next_change(&cancel)).await;
        assert!(again.is_err(), "{again:?}");
        drop(tx);
    }

    #[tokio::test(start_paused = true)]
    async fn a_change_made_while_the_watch_was_closed_logs_both_revisions() {
        let capture = capture::Capture::default();
        let _guard = tracing::subscriber::set_default(capture.clone());

        assert!(reports_a_change("r1", vec![vec![current("r2")]]).await);

        let lines = capture.lines("signet bundle changed while the watch was closed");
        assert_eq!(lines.len(), 1, "{lines:?}");
        assert_eq!(lines[0].field("namespace"), Some(NS));
        assert_eq!(lines[0].field("service"), Some(SVC));
        assert_eq!(lines[0].field("last_revision"), Some("r1"));
        assert_eq!(lines[0].field("revision"), Some("r2"));
        assert!(capture.lines("signet bundle watch ignored event").is_empty());
        assert_eq!(capture.lines("signet bundle change noticed").len(), 1);
    }

    #[tokio::test(start_paused = true)]
    async fn an_opening_event_that_is_not_a_change_logs_its_revision() {
        let capture = capture::Capture::default();
        let _guard = tracing::subscriber::set_default(capture.clone());

        assert!(!reports_a_change("r1", vec![vec![current("r1")]]).await);

        let ignored = capture.lines("signet bundle watch ignored event");
        assert_eq!(ignored.len(), 1, "{ignored:?}");
        assert_eq!(ignored[0].field("event_type"), Some("2"));
        assert_eq!(ignored[0].field("revision"), Some("r1"));
    }
}
