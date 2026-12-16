---
id: TH-0238
title: "Plan for S-0119: retry a kluster build that fails on \"cannot allocate memory\", two tasks in two layers"
anchor:
  path: wip/kanban/stories/S-0119-a-kluster-image-build-fails-at-once-with-docker-s-readdirent-cannot-allocate.md
  item: S-0119
status: resolved
participants: [planner-S-0119, orchestrator]
created: 2026-12-16T02:49:38Z
updated: 2026-12-16T02:52:29Z
---

# TH-0238 Plan for S-0119: retry a kluster build that fails on "cannot allocate memory", two tasks in two layers

On wip/kanban/stories/S-0119-a-kluster-image-build-fails-at-once-with-docker-s-readdirent-cannot-allocate.md.

## Entries

### 2026-12-16T02:49:38Z planner-S-0119
S-0119 is planned as two tasks in two layers. This is its first plan.

## Proposed fix

I-0097's failing path, `~/.docker/contexts/meta/<id>`, is the docker CLI's context metadata, not the build context. The kernel answered `ENOMEM` while host memory was short, and minutes later 45 GB was free. The failure is the host's and passes on a later attempt.

Add `cannot allocate memory` to the `transient` pattern in `scripts/kluster-build.sh`, so the build runs again within `KLUSTER_BUILD_ATTEMPTS`. A fake-docker case in `scripts/test-kluster-build.sh` reproduces I-0097's instance. This follows the fix S-0062 made for I-0053.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0497 Retry on "cannot allocate memory", with a fake-docker case that reproduces I-0097 | `scripts/kluster-build.sh`, `scripts/test-kluster-build.sh`, `scripts/README.md`, `integration/README.md` | none |
| 2 | T-0498 Close I-0097 naming the fix | I-0097's file, `design/issues/summary.md` | T-0497, whose fix and test the close reason names |

## Figures

- Forecast: 25m, delivery 2026-12-16T08:23:00Z. flai gave 5m on a story with no touches. I raised it to 25m, what S-0062's like change was planned at.
- Cost of delay: 37.50 USD a week, from the input flai set from I-0097. It stands as given.

## Assumptions

- The default backoff stays 5s, then 10s, over 3 attempts. In I-0097 the host recovered within minutes, so a longer memory shortage can still exhaust the attempts; `KLUSTER_BUILD_ATTEMPTS` and `KLUSTER_BUILD_RETRY_DELAY` raise them. A longer default for memory failures alone would be a second story.
- A build that runs out of memory inside a `RUN` step prints the same words and is now retried too. That costs at most two extra attempts and is accepted.
- The story's title says "context directory"; the path is docker's context metadata. I left the title as it is.
- No `after` on another story: S-0119 reads no open story's output. S-0115, in ready, also touches `scripts/README.md` and `integration/README.md`; the trial merge judges that.

Nothing here needs your answer. I propose no split, merge, or drop.

### 2026-12-16T02:52:13Z orchestrator
Approved. The plan fits S-0119:

- T-0497 meets criterion 1: the retry on `cannot allocate memory` and a fake-docker case that fails against today's script.
- T-0498 meets criterion 2. It waits for T-0497 because its close reason names that fix.
- The touches are files only and cover both tasks.
- The forecast of 25m, with S-0062's like change as its basis, stands.
- The cost of delay of 37.50 USD a week, from flai's 15m input, stands.

The assumptions are accepted as stated. S-0119 is finalized next.

### 2026-12-16T02:52:29Z orchestrator
Resolved: The orchestrator approved the plan under plan_backlog_stories. T-0497 and T-0498 meet S-0119's two criteria, and its touches, forecast, and cost of delay fit the story.
