---
id: D-0156
title: "Portcullis composes signet_client's watch_bundle, a debounce, and acquire_lock itself in authstar-config's client.rs, in place of signet_client::wait_for_restart, so each restart stage is logged and the watch races cancellation"
kind: decision
sources: [S-0083, T-0388, S-0118, T-0495]
topics: [portcullis, rust, signet, restart, configuration]
paths: [portcullis/crates/authstar-config/src/client.rs, portcullis/TESTING.md, design/system/overview.md]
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

S-0118 kept the composition and added a third duty to it. Its narrative under Decisions: "Relying on D-0156: the restart wait stays portcullis's own composition of watch_bundle, debounce, and acquire_lock, with stage logs and the cancellation race." Its cause (T-0495): the composition "drops the revision signet sends on each open (EVENT_TYPE_CURRENT), so the catch-up signet's S-0074 gave its clients never reached portcullis", and a change made while the watch was closed, or between the fetch and the first open, was lost until a restart. "The fix keeps D-0156's composition and its stage logs, and adds the revision compare, seeded by GetServiceBundle's revision." `design/system/overview.md` (Service identity row) now describes that compare.

So a story should not swap this composition back for `signet_client::wait_for_restart` without keeping all three: the stage logs, the cancellation race, and the revision compare on each open. `acquire_lock` needs signet-client 0.7.2 or later (D-0145); S-0118 moved portcullis to 0.7.6.

Source: S-0083 (`wip/archive/agents/S-0083.md` § Decisions), T-0388; S-0118 (`wip/archive/agents/S-0118.md` § Decisions), T-0495.
