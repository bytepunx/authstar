---
id: D-0155
title: "Portcullis logs at info when RUST_LOG is unset, and RUST_LOG overrides it: before S-0083 it fell back to errors only, so the cluster showed no portcullis lifecycle line"
kind: decision
sources: [S-0083, T-0389]
topics: [portcullis, rust, signet, restart, kluster, integration]
paths: [portcullis/crates/authstar-proxy/src/main.rs, portcullis/TESTING.md, docs/operators/install.md]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0155 Portcullis logs at info when RUST_LOG is unset, and RUST_LOG overrides it: before S-0083 it fell back to errors only, so the cluster showed no portcullis lifecycle line

S-0083's T-0389 changed portcullis's tracing filter in `portcullis/crates/authstar-proxy/src/main.rs` (commit b82fd3a): `EnvFilter::try_from_default_env()`, falling back to `EnvFilter::new("info")`. Its code comment: "`RUST_LOG` overrides; without it, info. `from_default_env` alone falls back to error".

S-0083's narrative under Decisions: "T-0389 also made portcullis log at info when RUST_LOG is unset (main.rs, b82fd3a), and its touches were widened to main.rs. Without that, the live run showed no portcullis log line at all, and T-0388's stage logs could not be read." `portcullis/TESTING.md` § Anomaly #3 records the same.

So a story that reads portcullis's log on kluster, such as its `restart lock acquired` or `listening on` lines, needs no `RUST_LOG` setting on a branch that has S-0083. A story that sets `RUST_LOG` to a level above info hides those lines, which the golden path's restart waits read (D-0060).

Source: S-0083 (`wip/archive/agents/S-0083.md` § Decisions), T-0389.
