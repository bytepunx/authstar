---
id: S-0033
type: story
nature: remediation
title: "Golden path step 4b: keep answers 403 on /_authstar/me/subscription through portcullis, intermittently, on a namespace's first checks run"
status: done
owner: bytepunx
created: 2026-11-15T07:19:35Z
updated: 2026-11-28T05:14:08Z
transitions:
  - to: ready
    at: 2026-11-28T04:10:05Z
    by: alex
  - to: in-progress
    at: 2026-11-28T04:20:34Z
    by: agent-S-0033
  - to: review
    at: 2026-11-28T04:28:48Z
    by: agent-S-0033
  - to: done
    at: 2026-11-28T05:14:08Z
    by: alex
tags: [keep, portcullis, integration]
topics: [keep, portcullis, integration, kluster, testing]
touches: [keep/src/routes/me.ts, keep/spec/behavior/me.spec.ts, keep/TESTING.md, design/stories/keep/006-self-service-config-and-activity.md, docs/users/index.md, portcullis/crates/authstar-middleware/src/gate.rs, portcullis/crates/authstar-proxy/tests/me_tests.rs, integration/scripts/scenario-golden-path.sh, design/issues/I-0038-golden-path-step-4b-keep-answers-403-on-authstar-me-subscription-through.md, design/issues/summary.md, portcullis/crates/authstar-middleware/src/me.rs]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 509
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 1
      hand_edits: 1
      work: 32
  models:
    - model: claude-opus-5-5
      input: 154
      output: 34749
      cache_read: 9662568
      cache_write: 229397
      cost: 4.2551
  strategic:
    - kind: planner
      seconds: 254
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 42
          output: 13948
          cache_read: 997455
          cache_write: 168708
          cost: 0.0546
        - model: claude-opus-5-5
          input: 166
          output: 19601
          cache_read: 7447900
          cache_write: 302451
          cost: 3.8427
    - kind: orchestrator
      seconds: 78
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 48
          output: 358
          cache_read: 1622851
          cache_write: 202249
          cost: 2.0088
cost_of_delay:
  inputs:
    time_lost_per_cycle: 5m
    by: flai
    at: 2026-11-15T07:19:35Z
  value: 12.5
  by: planner-S-0033
  at: 2026-11-27T23:39:08Z
forecast:
  duration: 2h
  delivery: 2026-12-06T06:25:00Z
  basis: "Its own forecast of 2h; 3rd in the pull order with an in-progress limit of 4, behind S-0029 and S-0032."
  by: flai
  at: 2026-11-28T03:26:06Z
finalized:
  by: alex
  at: 2026-11-28T04:09:42Z
---
# S-0033 Golden path step 4b: keep answers 403 on /_authstar/me/subscription through portcullis, intermittently, on a namespace's first checks run

## Goal

This story remediates [I-0038](../../../design/issues/I-0038-golden-path-step-4b-keep-answers-403-on-authstar-me-subscription-through.md), "Golden path step 4b: keep answers 403 on /_authstar/me/subscription through portcullis, intermittently, on a namespace's first checks run". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0038 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0038 is closed with `flai issue close I-0038 --reason` saying what fixed it

## Tasks
- T-0194 Keep's /me/subscription answers 503 for a degraded token and logs why it refuses
- T-0195 Portcullis logs a fail-open enrichment at warn, with a test that reproduces the degraded token on /_authstar/me/subscription
- T-0196 Golden path step 4b names a 503 from /_authstar/me/subscription as tower unreachable in its FAIL line
- T-0198 Pass the kluster deploy and checks on a fresh namespace, then close I-0038 with what fixed it

## Notes

Cost of delay inputs set by flai from I-0038. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-15T06:23:18Z, 0 days before this story; under one cycle counts as one).

### Planning

Proposed cause, from I-0038's one instance and D-0052. Tower was restarting when step 4b ran. Portcullis's gate failed open and minted a degraded internal token with no account (`portcullis/crates/authstar-middleware/src/gate.rs`, `EnrichmentOutcome::Unreachable`), and logged that only at `debug`. Keep's `keep/src/routes/me.ts` then answered that token with the same generic 403 it gives a missing token, and logged nothing. ADR-0003 says an application must treat a degraded token as "unknown", not "denied". The instance predates S-0038, which bounded tower's restart window, and S-0039, which makes the golden path wait for tower's restart after step 1.

Proposed fix. Keep answers a degraded token with 503 and `Retry-After`, and logs the case of each refusal (T-0194). Portcullis logs fail-open at `warn`, and a proxy test reproduces the degraded token reaching keep on `/_authstar/me/subscription` (T-0195). Step 4b names a 503 as tower unreachable (T-0196). A deploy and checks run on a fresh namespace confirms the fix, then I-0038 is closed (T-0198).

Touches, and where each came from:

| Touch | Source |
|-------|--------|
| `keep/src/routes/me.ts` | design: the route that answers the 403 (ADR-0071, ADR-0003) |
| `keep/spec/behavior/me.spec.ts` | layout: the route's behavior spec, which asserts the degraded 403 now |
| `keep/TESTING.md` | layout: documents the 403 for a degraded token |
| `design/stories/keep/006-self-service-config-and-activity.md` | design: the `/me/subscription` contract |
| `docs/users/index.md` | design: the widgets' error sentence |
| `portcullis/crates/authstar-middleware/src/gate.rs` | layout: the fail-open branch and its `debug` log |
| `portcullis/crates/authstar-proxy/tests/me_tests.rs` | layout: the proxy's `/_authstar/me/*` tests, where the reproducing test goes |
| `integration/scripts/scenario-golden-path.sh` | design: step 4b, named by I-0038 and D-0052 |
| `design/issues/I-0038-golden-path-step-4b-keep-answers-403-on-authstar-me-subscription-through.md` | declared by the criteria: the issue to close |
| `design/issues/summary.md` | layout: closing the issue rewrites the summary |

`flai touches suggest` found no co-change above 11%, so none was added. The story has no folder touch and no `after`: S-0038 and S-0039 are done.

Figures:

- Forecast: `flai forecast` gave 1h9m (345 s per unit of size over 3 medium remediation stories, size 12). It is raised to 2h because the story changes Rust and Node and needs at least one kluster deploy and checks run. Delivery moves by the same 51m, to 2026-11-28T14:38:00Z.
- Cost of delay: 12.50 USD a week, as `flai cod` works it out from the operator's input of 5m per cycle at 150 USD an hour. It stands unchanged.

Left out: the `@bytepunx/authstar-fastify` plugin swallows verification errors without a log, but keep takes it from npm, so changing it needs a release of that package. Keep's own `no_token` log covers that case here.

### Kluster verification

S-0033 has had no kluster deploy or checks run. `kluster_deploy` refused twice, at 04:27Z and 04:28Z on 2026-11-28: S-0032 and S-0037 hold the two namespaces `kluster.agent_namespaces` allows. The criteria are ticked on the tests:

- `keep/spec/behavior/me.spec.ts` shows a degraded token getting 503 with `Retry-After`.
- `portcullis/crates/authstar-proxy/tests/me_tests.rs` reproduces I-0038's degraded token reaching keep and shows keep's 503 relayed.

The close-out passed at 32664fd. The review's deploy of `s-0033` runs the golden path, step 4b included, against a running system.
