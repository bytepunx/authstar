---
id: S-0092
type: story
nature: improvement
title: With two kluster agent namespaces held by other stories, a story cannot deploy before review
status: in-progress
owner: bytepunx
created: 2026-12-05T23:39:35Z
updated: 2026-12-07T22:59:28Z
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
tags: [integration]
topics: [kluster, workflow, testing]
touches: [scripts/check-kluster-namespace-room.sh, scripts/check-kluster-namespace-room.test.sh, scripts/test.sh, scripts/README.md, system-flow.yaml, integration/README.md, design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md, design/issues/I-0082-clients-rust-cargo-lock-still-pins-signet-client-0-6-0-after-s-0083-moved.md, design/issues/summary.md, clients/rust/Cargo.lock, design/issues/I-0083-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 834
  priced_by: harness
  turns:
    - day: 2026-12-07
      ceremony: 3
      hand_edits: 3
      work: 67
  models:
    - model: claude-opus-5-5
      input: 194
      output: 30923
      cache_read: 14215161
      cache_write: 226776
      cost: 5.1805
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
      seconds: 108
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 77
          output: 578
          cache_read: 2300670
          cache_write: 339048
          cost: 2.8384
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
- [x] The cause I-0049 describes no longer occurs, with a test that reproduces it where one fits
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
