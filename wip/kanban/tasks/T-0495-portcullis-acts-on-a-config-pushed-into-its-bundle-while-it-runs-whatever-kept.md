---
id: T-0495
type: task
nature: remediation
title: portcullis acts on a config pushed into its bundle while it runs, whatever kept its watch from seeing or applying BroadKeep's push
status: done
parent: S-0118
owner: bytepunx
created: 2026-12-16T02:43:52Z
updated: 2026-12-17T10:01:43Z
transitions:
  - to: ready
    at: 2026-12-17T09:51:31Z
    by: agent-S-0118
  - to: in-progress
    at: 2026-12-17T09:51:31Z
    by: agent-S-0118
  - to: done
    at: 2026-12-17T10:01:43Z
    by: agent-S-0118
stream: S-0118
tags: [portcullis, signet]
touches: [portcullis/crates/authstar-config/src/client.rs, portcullis/crates/authstar-proxy/src/main.rs, portcullis/crates/authstar-config/Cargo.toml, portcullis/Cargo.lock, portcullis/TESTING.md]
after: [T-0493, T-0494]
usage:
  source: log
  seconds: 612
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 63
      output: 17285
      cache_read: 6578740
      cache_write: 77331
      cost: 2.1596
---
# T-0495 portcullis acts on a config pushed into its bundle while it runs, whatever kept its watch from seeing or applying BroadKeep's push

## Work

Criterion 1. Find which of the two cases in S-0118's Notes happened, from T-0494's run and the lines T-0493 adds. Then fix that cause.

Check these suspects in this order:

1. The age of the SVID or the stream. BroadKeep's portcullis had run for 74 minutes. `design/system/overview.md`'s Service identity row says the Rust `signet-client` 0.7.2 backs its channel with a `spiffe::X509Source` that renews the SVID, so S-0099 left portcullis out. Test that claim: does a stream reopened on the startup `Channel` after the first SVID expires still handshake? To reproduce it in the harness, shorten the SVID TTL for the namespace or keep portcullis running past its first SVID. If it does not handshake, dial afresh for each watch and lock stream, as S-0099 did for the Node services.
2. A stream that stays open but stops delivering. Neither the backoff nor a reopen fires, because no error comes. If this is the cause, reopen the watch at an interval or on a keepalive timeout, and log each reopen.
3. The namespace or service. Check that what `signet bundle push --config-path` writes matches `SIGNET_NAMESPACE` and `SIGNET_SERVICE` in the chart's portcullis deployment.
4. The event type. Check that the push sends `EVENT_TYPE_CHANGED`, not a type the watch ignores.
5. The restart lock. Check whether the lock was held, or its wait hung after the debounce.

Write a failing unit test in `client.rs` with `FakeOpener` and `FakeStream` that reproduces the cause, then fix it. If the cause is in `signet-client` and a newer release fixes it, upgrade it in `crates/authstar-config/Cargo.toml` and `Cargo.lock`. If the cause is in signet itself, or in its CLI, the fix belongs to signet's project. Then stop, and ask on a thread on S-0118 whether to file it there and how S-0118 should end. Record the cause and the evidence in `portcullis/TESTING.md`.

Waits for T-0493, whose log lines name the cause, and for T-0494, whose step reproduces it. T-0493 also touches `client.rs`, `main.rs`, and `TESTING.md`.

## Done when

- The cause is named in `portcullis/TESTING.md`, with the log lines or the test that show it.
- A unit test fails without the fix and passes with it.
- T-0494's golden-path step passes in a `kluster_checks` run without a pod restart, and portcullis's `RESTARTS` count does not rise.
- `flai test` on the changed paths passes, clippy included.

## Notes
