---
id: D-0156
title: "Portcullis composes signet_client's watch_bundle, a debounce, and acquire_lock itself in authstar-config's client.rs, in place of signet_client::wait_for_restart, so each restart stage is logged and the watch races cancellation"
kind: decision
sources: [S-0083, T-0388]
topics: [portcullis, rust, signet, restart]
paths: [portcullis/crates/authstar-config/src/client.rs, portcullis/TESTING.md]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: [S-0118]
---

# D-0156 Portcullis composes signet_client's watch_bundle, a debounce, and acquire_lock itself in authstar-config's client.rs, in place of signet_client::wait_for_restart, so each restart stage is logged and the watch races cancellation

S-0083's T-0388 replaced portcullis's call of `signet_client::wait_for_restart` with its own composition in `portcullis/crates/authstar-config/src/client.rs`: it watches the bundle with signet-client's public `watch_bundle` in its own loop, debounces, then calls `signet_client::acquire_lock`. The file's header says it "behaves as `wait_for_restart` does, but logs each stage (the change notice, the end of the debounce, and every time the watch stream ends)".

S-0083's narrative under Decisions gives the reason: "T-0388 composes signet_client's public watch_bundle, a debounce, and acquire_lock in portcullis's client.rs, in place of wait_for_restart, so each stage can be logged. signet-client 0.6.0 logs nothing itself. A fix in signet-client or signet's server belongs to that project (D-0107)." Those stage logs are what let S-0083 tell a missed change notice from a lock wait, and find I-0078 (D-0145).

`portcullis/TESTING.md` adds a second reason: `watch_bundle`'s open blocks until the first change, since signet sends a server stream's headers only with its first message, and signet-client 0.6.0 does not race that open against cancellation; portcullis's own watch does.

So a story should not swap this composition back for `signet_client::wait_for_restart` without keeping both: the stage logs and the cancellation race. `acquire_lock` needs signet-client 0.7.2 or later (D-0145).

Source: S-0083 (`wip/archive/agents/S-0083.md` § Decisions), T-0388.
