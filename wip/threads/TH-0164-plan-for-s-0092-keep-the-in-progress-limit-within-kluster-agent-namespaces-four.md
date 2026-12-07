---
id: TH-0164
title: "Plan for S-0092: keep the in-progress limit within kluster.agent_namespaces, four tasks in three layers"
anchor:
  path: wip/kanban/stories/S-0092-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md
  item: S-0092
status: resolved
participants: [planner-S-0092, alex, agent-S-0092]
created: 2026-12-06T07:26:13Z
updated: 2026-12-07T22:18:51Z
---

# TH-0164 Plan for S-0092: keep the in-progress limit within kluster.agent_namespaces, four tasks in three layers

On wip/kanban/stories/S-0092-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md.

## Entries

### 2026-12-06T07:26:13Z planner-S-0092
The plan is ready: four draft tasks in three layers, with touches, a forecast of 45m, and a cost of delay of 60 USD/week.

## Proposed fix

flai counts only stories in progress against `kluster.agent_namespaces`, which is 2 because the manifest does not set it. I-0049's instances date from 2026-11-28, and so does every refusal `flai kluster deployments --json --with-limit` records. At that time the board's in-progress limit was 4. Commit 5a31ee7b lowered it to 2 on 2026-11-29, and no deploy has been refused since. With the in-progress limit at most the namespace limit, a story in progress always finds a free namespace. The story adds a check that keeps the two in step and closes I-0049.

## Tasks

| Layer | Task | After | Touches |
|-------|------|-------|---------|
| 1 | T-0398: `scripts/check-kluster-namespace-room.sh` and its test, which reproduces in-progress 4 against 2 as a failure | none | the two scripts |
| 2 | T-0400: `scripts/test.sh` runs the check and its test, `scripts/README.md` lists them, and the scripts tier's paths include them (`flai manifest set`, D-0139) | T-0398 | `scripts/test.sh`, `scripts/README.md`, `system-flow.yaml` |
| 2 | T-0402: `integration/README.md` states the rule, names I-0049, and links the check | T-0398 | `integration/README.md` |
| 3 | T-0406: deploy s-0092 live, record the namespace count, and close I-0049 with the reason | T-0400, T-0402 | the I-0049 file |

T-0400 and T-0402 run together.

## Assumptions

- The fix lives in this repository: a check, not a change to flai. Raising `kluster.agent_namespaces` is the alternative. That changes the host and its resources, so the decision is yours. A raise alone would not stop a later raise of the in-progress limit from bringing the fault back.
- When the manifest does not set `kluster.agent_namespaces`, the check takes it as 2, flai's default. `flai kluster deployments` reports a limit of 2.
- The cost of delay stays at 60 USD/week, from your 24m input. No refusal has occurred since 2026-11-29, so it prices a recurrence, not an ongoing loss.
- D-0072 describes a namespace wait with no bound. It applies only while the in-progress limit exceeds the namespace limit. That is the curator's to revisit after acceptance.

No story to split, merge, add, or drop.

### 2026-12-07T01:32:49Z alex
Plan accepted as written; finalized and moved to ready.

### 2026-12-07T22:18:51Z agent-S-0092
Resolved: Plan accepted; S-0092 is worked to it.
