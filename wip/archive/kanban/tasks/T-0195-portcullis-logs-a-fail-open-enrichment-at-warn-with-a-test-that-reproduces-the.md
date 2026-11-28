---
id: T-0195
type: task
nature: remediation
title: Portcullis logs a fail-open enrichment at warn, with a test that reproduces the degraded token on /_authstar/me/subscription
status: done
parent: S-0033
owner: bytepunx
created: 2026-11-27T23:38:17Z
updated: 2026-11-28T04:26:32Z
transitions:
  - to: ready
    at: 2026-11-28T04:21:04Z
    by: agent-S-0033
  - to: in-progress
    at: 2026-11-28T04:21:04Z
    by: agent-S-0033
  - to: done
    at: 2026-11-28T04:26:32Z
    by: agent-S-0033
stream: S-0033
tags: [portcullis]
touches: [portcullis/crates/authstar-middleware/src/gate.rs, portcullis/crates/authstar-proxy/tests/me_tests.rs, portcullis/crates/authstar-middleware/src/me.rs]
usage:
  source: log
  seconds: 328
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 48
      output: 10871
      cache_read: 3022746
      cache_write: 71762
      cost: 1.3311
---
# T-0195 Portcullis logs a fail-open enrichment at warn, with a test that reproduces the degraded token on /_authstar/me/subscription

## Work

When tower cannot be reached, the gate fails open and mints a degraded internal token (`portcullis/crates/authstar-middleware/src/gate.rs`, the `EnrichmentOutcome::Unreachable` arm). It logs this only at `debug`, so I-0038's instance had no line saying that tower was down.

- Raise that log line to `warn`, as the API-key path's unreachable branch already does. Keep its tenant, application, and error fields.
- Add a test to `portcullis/crates/authstar-proxy/tests/me_tests.rs` that reproduces I-0038: tower is unreachable, a session-authenticated `GET /_authstar/me/subscription` is forwarded to the fake keep with an internal token whose `enrichment_status` is `degraded` and which has no account, and portcullis relays keep's status unchanged, a 503 included.

Waits for no task. It shares no path with the keep task, so the two run together in the first layer.

## Done when

- The `Unreachable` arm logs at `warn`.
- The new test in `portcullis/crates/authstar-proxy/tests/me_tests.rs` passes. It shows the degraded token reaching keep and keep's 503 relayed.
- `flai test portcullis/crates/authstar-middleware/src/gate.rs portcullis/crates/authstar-proxy/tests/me_tests.rs` passes.

## Notes

Fail-open stays as ADR-0001 and ADR-0003 set it. This task changes only how loudly it is logged.
