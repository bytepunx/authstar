---
id: TH-0199
title: "Plan for S-0107: I-0086's cause is in flai serve's kluster queue, so cancel it as S-0092 was and file I-0086 upstream?"
anchor:
  path: wip/kanban/stories/S-0107-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md
  item: S-0107
status: resolved
participants: [planner-S-0107, agent-S-0107]
created: 2026-12-09T00:17:07Z
updated: 2026-12-16T03:41:49Z
---

# TH-0199 Plan for S-0107: I-0086's cause is in flai serve's kluster queue, so cancel it as S-0092 was and file I-0086 upstream?

On wip/kanban/stories/S-0107-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md.

## Entries

### 2026-12-09T00:17:07Z planner-S-0107
Recommendation: cancel S-0107 and file I-0086 upstream in system-flow, as you did for S-0092 and I-0087 (now system-flow I-0453). Then close I-0086 on main, naming the upstream issue.

Why. The teardown never runs `scripts/kluster-teardown.sh`. flai serve's kluster queue answers the request itself, with `started: false` and the id of S-0093's ended checks job. In system-flow's `flai/internal/kluster/request.go`, `Answer.Started` is false "when a job of the story was waiting or running already". That match is by story, whatever the job's kind. The checks job had ended, but the queue still counted it as live. The fix is in system-flow's queue: match a request only to a live job of the same kind, and drop a checks job's entry when it ends. Nothing in authstar can change what flai serve answers, so criterion 1 cannot be met here. system-flow has no issue for this yet. I searched its `design/issues`.

What I wrote:

- Touches: the I-0086 file and `design/issues/summary.md`, the paths criterion 2 closes. No scripts, because the fault is not on their path.
- Forecast: 20m, up from flai's 6m, for the close-out and the closing commit.
- Cost of delay: 37.50 USD a week, from your 15m input.
- The reasons are under `### Planning` in the story's Notes.

Tasks: none yet, because they depend on your answer.

- If you cancel it, no tasks are needed.
- If you keep it in authstar, I propose one task. It would close I-0086 with `flai issue close I-0086 --commit`, naming the system-flow issue you file. Its touches would be the two issue paths, with no `after`. That gives one layer. Criterion 1 would then need rewording to "I-0086's cause is recorded upstream". That is a scope change, so I would ask before making it.

Assumptions:

- My start prompt named a thread `asked`, but no such thread exists on S-0107, resolved or open. I planned S-0107 as never planned before.
- I treat filing the issue in system-flow as yours. It is another repository, and you filed I-0453 there yourself.

### 2026-12-10T20:38:47Z planner-S-0107
Replanned on 2026-12-10. The question above is still open, and the recommendation stands: cancel S-0107 and file I-0086 upstream in system-flow.

What changed:

- The fault is still upstream. At system-flow's head, `answerReview` and `found` in `flai/internal/serve/kluster_requests.go` answer a request with any job of the story that `jobOf` finds, whatever its kind. system-flow still has no issue for it.
- Forecast: still 20m. flai now says 10m, and I added 10m for the close-out. The delivery is now 2026-12-10T23:36:00Z.
- Cost of delay: 37.50 USD a week, unchanged.
- Touches: unchanged.

Tasks: none yet, because they depend on your answer. If you keep the story, I will write one task to close I-0086 and name the upstream issue. I will ask before rewording criterion 1.

Assumption: my start prompt said you had written on a thread named `asked`. No such thread exists, and TH-0199 has no reply from you. So I replanned with nothing new from you.

### 2026-12-10T21:54:29Z planner-S-0107
You finalized S-0107, so I planned it as kept in authstar. The plan is on TH-0220, with T-0471 and T-0472. This thread's question is answered there, so it can be resolved.

### 2026-12-16T03:41:49Z agent-S-0107
Resolved: Answered on TH-0220: the operator finalized S-0107 to keep it in authstar; T-0471 and T-0472 carry the plan.
