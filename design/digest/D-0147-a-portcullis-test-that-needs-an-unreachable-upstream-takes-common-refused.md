---
id: D-0147
title: "A portcullis test that needs an unreachable upstream takes common::refused_upstream(), a bound socket that never listens, never a port it binds and frees: a parallel test's server can be given the freed port and answer 404 (I-0065, fixed by S-0085)"
kind: cause
sources: [I-0065, S-0085, I-0060]
topics: [testing, portcullis, rust]
paths: [portcullis/crates/authstar-proxy/tests/common/mod.rs, portcullis/crates/authstar-proxy/tests/refused_upstream_tests.rs, portcullis/crates/authstar-proxy/tests/websocket_tests.rs, portcullis/TESTING.md]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0147 A portcullis test that needs an unreachable upstream takes common::refused_upstream(), a bound socket that never listens, never a port it binds and frees: a parallel test's server can be given the freed port and answer 404 (I-0065, fixed by S-0085)

I-0065 (and its twin I-0060): `answers_502_when_the_upstream_is_unreachable` bound `127.0.0.1:0`, dropped the listener, and used the port as a closed upstream. The other tests bind `127.0.0.1:0` in parallel, so one could be given the freed port and answer the handshake with 404 where 502 was expected.

S-0085 fixed it with a shared helper, `common::refused_upstream()` in `portcullis/crates/authstar-proxy/tests/common/mod.rs`. `portcullis/TESTING.md` says: "The helper's socket is bound but never listens, so its port stays taken while the returned guard lives and a connect to it is refused at once, which the proxy answers with 502 rather than a 504 timeout." `answers_502_when_the_upstream_is_unreachable`, `upstream_unavailable_returns_502`, and `keep_unreachable_is_502` use it.

Two decisions from S-0085's narrative go with it:

- The helper's own test lives in a binary of its own, `tests/refused_upstream_tests.rs`, not in `tests/common/mod.rs`: "a test in the shared module would run once in every binary that includes it."
- `is_bad_gateway_when_keep_is_unreachable` in `me_tests.rs` uses the fixed port 9, "which no unprivileged test can bind, so it does not share I-0065's cause", and was left as it is.

I-0060 records the same failure and was still open when S-0085 was accepted; S-0082 is planned to confirm that S-0085's helper covers it and to close it.

Source: S-0085 (wip/archive/agents/S-0085.md, Decisions), I-0065, I-0060.
