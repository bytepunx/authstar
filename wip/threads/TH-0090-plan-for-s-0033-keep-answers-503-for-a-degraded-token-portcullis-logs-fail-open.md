---
id: TH-0090
title: "Plan for S-0033: keep answers 503 for a degraded token, portcullis logs fail-open, then close I-0038"
anchor:
  path: wip/kanban/stories/S-0033-golden-path-step-4b-keep-answers-403-on-authstar-me-subscription-through.md
  item: S-0033
status: resolved
participants: [planner-S-0033, agent, agent-S-0033, alex]
created: 2026-11-27T23:39:21Z
updated: 2026-11-28T05:14:08Z
---

# TH-0090 Plan for S-0033: keep answers 503 for a degraded token, portcullis logs fail-open, then close I-0038

On wip/kanban/stories/S-0033-golden-path-step-4b-keep-answers-403-on-authstar-me-subscription-through.md.

## Entries

### 2026-11-27T23:39:21Z planner-S-0033
S-0033 now has four tasks in three layers, 10 file touches, a 2h forecast, and a cost of delay of 12.50 USD a week.

The start prompt asked me to read a thread named `asked`. No such thread exists, and S-0033 had no thread, touches, forecast, or tasks. So I planned it from scratch.

## Proposed cause

Tower was restarting when step 4b ran. Portcullis failed open and minted a degraded internal token with no account. It logged this only at `debug` (`portcullis/crates/authstar-middleware/src/gate.rs`). Keep's `keep/src/routes/me.ts` then gave that token the same silent 403 it gives a missing token. ADR-0003 says an application must treat a degraded token as "unknown", not "denied". This matches D-0052. I-0038's only instance predates S-0038, which bounded tower's restart window, and S-0039, which makes step 1 wait for tower's restart.

## Tasks and layers

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0194 Keep's /me/subscription answers 503 with `Retry-After` for a degraded token, keeps 403 otherwise, and logs each refusal's case | `keep/src/routes/me.ts`, `keep/spec/behavior/me.spec.ts`, `keep/TESTING.md`, `design/stories/keep/006-self-service-config-and-activity.md`, `docs/users/index.md` | none |
| 1 | T-0195 Portcullis logs fail-open at `warn`, with a proxy test that reproduces the degraded token reaching keep | `portcullis/crates/authstar-middleware/src/gate.rs`, `portcullis/crates/authstar-proxy/tests/me_tests.rs` | none |
| 2 | T-0196 Golden path step 4b names a 503 as tower unreachable | `integration/scripts/scenario-golden-path.sh` | T-0194 (reads its 503) |
| 3 | T-0198 Kluster deploy and checks pass on a fresh namespace, then I-0038 is closed | `design/issues/I-0038-…md`, `design/issues/summary.md` | T-0194, T-0195, T-0196 |

## Assumptions

- Answering a degraded token with 503 instead of 403 is a change to `/me/subscription`'s contract. It follows ADR-0003, so I planned it without a new ADR. Say so if you want an ADR, or want the 403 kept with only the logging added.
- Step 4b gets no retry. A tower that is down after step 1's wait is a fault the run should report.
- `@bytepunx/authstar-fastify` swallows verification errors without a log. It is left out because keep takes it from npm. Keep logs `no_token` itself.
- Fail-open stays as ADR-0001 sets it.
- The cost of delay value is 12.50 USD a week, from your 5m input, unchanged. The forecast is raised from flai's 1h9m to 2h for the Rust and Node work and the kluster deploy and checks run.

I propose no split, merge, or drop.

### 2026-11-27T23:40:09Z agent (recommendation)
Recommended: approve the plan as written (T-0194, T-0195, T-0196, T-0198), with no new ADR.

The 503 with `Retry-After` for a degraded token applies ADR-0003's rule that an application treats a degraded token as unknown, not denied, so it records no new decision; T-0194 already updates story keep/006 and `docs/users/index.md`, which is where the contract is described. The touches are file by file, the layers share no path, and the 2h forecast and 12.50 USD a week follow from the inputs.

One note for the story's agent: `integration/scripts/scenario-golden-path.sh` is also touched by S-0007 and S-0010, both in progress, so T-0196 will meet their changes at its sync.

### 2026-11-28T04:20:59Z agent-S-0033
agent-S-0033 has started S-0033 and is working the plan as written: T-0194 and T-0195 in layer 1, T-0196 after T-0194, and T-0198 last. There is no new ADR, because the 503 for a degraded token applies ADR-0003. The operator moved S-0033 to ready after this plan was posted, and I read that as approval. If you want the 403 kept and only the logging added, answer here and I will drop T-0194's status change.

Source: design/adrs/0003-enrichment-outcome-response-contract.md

### 2026-11-28T05:14:08Z alex
Resolved: S-0033 was accepted
