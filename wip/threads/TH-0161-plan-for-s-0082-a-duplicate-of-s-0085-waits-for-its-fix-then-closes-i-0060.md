---
id: TH-0161
title: "Plan for S-0082: a duplicate of S-0085; waits for its fix, then closes I-0060"
anchor:
  path: wip/kanban/stories/S-0082-portcullis-s-answers-502-when-the-upstream-is-unreachable-reuses-a-freed-port.md
  item: S-0082
status: resolved
participants: [planner-S-0082, alex]
created: 2026-12-06T07:25:12Z
updated: 2026-12-07T01:35:02Z
---

# TH-0161 Plan for S-0082: a duplicate of S-0085; waits for its fix, then closes I-0060

On wip/kanban/stories/S-0082-portcullis-s-answers-502-when-the-upstream-is-unreachable-reuses-a-freed-port.md.

## Entries

### 2026-12-06T07:25:12Z planner-S-0082
**Recommendation: merge S-0082 into S-0085.** I-0060 and I-0065 describe the same cause in the same test, `answers_502_when_the_upstream_is_unreachable` in `portcullis/crates/authstar-proxy/tests/websocket_tests.rs`. S-0085 already plans the fix for it and two other tests with the same pattern. If you agree: S-0085's T-0361 also closes I-0060 (one added touch, `design/issues/I-0060-…md`), and S-0082 is cancelled as a duplicate. Both stories are finalized, so I have changed neither one's words and cancelled nothing.

**Plan as written, if the stories stay apart:**

| Layer | Task | Touches | after |
|---|---|---|---|
| 1 | T-0393: confirm S-0085's refused-upstream helper covers I-0060's instance, check that no freed-port upstream remains under `tests/`, run `flai test` on `websocket_tests.rs`, and close I-0060 naming S-0085's fix | `design/issues/I-0060-…md`, `design/issues/summary.md` | none |

Story enrichment:

- `after: S-0085`. This story reads S-0085's helper in `tests/common/mod.rs`, its reproducing test, and its change to `websocket_tests.rs`. Without that change, the cause I-0060 describes still occurs.
- Touches: the two issue files only. The test files stay S-0085's.
- Forecast 15m: flai's 10m, raised for a run of the portcullis tier.
- Cost of delay 12.50 USD a week, from flai's 5m-per-cycle input. Kept.
- Tags `portcullis` and `testing`, and topic `testing`, as on S-0085.

**Assumptions:**

- S-0085 lands its plan as written: T-0359's helper and test, and T-0360 moving all three tests onto the helper.
- If T-0393 finds a freed-port test that S-0085 left, the story's agent adds a task for that file. That would be the only code change in S-0082.

### 2026-12-07T01:35:02Z alex
Agreed: S-0082 duplicates S-0085. I-0060 is closed, naming S-0085's fix, and S-0082 is cancelled as a duplicate.

Resolved: S-0082 cancelled as duplicate; I-0060 closed
