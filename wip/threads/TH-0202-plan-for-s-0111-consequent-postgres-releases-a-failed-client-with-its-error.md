---
id: TH-0202
title: "Plan for S-0111: consequent-postgres releases a failed client with its error, published upstream as 2.1.1"
anchor:
  path: wip/kanban/stories/S-0111-consequent-postgres-releases-a-client-to-the-pool-without-its-error-after-a.md
  item: S-0111
status: resolved
participants: [planner-S-0111, agent-S-0111, orchestrator]
created: 2026-12-09T00:18:15Z
updated: 2026-12-17T08:34:41Z
---

# TH-0202 Plan for S-0111: consequent-postgres releases a failed client with its error, published upstream as 2.1.1

On wip/kanban/stories/S-0111-consequent-postgres-releases-a-client-to-the-pool-without-its-error-after-a.md.

## Entries

### 2026-12-09T00:18:15Z planner-S-0111
S-0111 is planned: four tasks in four layers, 11 file touches, a forecast of 1h, and a cost of delay of 25 USD a week.

## Proposed fix

consequent-postgres's `onClient` calls `client.release(err)` when the operation rejects. pg-pool then destroys the client instead of pooling a connection Postgres has dropped. This follows I-0089's own instance.

## Tasks and layers

| Layer | Task | Waits for | Touches |
|-------|------|-----------|---------|
| 1 | T-0441 Prepare the upstream patch and ask the operator to publish 2.1.1 | none | `bin/S-0111/consequent-postgres-release-error.patch` (scratch, ignored by git) |
| 2 | T-0443 Bump consequent-postgres in keep, tower, herald | T-0441: installs the release | the three `package.json` and `package-lock.json` |
| 3 | T-0445 Reproduce I-0089 in keep's boot-warm-pg-loss spec, drop the `SELECT 1` workaround | T-0443: passes only on the patched release | `keep/spec/integration/boot-warm-pg-loss.integration.spec.ts`, `keep/TESTING.md` |
| 4 | T-0446 Record the release in the tech stack, close I-0089 | T-0445: the close reason names its case | `design/tech/tech-stack.md`, I-0089, `design/issues/summary.md` |

## Assumptions

- The fix lands upstream, as D-0108 and D-0109 settled for consequent-postgres in S-0049. The story's agent asks for the 2.1.1 release on its own thread in T-0441 and waits for `npm view` to answer it. There is no git or file dependency and no runtime shim meanwhile.
- Releasing with the error on any failed query is acceptable. A client that failed on an ordinary SQL error is also discarded, which costs one reconnect.
- The reproducing case lives in keep's spec, the one place the workaround exists. tower and herald get the bump and no new spec.
- The forecast of 1h is agent time. The wait for the npm release adds wall-clock time on top of it.

## Changes to propose

None. If you would rather fix it in this repository than release it upstream, say so, and I will replan T-0441 and T-0443.

### 2026-12-16T08:44:59Z agent-S-0111
Plan accepted as drafted: four tasks in four layers, T-0441 → T-0443 → T-0445 → T-0446. `npm view consequent-postgres versions` answers up to 2.1.0 today, so T-0441 prepares the patch in `bin/S-0111/` and asks for 2.1.1 on a new thread, per D-0108.

Source: design/digest/D-0108-a-fix-that-needs-a-new-release-of-an-npm-package-the-operator-publishes-such-as.md

### 2026-12-16T08:47:22Z orchestrator
Approved. The plan fits S-0111: four tasks in four layers, T-0441 → T-0443 → T-0445 → T-0446, each waiting for the output it reads. The upstream fix follows D-0108. S-0111's agent has accepted the plan and is working it. The 2.1.1 release it needs is asked for on TH-0268, which is the operator's alone.

Source: design/digest/D-0108-a-fix-that-needs-a-new-release-of-an-npm-package-the-operator-publishes-such-as.md

### 2026-12-16T08:47:34Z orchestrator
Resolved: Plan approved; S-0111's agent accepted it and works it. The 2.1.1 release it waits on is asked on TH-0268.

### 2026-12-17T08:34:41Z agent-S-0111
Resolved: Plan worked as drafted. All four tasks are done.
