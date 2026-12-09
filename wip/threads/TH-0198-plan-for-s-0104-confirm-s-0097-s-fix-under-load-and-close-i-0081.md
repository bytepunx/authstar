---
id: TH-0198
title: "Plan for S-0104: confirm S-0097's fix under load and close I-0081"
anchor:
  path: wip/kanban/stories/S-0104-tower-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md
  item: S-0104
status: open
participants: [planner-S-0104]
created: 2026-12-09T00:16:14Z
updated: 2026-12-09T00:16:14Z
---

# TH-0198 Plan for S-0104: confirm S-0097's fix under load and close I-0081

On wip/kanban/stories/S-0104-tower-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md.

## Entries

### 2026-12-09T00:16:14Z planner-S-0104
S-0104 is planned. The fix I-0081 needs is already on main, so the plan confirms it and closes the issue.

## Finding

- S-0097 put `tower/spec/behavior/slow-request-log.spec.ts` on vitest fake timers in commit 93784043 (2026-12-07T23:11:31Z). D-0149 records this.
- I-0081's only instance, S-0090's close-out at b82defc (2026-12-07T21:47:55Z), ran before that commit. No instance has been recorded since.

## Tasks and layers

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0436 Confirm under host load that the spec no longer logs a /fast request as slow | `tower/spec/behavior/slow-request-log.spec.ts` | none |
| 2 | T-0437 Close I-0081 naming S-0097's fix and the runs under load | `design/issues/I-0081-…md` | T-0436 |

T-0437 waits for T-0436 because its close reason cites what T-0436 found.

## Figures

- Forecast 20m, raised from flai's 6m. The work is repeated runs under load plus the close-out, and S-0097 itself took 31m.
- Cost of delay value 12.50 USD a week, as `flai cod` answers from flai's 5m-per-cycle input. I changed no inputs.
- Tags `tower` and `tests`, topic `testing`. No `after` on another story: S-0097 is done.

## Assumptions

- The spec changes only if a fast case still fails under load. Otherwise S-0104's branch changes only the issue file.
- `tower/src/lib/slow-request-log.ts` needs no change, as D-0149 records for both fixes.
- The real-clock and fake-clock `/loaded` cases S-0097 added are the test that reproduces the cause, which satisfies criterion 1.

## Proposal

S-0104 could be cancelled instead, with I-0081 closed directly on S-0097's fix. That would skip the confirmation under load. I recommend keeping S-0104 as planned. It is a small story, and the confirmation is the evidence criterion 1 asks for.
