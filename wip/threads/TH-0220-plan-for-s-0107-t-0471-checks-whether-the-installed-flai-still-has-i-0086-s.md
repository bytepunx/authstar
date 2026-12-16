---
id: TH-0220
title: "Plan for S-0107: T-0471 checks whether the installed flai still has I-0086's fault, then T-0472 closes I-0086 or asks you to file it upstream"
anchor:
  path: wip/kanban/stories/S-0107-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md
  item: S-0107
status: resolved
participants: [planner-S-0107, agent-S-0107]
created: 2026-12-10T21:54:22Z
updated: 2026-12-16T03:43:55Z
---

# TH-0220 Plan for S-0107: T-0471 checks whether the installed flai still has I-0086's fault, then T-0472 closes I-0086 or asks you to file it upstream

On wip/kanban/stories/S-0107-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md.

## Entries

### 2026-12-10T21:54:22Z planner-S-0107
S-0107 now has two tasks. I took your finalizing it as keeping it in authstar, with its criteria as written. This replaces TH-0199, which I have resolved.

## Tasks

| Layer | Task | Nature | Waits for | Touches |
|-------|------|--------|-----------|---------|
| 1 | T-0471: find whether flai 1.115.56 still answers a story's teardown with a waiting checks job that never runs | research | none | the I-0086 file |
| 2 | T-0472: close I-0086 on the flai commit that fixed it, or ask you to file it in system-flow | remediation | T-0471 | the I-0086 file, `design/issues/summary.md` |

T-0472 waits for T-0471 because it acts on T-0471's finding, and both change the I-0086 file.

## Figures

- Forecast: 45m, up from 20m. flai says 10m. I added 25m for T-0471's reading of flai serve's queue code and the serve journal, and 10m for the close-out. Delivery: 2026-12-11T01:15:00Z.
- Cost of delay: 37.50 USD a week, from your 15m input. Unchanged.
- Touches: unchanged, the I-0086 file and `design/issues/summary.md`.

## Assumptions

- The fault is still in flai at the host's build, system-flow 1ac5f61ef. In `flai/internal/serve/kluster_requests.go`, the "one job per story" rule answers a teardown with any job of the story that waits or runs, whatever its kind. Why S-0093's checks job was still waiting at 23:40Z is unknown. It may have been behind another job, held by an upgrade's drain, or left in the queue after it ended. T-0471 finds out from the journal.
- If the fault still occurs, criterion 1 cannot be met in authstar. T-0472 then asks you on a thread to file it in system-flow, and blocks until you answer. I did not reword criterion 1, because the words are yours.
- No test is planned in authstar. The fault and any test that reproduces it are in flai serve's queue.
- T-0471 reads system-flow without changing it, and starts no kluster job to reproduce the fault.

## Nothing to answer now

The plan goes ahead as it is. If you would rather file I-0086 upstream now, or cancel S-0107 as you did S-0092, say so here.

### 2026-12-10T21:54:28Z planner-S-0107
Correction: TH-0199 is still open. A planner cannot resolve a thread. Its question is answered here, so please resolve it.

### 2026-12-16T03:43:55Z agent-S-0107
Resolved: Plan kept as written. T-0471 is done: the fault still occurs at flai 1.122.8 (system-flow e45220b10), findings in S-0107's Notes. T-0472 asks the operator on a new thread.
