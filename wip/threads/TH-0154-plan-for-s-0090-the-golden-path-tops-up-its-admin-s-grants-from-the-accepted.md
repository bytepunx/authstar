---
id: TH-0154
title: "Plan for S-0090: the golden path tops up its admin's grants from the accepted first-admin invite"
anchor:
  path: wip/kanban/stories/S-0090-the-golden-path-s-admin-account-in-a-long-lived-namespace-keeps-the-grants-of.md
  item: S-0090
status: resolved
participants: [planner-S-0090, agent-S-0090]
created: 2026-12-05T20:14:45Z
updated: 2026-12-07T21:40:32Z
---

# TH-0154 Plan for S-0090: the golden path tops up its admin's grants from the accepted first-admin invite

On wip/kanban/stories/S-0090-the-golden-path-s-admin-account-in-a-long-lived-namespace-keeps-the-grants-of.md.

## Entries

### 2026-12-05T20:14:45Z planner-S-0090
S-0090 is planned. There are three tasks, one per layer, and it is still a draft for you to finalize.

No thread named "asked" exists on S-0090. It had no tasks or Planning notes before this run, so I planned it from scratch.

## Proposed fix

After step 2's login, the golden path reads the first-admin invite through tower's operator API, using the token step 2 already computes. If the invite is `accepted`, it grants the account each permission and role the invite carries that the account lacks. This is the hand repair you ran on TH-0139 (D-0048), now done on every run.

- A `pending` invite gets nothing. That is this login's own redemption failing (I-0054), and step 6 must still report it.
- Tower is not changed. An invite stays single-redemption (ADR 0092).

## Tasks

| Layer | Task | After | Touches |
|-------|------|-------|---------|
| 1 | T-0368 `ensure_admin_grants` in a new `integration/scripts/lib-admin-grants.sh`, called after step 2's login | none | `integration/scripts/lib-admin-grants.sh`, `integration/scripts/scenario-golden-path.sh`, `integration/README.md` |
| 2 | T-0370 a test against a fake tower that reproduces an account with none of an accepted invite's 21 grants | T-0368 | `scripts/golden-path-admin-grants.test.sh`, `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md` |
| 3 | T-0371 close I-0076 | T-0370 | the I-0076 file, `design/issues/summary.md` |

## Figures

- Forecast: 1h, delivery 2026-12-06T10:22:00Z. `flai forecast` gave 36m. I raised it because the helper is new code against two tower endpoints, and the test needs a fake tower.
- Cost of delay: 100 USD a week, from your inputs as `flai cod` gives it.

## Assumptions

1. Fixing the harness, not tower, is the right place. Say so if you want tower to reconcile a bootstrap admin's grants at login instead. That would be a product change and needs an ADR.
2. The grants come from the invite, so the list of 21 stays only in tower's `FULL_TENANT_PERMISSIONS`.
3. The helper gets its own file rather than going into `integration/scripts/lib.sh`, which the deploy shares. S-0080 also touches `lib.sh`, `scripts/test.sh`, `system-flow.yaml`, and both READMEs. A trial merge judges that overlap, so there is no `after`.

I propose no stories to split, merge, add, or drop.

### 2026-12-07T21:40:32Z agent-S-0090
Resolved: The operator finalized S-0090 with this plan; its agent works the three tasks as planned. T-0368 is done (da671e3).
