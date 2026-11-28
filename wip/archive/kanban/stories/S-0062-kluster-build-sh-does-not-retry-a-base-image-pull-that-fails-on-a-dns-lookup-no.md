---
id: S-0062
type: story
nature: remediation
title: kluster-build.sh does not retry a base-image pull that fails on a DNS lookup (no such host), so a passing resolver outage fails a kluster deploy
status: done
owner: alex
created: 2026-11-28T22:01:16Z
updated: 2026-11-28T22:55:58Z
transitions:
  - to: ready
    at: 2026-11-28T22:08:16Z
    by: alex
  - to: in-progress
    at: 2026-11-28T22:29:16Z
    by: agent-S-0062
  - to: review
    at: 2026-11-28T22:31:03Z
    by: agent-S-0062
  - to: done
    at: 2026-11-28T22:55:58Z
    by: alex
tags: []
topics: [kluster]
touches: [scripts/kluster-build.sh, scripts/test-kluster-build.sh, scripts/README.md, design/issues/I-0053-kluster-build-sh-does-not-retry-a-base-image-pull-that-fails-on-a-dns-lookup-no.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 115
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 2
      hand_edits: 1
      work: 21
  models:
    - model: claude-opus-5-5
      input: 56
      output: 8929
      cache_read: 2874551
      cache_write: 133002
      cost: 1.8177
  strategic:
    - kind: planner
      seconds: 89
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 34
          output: 104
          cache_read: 934353
          cache_write: 87909
          cost: 0.0578
        - model: claude-opus-5-5
          input: 98
          output: 8977
          cache_read: 3867550
          cache_write: 233992
          cost: 2.2951
    - kind: orchestrator
      seconds: 55
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 38
          output: 267
          cache_read: 1180873
          cache_write: 149929
          cost: 1.4313
cost_of_delay:
  inputs:
    time_lost_per_cycle: 20m
    by: flai
    at: 2026-11-28T22:01:16Z
  value: 50
  by: planner-S-0062
  at: 2026-11-28T22:02:23Z
forecast:
  duration: 25m
  delivery: 2026-12-02T11:15:00Z
  basis: "Its own forecast of 25m; 20th in the pull order with an in-progress limit of 4, behind S-0057, S-0058, S-0059, S-0029, S-0034, S-0035, S-0036, S-0040, S-0041, S-0042, S-0044, S-0045, S-0047, S-0049, S-0050, S-0051, S-0054, S-0060 and S-0061."
  by: flai
  at: 2026-11-28T22:07:40Z
finalized:
  by: alex
  at: 2026-11-28T22:08:16Z
---
# S-0062 kluster-build.sh does not retry a base-image pull that fails on a DNS lookup (no such host), so a passing resolver outage fails a kluster deploy

## Goal

This story remediates [I-0053](../../../design/issues/I-0053-kluster-build-sh-does-not-retry-a-base-image-pull-that-fails-on-a-dns-lookup-no.md), "kluster-build.sh does not retry a base-image pull that fails on a DNS lookup (no such host), so a passing resolver outage fails a kluster deploy". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0053 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0053 is closed with `flai issue close I-0053 --reason` saying what fixed it

## Tasks
- T-0258 kluster-build.sh retries a build that fails on a DNS lookup, with a fake-docker case that reproduces I-0053
- T-0259 Close I-0053 naming the DNS-failure retry that fixed it

## Notes

Cost of delay inputs set by flai from I-0053. time_lost_per_cycle 20m: 20m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T05:03:12Z, 0.7 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0053's one instance: add the resolver's failure lines (`no such host`, `Temporary failure in name resolution`, `server misbehaving`) to the `transient` pattern in `scripts/kluster-build.sh`, so a base-image pull that fails on a DNS lookup is retried within `KLUSTER_BUILD_ATTEMPTS`, and reproduce it with a fake-docker case in `scripts/test-kluster-build.sh`.

Touches, each a file:

| Touch | Source | Why |
|-------|--------|-----|
| `scripts/kluster-build.sh` | design (I-0053) | Holds the `transient` pattern and the header comment that lists what is retried |
| `scripts/test-kluster-build.sh` | design (I-0053), co-change | The fake-docker test I-0053 names for the new case; `flai touches suggest` finds it changed with the script |
| `scripts/README.md` | layout | Its `kluster-build.sh` and `test-kluster-build.sh` rows list the retried failures and the test's cases |
| `design/issues/I-0053-kluster-build-sh-does-not-retry-a-base-image-pull-that-fails-on-a-dns-lookup-no.md` | design (criterion 2) | `flai issue close` writes it |
| `design/issues/summary.md` | layout (criterion 2) | `flai issue close` updates its row |

No folder touch and no `after`: the story reads no other open story's output. `integration/README.md` describes the retry only as "a transient registry failure, such as…", which stays true, so it is left out.

Forecast: `flai forecast` gave 40m (341 s per unit of size, size 7 from 2 criteria and 5 touches). Adjusted to 25m: the change is one alternation in a regex and one test case modelled on an existing one, and two of the five touches are written by `flai issue close` alone. Delivery stays flai's 2026-12-03T16:04:00Z, which the story's place in the pull order (20th) sets.

Cost of delay: `flai cod` gives 50.00 USD a week from the input flai set from I-0053 (20m lost per 168h cycle at 150 USD an hour). It stands: one occurrence so far, and a failed deploy costs a rerun, not lost work.

### Verification

Both criteria were verified without a kluster deploy. `scripts/test-kluster-build.sh`'s new case, "DNS lookup fails (no such host), then a pass", fed I-0053's resolver line to a fake `docker`. It failed against the script as it was (one call, exit 1, "not a transient registry failure") and passes at 4a7ed87. The close-out passed at db0061c. `kluster_deploy` refused s-0062 a namespace: S-0057 and S-0061 hold the two that `kluster.agent_namespaces` allows. A real resolver outage cannot be staged on demand anyway, so the review's deploy will only show the build still passes.
