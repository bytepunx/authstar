---
id: T-0456
type: task
nature: remediation
title: Portcullis gives tower's identity resolution 15 s instead of 5 s, so a login survives a short Postgres stall in tower
status: done
parent: S-0106
owner: bytepunx
created: 2026-12-09T00:19:30Z
updated: 2026-12-09T01:04:42Z
transitions:
  - to: ready
    at: 2026-12-09T00:57:12Z
    by: agent-S-0106
  - to: in-progress
    at: 2026-12-09T00:57:12Z
    by: agent-S-0106
  - to: done
    at: 2026-12-09T01:04:42Z
    by: agent-S-0106
stream: S-0106
tags: [portcullis]
touches: [portcullis/crates/authstar-middleware/src/identities.rs, portcullis/crates/authstar-middleware/tests/integration_tests.rs, portcullis/TESTING.md, design/tech/tech-stack.md]
after: [T-0455]
usage:
  source: log
  seconds: 450
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 43
      output: 10132
      cache_read: 3376796
      cache_write: 46493
      cost: 1.2016
---
# T-0456 Portcullis gives tower's identity resolution 15 s instead of 5 s, so a login survives a short Postgres stall in tower

## Work

Portcullis gives `POST /identities/resolve` 5 s in all (`RESOLVE_TIMEOUT`) and answers the login 500 when tower is slower, as in I-0084, where the resolve finished late and step 3 found its account. A retry is not the fix: tower's resolve of a new identity is a find then a create (`tower/src/routes/identities.ts`), so two at once would make two accounts.

- In `portcullis/crates/authstar-middleware/src/identities.rs`, raise `RESOLVE_TIMEOUT` to 15 s, under the 30 s of `tower_http_client`, and keep no retry. Let a test give a shorter budget, so the over-budget test does not wait 15 s.
- In `portcullis/crates/authstar-middleware/tests/integration_tests.rs`, reproduce the cause with the mock tower: one that answers after 7 s gets a login through; one past the budget still gets 500.
- Update the resolve path in `portcullis/TESTING.md` and the bounds in `design/tech/tech-stack.md`, which says tower's 2 s and 4 s bounds sit under portcullis's 5 s.

It waits for T-0455 because both change `design/tech/tech-stack.md`.

## Done when

- The 7 s test fails on the old 5 s budget and passes on the new one.
- `flai test` on the paths it changed passes.

## Notes
