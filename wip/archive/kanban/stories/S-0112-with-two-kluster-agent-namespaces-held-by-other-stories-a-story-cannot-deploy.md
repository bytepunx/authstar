---
id: S-0112
type: story
nature: improvement
title: With two kluster agent namespaces held by other stories, a story cannot deploy before review
status: done
owner: bytepunx
created: 2026-12-09T01:07:18Z
updated: 2026-12-18T00:27:59Z
transitions:
  - to: ready
    at: 2026-12-16T06:12:21Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-17T04:51:34Z
    by: agent-S-0112
  - to: review
    at: 2026-12-17T09:12:01Z
    by: agent-S-0112
  - to: in-progress
    at: 2026-12-17T10:00:02Z
    by: flai
  - to: review
    at: 2026-12-17T21:21:26Z
    by: agent-S-0112
  - to: done
    at: 2026-12-18T00:27:59Z
    by: bytepunx
blocked:
  - from: 2026-12-17T04:54:21Z
    until: 2026-12-17T04:54:53Z
    reason: awaiting the operator on TH-0218
  - from: 2026-12-17T04:55:18Z
    until: 2026-12-17T09:10:01Z
    reason: awaiting the operator on TH-0270
  - from: 2026-12-17T10:01:49Z
    until: 2026-12-17T20:30:46Z
    reason: awaiting the operator on TH-0273
tags: []
topics: [kluster, workflow]
touches: [design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md, design/issues/summary.md, design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md, design/issues/I-0112-flai-check-finds-manifest-roles-outside-the-story-at-close-out.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1064
  priced_by: harness
  turns:
    - day: 2026-12-17
      ceremony: 6
      work: 70
  models:
    - model: claude-opus-5-5
      input: 172
      output: 33608
      cache_read: 15294067
      cache_write: 628499
      cost: 8.7597
  strategic:
    - kind: planner
      seconds: 30
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 39
          output: 6672
          cache_read: 1692610
          cache_write: 45733
          cost: 0.9909
    - kind: orchestrator
      seconds: 85
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 37
          output: 307
          cache_read: 994057
          cache_write: 232072
          cost: 1.3191
cost_of_delay:
  inputs:
    time_lost_per_cycle: 19m
    by: flai
    at: 2026-12-09T01:07:18Z
  value: 47.5
  by: planner-S-0112
  at: 2026-12-10T20:40:09Z
forecast:
  duration: 20m
  delivery: 2026-12-17T06:43:00Z
  basis: "Its own forecast of 20m; 1st in the pull order with an in-progress limit of 2, behind S-0109 and S-0111."
  by: flai
  at: 2026-12-17T03:26:57Z
finalized:
  by: bytepunx
  at: 2026-12-10T21:51:31Z
---
# S-0112 With two kluster agent namespaces held by other stories, a story cannot deploy before review

## Goal

This story remediates [I-0049](../../../design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md), "With two kluster agent namespaces held by other stories, a story cannot deploy before review". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0049 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0049 is closed with `flai issue close I-0049 --reason` saying what fixed it

## Tasks
- T-0468 Confirm the installed flai counts no namespace kept from review, and close I-0049 on system-flow S-0896's fix

## Notes

Cost of delay inputs set by flai from I-0049. time_lost_per_cycle 19m: 10m per occurrence × 3 occurrences ÷ 1.6 cycles of 168h (first reported 2026-11-28T00:37:45Z, 11 days before this story).

### Planning

Planned by planner-S-0112 on 2026-12-10.

Proposed fix: none in authstar. The cause is already fixed in flai.

- **The cause.** Each of I-0049's three instances came while more stories were in progress than `kluster.agent_namespaces` (2). The extras were stories that flai serve sent back from review, which ignores the in-progress limit. S-0099 and S-0100 were both sent back on 2026-12-09, and S-0106 was refused at 01:04Z. S-0092 found the same cause and was cancelled, and the operator filed it upstream as system-flow I-0453.
- **The fix.** system-flow S-0896 (accepted 2026-12-09T10:05Z) closed I-0453 under its ADR-0349. A namespace a story kept from review across a send-back no longer counts against `kluster.agent_namespaces`. Its test `TestStoriesSentBackFromReviewDoNotCountAgainstTheLimit` in `flai/internal/serve` reproduces the instance and fails without the fix.
- **The host.** The installed flai 1.115.54 (commit fb37bbcd8, built 2026-12-10T04:13Z) contains S-0896's commit 48c288375. `flai kluster deployments --json --with-limit` already answers the `kept` list ADR-0349 adds. The last refusal it records is 2026-12-09T19:01Z, before that build.
- **What stays.** A sent-back story that tears its namespace down and deploys again counts, by ADR-0349's design. So does one whose deploy in place an older flai wrote. D-0072's advice remains for that case. Revisiting it is the curator's job, not this story's.
- **The test.** The test that fits is the upstream one, so authstar adds none. Criterion 1 is met by the installed fix and that test, without rewording.

Touches:

| Path | Source | Why |
|------|--------|-----|
| `design/issues/I-0049-…-cannot-deploy.md` | design | criterion 2 closes it |
| `design/issues/summary.md` | design | `flai issue close` rewrites its row |

`flai touches suggest` listed nothing, because the story declared no touches. No script, doc, or manifest path changes, since the fault was never on an authstar path. No folder touch, and no `after`.

Figures:

- **Forecast.** 20m, up from flai's 5m. flai sizes the story at 2 criteria and 0 touches. The agent still runs the confirmation commands, closes the issue with a commit, and waits for the close-out. Delivery moves 15m later to match.
- **Cost of delay.** 47.50 USD a week, as `flai cod` works out from the 19m input at 150 USD an hour. Kept as computed. The fix is installed, but no send-back has yet run under it on this host to show the loss has stopped.

### Evidence (T-0468, 2026-12-17)

The host carries the fix:

| Check | Found |
|-------|-------|
| `flai version` | 1.127.1, commit 411d78eae, built 2026-12-17T04:23:03Z |
| Contains S-0896 | `git merge-base --is-ancestor 48c288375 411d78eae` in system-flow succeeds |
| Reproducing test | `TestStoriesSentBackFromReviewDoNotCountAgainstTheLimit`, `flai/internal/serve/kluster_requests_test.go` |
| `--json --with-limit` | answers `live`, `holding`, `kept`, `limit`, `refusals`; `kept` is `[]` today |

One refusal came after the fix. The host ran flai 1.122.7 then, per S-0117's Notes:

| When | Refused | Holders | Why they counted |
|------|---------|---------|------------------|
| 2026-12-16T03:26:00Z | S-0102 | S-0105, S-0117 | S-0105 was pulled within the limit. S-0117 was sent back at 03:06:04Z, tore its namespace down at 03:23:38Z, and asked for a fresh deploy at 03:24:50Z. |

S-0102 had been sent back at 03:20:09Z too, so three stories were in progress against a limit of 2. Both sent-back stories gave up their review namespaces on purpose. A redeploy in place is a namespace's second golden-path run, and I-0092 fails it (S-0117's and S-0102's narratives, D-0048). ADR-0349 §1 counts a namespace made again after a send-back. So the refusal is ADR-0349 working as designed. While I-0092 stands, though, the exemption never applies to a story sent back for a failed check, and I-0049's symptom still occurs. I-0049 is bumped with this instance (63b71efe).

### Outcome

On TH-0270 the operator chose to close I-0049 now (2026-12-17). I-0049 is closed on system-flow S-0896, ADR-0349, I-0453, and the upstream test, with flai 1.127.1 named. I-0092 is bumped with how it costs a sent-back story its namespace exemption, and S-0122 remediates it. Criterion 1 is met for I-0049's own cause, the flai count, and the remaining trigger is tracked under I-0092. No kluster deploy was run for this story: it changes only `design/issues` files, which no service or harness reads.
- 2026-12-17T10:00:02Z: moved to in-progress: flai serve's checks of S-0112 against its kluster namespace ended failed, at the check golden-path, at commit b9ca20c3f616
