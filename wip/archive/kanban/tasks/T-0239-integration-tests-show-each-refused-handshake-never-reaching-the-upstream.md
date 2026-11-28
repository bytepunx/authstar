---
id: T-0239
type: task
nature: feature
title: Integration tests show each refused handshake never reaching the upstream
status: done
parent: S-0056
owner: bytepunx
created: 2026-11-28T04:46:46Z
updated: 2026-11-28T05:10:48Z
transitions:
  - to: ready
    at: 2026-11-28T05:06:28Z
    by: agent-S-0056
  - to: in-progress
    at: 2026-11-28T05:06:28Z
    by: agent-S-0056
  - to: done
    at: 2026-11-28T05:10:48Z
    by: agent-S-0056
stream: S-0056
tags: [portcullis, security]
touches: [portcullis/crates/authstar-middleware/tests/integration_tests.rs]
after: [T-0238]
usage:
  source: log
  seconds: 260
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 43
      output: 13004
      cache_read: 2987533
      cache_write: 69226
      cost: 1.3738
---
# T-0239 Integration tests show each refused handshake never reaching the upstream

## Work

In `authstar-middleware/tests/integration_tests.rs`, drive upgrade requests through the real CORS layer and gate, as the existing tests drive plain requests, against a `wiremock` upstream with an expectation of zero requests for each refused case: a foreign `Origin` (`403`), no session and no API key (`401`, the handshake not being a browser request by Story 014), an expired session, an invalid one, and an enrichment `Deny` (its status). Add the passing cases with an upstream that expects one request: a matching `Origin`, the application's own origin, and no `Origin` with an API key.

Waits for T-0238, whose origin check the `403` case tests.

## Done when

- Each refused case answers its status and the upstream's zero-request expectation holds; each passing case reaches the upstream once
- `cargo test --workspace` and `cargo clippy --workspace --all-targets -- -D warnings` pass in `portcullis/`

## Notes
