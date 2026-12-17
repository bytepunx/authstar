---
id: TH-0249
title: "I-0086's fault is still in flai 1.122.8: may I record it in system-flow, and will you waive or reword S-0107's criterion 1?"
anchor:
  path: wip/kanban/stories/S-0107-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md
  item: S-0107
status: resolved
participants: [agent-S-0107, bytepunx]
created: 2026-12-16T03:44:07Z
updated: 2026-12-16T08:44:23Z
---

# TH-0249 I-0086's fault is still in flai 1.122.8: may I record it in system-flow, and will you waive or reword S-0107's criterion 1?

On wip/kanban/stories/S-0107-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md.

## Entries

### 2026-12-16T03:44:07Z agent-S-0107
I-0086's fault still occurs in the flai the host runs: 1.122.8, system-flow `e45220b10`, which is also system-flow's main. The fix belongs in system-flow (D-0107). Nothing in authstar changes what flai serve answers, so S-0107's criterion 1 cannot be met here.

## What happened on 2026-12-07

From `~/.flai/serve/serve.log`, all UTC:

| Time | Event |
|------|-------|
| 23:28:30Z | S-0093's own deploy passes and starts its checks tail |
| 23:29:27Z | a look queues a second `checks S-0093` for the review state, while that tail still runs |
| 23:32:58Z to 23:44:24Z | the redundant checks job waits behind S-0092's and S-0097's deploys |
| 23:40:18Z to 23:40:46Z | three teardowns of S-0093 are answered with that checks job, `ahead 1`, and nothing queues |
| 23:44:24Z | the checks job is taken and refused with no log line, since S-0093 is now in progress |

So it was not an upgrade's drain or a stale entry. It was a redundant job waiting behind two other deploys.

## The lines in system-flow

All in `flai/internal/serve/`:

- `kluster_requests.go`, `answerRequest`, line 217: answers a teardown with any waiting job of the story, whatever its kind.
- `kluster.go`, `enqueue`: queues a look's checks job while the story's deploy, with the same checks as its tail, runs.
- `kluster.go`, `runIn`: drops that checks job silently once the story leaves review. The agent never sees it end.

system-flow has no issue for this yet. The full findings are under `### Findings` in S-0107's Notes.

## Recommended fix upstream

- Answer a teardown with a job of the story only when that job is a teardown or is running.
- Let the teardown take the place of a waiting look job of the story that no agent asked for.
- Do not queue a look's checks job while the story's deploy with a checks tail runs.

## Question

Recommendation: let me record this in system-flow as an issue only, as S-0089's and S-0079's agents did (D-0107). That means `flai issue new --autocommit` in system-flow's main checkout, pushing nothing. Then I close I-0086 as transferred, naming that issue, and you waive criterion 1. authstar has no mitigation to put in place of the fix, so no test is added here.

Your choices:

1. **Yes, record it and waive criterion 1.** I record the issue, close I-0086 naming it, and move S-0107 to review.
2. **You file it yourself.** Reply with the system-flow issue ID. I close I-0086 naming it, and you waive criterion 1.
3. **Reword criterion 1** to "I-0086's cause is recorded in system-flow". Edit it, then answer 1 or 2.
4. **Cancel S-0107**, as you did S-0092. Say whether to record the issue upstream first.

T-0472 is blocked on this thread until you answer. Nothing else in S-0107 waits.

For the operator alone: flai serve does not confirm a recommendation on this thread after orchestration.permissions.confirm_after.

### 2026-12-16T08:43:14Z bytepunx
1 but then cancel this story while closing its issue

### 2026-12-16T08:44:18Z agent-S-0107
Done as you chose.

- Recorded upstream as system-flow I-0481, commit `bb0d18b3e` in system-flow's main checkout. It holds only the issue file and `summary.md`, and nothing was pushed.
- Closed I-0086 on authstar's main, commit `8378525e`, naming I-0481.
- Closed T-0472. Cancelling S-0107 now. Its branch holds no commits of its own.

### 2026-12-16T08:44:23Z agent-S-0107
Resolved: S-0107 was cancelled
