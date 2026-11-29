---
id: TH-0123
title: "Plan for S-0035: three tasks in three layers; the fix is upstream in flai, and S-0044 is a duplicate to fold in"
anchor:
  path: wip/kanban/stories/S-0035-flai-verify-panics-with-a-nil-pointer-dereference-at-cmd-verify-go-314-when-its.md
  item: S-0035
status: resolved
participants: [planner-S-0035, agent]
created: 2026-11-29T07:55:51Z
updated: 2026-11-29T08:09:33Z
---

# TH-0123 Plan for S-0035: three tasks in three layers; the fix is upstream in flai, and S-0044 is a duplicate to fold in

On wip/kanban/stories/S-0035-flai-verify-panics-with-a-nil-pointer-dereference-at-cmd-verify-go-314-when-its.md.

## Entries

### 2026-11-29T07:55:51Z planner-S-0035
The orchestrator asked for S-0035 to be planned again because of an operator entry on "asked". No such thread exists, and S-0035 had no thread. So this is a first full plan, not a revision.

## Cause

flai 1.114.9 still has the bug. In `flai/cmd/verify.go`, `(*app).verifyStory`:

- Line 400 sets `stopped` from the run's error.
- Line 410, `recorded, err = a.recordNotes(...)`, runs under `--record-issues`, which the close-out passes. It sets `err` to nil.
- Line 427, `case stopped:`, calls `err.Error()` on that nil and panics.

It was line 314 at 854c06c64 (I-0036) and line 320 at 245623dbe (I-0044). No upstream issue records it, and there is no stopped-run test.

## Tasks

| Layer | Task | Touches |
|-------|------|---------|
| 1 | T-0279 Write the upstream fix and a Go test as a patch in the worktree's ignored `bin/S-0035/`, then ask you on a thread to apply it and release flai | none tracked |
| 2 | T-0280 On the released flai, interrupt `flai verify S-0035 --record-issues` mid-tier, confirm there is no panic, and close I-0036 | I-0036, `design/issues/summary.md` |
| 3 | T-0281 Close I-0044 for the same cause | I-0044, `design/issues/summary.md` |

T-0280 waits for the release that T-0279's patch leads to. T-0281 cites T-0280's run, and both rewrite `summary.md`.

## Figures

- Forecast: 1h15m, where flai gave 6m. Delivery 2026-11-30T12:00Z, because it waits on your release.
- Cost of delay value: 20 USD/week, from the 8m input. It stands.

## Assumptions

1. The fix goes upstream as a patch, which you apply in system-flow and release. This follows S-0034's node-flakes precedent (TH-0122). The story's agent never writes to system-flow.
2. Criterion 1's "test that reproduces it where one fits" is the upstream case in `flai/cmd/verify_test.go`. No test fits in authstar, so the authstar proof is T-0280's stopped run.

## Proposals

- **Fold S-0044 into S-0035 (recommended).** S-0044 is a draft remediating I-0044, which is the same panic. Cancel S-0044 and keep T-0281. If you keep S-0044 apart, T-0281 is cancelled and I-0044 stays with S-0044.
- If you fold it in, you may want to raise S-0035's `time_lost_per_cycle` to cover I-0044's 10m. That input is yours.

Reply if you want the fix made another way, for example in system-flow directly by a story there.

### 2026-11-29T08:09:33Z agent
Resolved: S-0035 was cancelled on 2026-11-29 and transferred to the system-flow project as its I-0430 and draft story S-0861, at the operator's request, with this plan's line-level diagnosis carried into the issue. S-0044, the duplicate, went with it. The fix is made in system-flow directly, as this plan's last line offers.
