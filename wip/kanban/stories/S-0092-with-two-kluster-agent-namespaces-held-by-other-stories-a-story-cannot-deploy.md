---
id: S-0092
type: story
nature: improvement
title: With two kluster agent namespaces held by other stories, a story cannot deploy before review
status: cancelled
owner: bytepunx
created: 2026-12-05T23:39:35Z
updated: 2026-12-08T23:38:04Z
transitions:
  - to: ready
    at: 2026-12-07T01:32:49Z
    by: alex
  - to: in-progress
    at: 2026-12-07T22:15:27Z
    by: agent-S-0092
  - to: review
    at: 2026-12-07T22:29:12Z
    by: agent-S-0092
  - to: in-progress
    at: 2026-12-07T22:57:38Z
    by: flai
  - to: review
    at: 2026-12-07T23:52:50Z
    by: agent-S-0092
  - to: in-progress
    at: 2026-12-08T00:01:12Z
    by: flai
  - to: review
    at: 2026-12-08T08:33:53Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-08T08:34:00Z
    by: flai
  - to: review
    at: 2026-12-08T08:42:41Z
    by: agent-S-0092
  - to: in-progress
    at: 2026-12-08T22:07:38Z
    by: bytepunx
  - to: cancelled
    at: 2026-12-08T23:38:04Z
    by: bytepunx
blocked:
  - from: 2026-12-08T00:02:12Z
    until: 2026-12-08T07:58:24Z
    reason: awaiting the operator on TH-0186
  - from: 2026-12-08T22:07:54Z
    until: 2026-12-08T23:38:04Z
    reason: "awaiting the operator on TH-0195: how criterion 1 is to be met, given I-0087"
tags: [integration]
topics: [kluster, workflow, testing]
touches: [scripts/check-kluster-namespace-room.sh, scripts/check-kluster-namespace-room.test.sh, scripts/test.sh, scripts/README.md, system-flow.yaml, integration/README.md, design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md, design/issues/I-0082-clients-rust-cargo-lock-still-pins-signet-client-0-6-0-after-s-0083-moved.md, design/issues/summary.md, clients/rust/Cargo.lock, design/issues/I-0083-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md, design/issues/I-0079-keep-crashes-on-an-unhandled-pg-error-event-and-its-first-request-after-a.md, design/issues/I-0087-a-story-sent-back-from-review-to-in-progress-counts-against-kluster-agent.md, design/issues/I-0088-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md, design/issues/I-0090-a-story-s-worktree-keeps-the-node-modules-it-installed-so-after-a-sync-brings.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 4750
  priced_by: harness
  turns:
    - day: 2026-12-07
      ceremony: 5
      hand_edits: 5
      work: 233
    - day: 2026-12-08
      ceremony: 1
      work: 31
  models:
    - model: claude-opus-5-5
      input: 614
      output: 83455
      cache_read: 76367989
      cache_write: 1129228
      cost: 25.883
  strategic:
    - kind: planner
      seconds: 35
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 82
          output: 4398
          cache_read: 4225077
          cache_write: 53338
          cost: 1.9692
    - kind: orchestrator
      seconds: 205
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 143
          output: 1038
          cache_read: 4329986
          cache_write: 688997
          cost: 5.3884
cost_of_delay:
  inputs:
    time_lost_per_cycle: 24m
    by: flai
    at: 2026-12-05T23:39:35Z
  value: 60
  by: planner-S-0092
  at: 2026-12-06T07:25:09Z
forecast:
  duration: 45m
  delivery: 2026-12-08T04:24:00Z
  basis: "Its own forecast of 45m; 1st in the pull order with an in-progress limit of 2, behind S-0083 and S-0090."
  by: flai
  at: 2026-12-07T21:49:14Z
finalized:
  by: alex
  at: 2026-12-07T01:32:49Z
---
# S-0092 With two kluster agent namespaces held by other stories, a story cannot deploy before review

## Goal

This story remediates [I-0049](../../../design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md), "With two kluster agent namespaces held by other stories, a story cannot deploy before review". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0049 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0049 is closed with `flai issue close I-0049 --reason` saying what fixed it

## Tasks
- T-0398 check-kluster-namespace-room.sh fails when the board's in-progress limit exceeds kluster.agent_namespaces, with a test reproducing I-0049
- T-0400 The scripts tier runs check-kluster-namespace-room.sh and its test, and scripts/README.md lists them
- T-0402 integration/README.md states that the in-progress limit stays at most kluster.agent_namespaces, and the check that holds it
- T-0406 Close I-0049 with the reason that the in-progress limit now stays within the namespace limit, after the story's namespace deploys
- T-0434 clients/rust/Cargo.lock takes signet-client 0.7.2, as portcullis's authstar-config asks since S-0083 (I-0082)

## Notes

Cost of delay inputs set by flai from I-0049. time_lost_per_cycle 24m: 13m per occurrence × 2 occurrences ÷ 1.1 cycles of 168h (first reported 2026-11-28T00:37:45Z, 8 days before this story).

### Planning

Proposed fix, from the instances. flai counts only stories in progress against `kluster.agent_namespaces` (2, flai's default; the manifest does not set it), as every refusal's reason says. All of I-0049's instances and every refusal `flai kluster deployments --json --with-limit` keeps (S-0053 to S-0063) date from 2026-11-28, while the board's in-progress limit was 4. Commit 5a31ee7b lowered it to 2 on 2026-11-29, and no deploy has been refused since. With the in-progress limit at most the namespace limit, a story in progress always finds a namespace free. The story keeps the two in step with a check, `scripts/check-kluster-namespace-room.sh`, that fails when the board's in-progress limit exceeds `kluster.agent_namespaces`. Its test reproduces I-0049's configuration of 2026-11-28 (4 against 2) as a failure. It documents the rule in `integration/README.md` and closes I-0049. Raising `kluster.agent_namespaces` instead is a host and resource change, the operator's alone, and would not stop a later raise of the in-progress limit bringing the fault back.

Touches:

| Path | Source | Why |
|------|--------|-----|
| `scripts/check-kluster-namespace-room.sh` | layout | the new check, beside `check-integration-tiers.sh`, the pattern it follows |
| `scripts/check-kluster-namespace-room.test.sh` | layout | its behaviour test, the test criterion 1 asks for |
| `scripts/test.sh` | layout | runs the check first and its test under `scripts`, as it does `check-integration-tiers.sh` |
| `scripts/README.md` | co-change | lists every script; changed with `check-integration-tiers.sh` in 10 of 63 commits |
| `system-flow.yaml` | co-change | the scripts tier's paths gain the two new scripts, written with `flai manifest set` by the story's agent (D-0139) |
| `integration/README.md` | design | its section "Story namespaces through flai's `kluster:` block" states the namespace rule |
| `design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md` | design | criterion 2 closes it |

The story declared no touches, and `flai touches suggest S-0092` needs a path to start from, so it was run from `scripts/check-integration-tiers.sh` and `integration/README.md`. Its other co-changes, the golden-path scenario and the harness configs, change with the harness, not with a check, and are left out. No folder touch. No `after`: the story reads no other open story's output.

Figures:

- Forecast 45m, up from flai's 17m. flai's figure is 107 s per unit of size over 13 done improvement stories, times size 9. The close-out (S-0080's took 6m45s) and the namespace deploy D-0057 requires before acceptance take about as long whatever the size, so they are added. The delivery moves by the same 28m.
- Cost of delay 60 USD a week, as `flai cod S-0092` works it out from the operator's input: 24m lost per 168h cycle at 150 USD an hour. It stands, though no refusal has occurred since 2026-11-29: it is what each week costs once the in-progress limit is raised past the namespace limit again, which the check is there to stop.

### Live check

T-0406 asked for s-0092's deploy with `kluster_deploy` at 2026-12-07T22:18:53Z while S-0090 was in progress and held s-0090. It was queued, not refused, and job S-0092-deploy-20261207T221853Z passed at d585e992 at 22:23:00Z. `flai kluster deployments` printed under its table:

```text
story namespaces live: 2 of 2, kluster.agent_namespaces (S-0090, S-0092); last refused: S-0063's deploy, asked by agent-S-0063 at 2026-11-28T22:55:36Z
```

`flai kluster deployments --json --with-limit` keeps 10 refusals, the latest at 2026-11-28T22:55:36Z: none since the in-progress limit went from 4 to 2.

T-0434 is outside the plan: `scripts/install.sh` in the worktree rewrote `clients/rust/Cargo.lock`, stale on main since S-0083, so the story commits the regenerated lock and closes I-0082, which it recorded. S-0090 commits the same two lines (MS-0173).
- 2026-12-07T22:57:38Z: moved to in-progress: flai serve's checks of S-0092 against its kluster namespace ended failed, at the check golden-path, at commit 33080a3bf7cd

### Sent back on TH-0182

- **I-0083.** flai serve's checks failed at dbb162ea and 33080a3b, on the second and third golden-path runs in s-0092. After step 6b rotates acme's identity-hash key, the next login makes a second admin account with no grants. I recorded this as I-0083; it is outside S-0092.
- **Fresh namespace.** A fresh s-0092 at d3f95453 passed the golden path, which resolved TH-0182.
- **I-0079.** After the sync onto S-0088, a fresh deploy at b3e941a6 failed 3 checks. keep's first request hung on Postgres until its deadline, so I bumped I-0079, also outside the story.
- **Refused redeploy.** I tore s-0092 down to deploy it fresh again. `kluster_deploy` then refused it at 23:47Z, because S-0093 and S-0097 held both namespaces. Both had been sent back from review into in-progress, which made 3 stories in progress against a limit of 2.

Criterion 1 is unticked for that reason. The configured cause of I-0049 is fixed, and `scripts/check-kluster-namespace-room.sh` holds it with a test that reproduces the 4-against-2 board. The refusal still occurs when a send-back from review puts more stories in progress than `kluster.agent_namespaces`. I recorded that as I-0087. Its fix belongs in flai, and this repository's check cannot see it.

The head has no deploy that passed its checks. The review's deploy checks it once a namespace is free. A fresh namespace avoids I-0083.
- 2026-12-08T00:01:12Z: moved to in-progress: flai serve's checks of S-0092 against its kluster namespace ended failed, at the check golden-path, at commit 9f423811f154
- 2026-12-08T08:34:00Z: moved to in-progress: state job S-0092-20261208T083359Z on entering review: the rebase stopped on conflicts in scripts/README.md, system-flow.yaml: the rebase of story/S-0092 onto main stopped on conflicts in scripts/README.md, system-flow.yaml, which flai aborted, so the branch is as it was; its output is in /home/alex/git/bytepunx/authstar/.flai-cache/verify/jobs/S-0092.state.log
- 2026-12-08T22:07:38Z: moved to in-progress: Missing criteria, block on really from operator
- 2026-12-08T23:38:04Z: moved to cancelled: Cancelled by the operator: the check guards only the configured in-progress limit, and the recurrence is flai's send-back path (system-flow I-0453). Its issue records are filed on main as I-0092 (was I-0083), I-0093 (was I-0088), and I-0094 (was I-0082, closed), and upstream as system-flow I-0453 (was I-0087) and I-0454 (was I-0090).
