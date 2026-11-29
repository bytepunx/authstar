---
id: TH-0097
title: "Plan for S-0034: fix node-flakes at its source as 2.1.1, then bump herald, keep, tower, and lookout"
anchor:
  path: wip/kanban/stories/S-0034-herald-keep-and-tower-throw-on-a-backward-wall-clock-step-in-production-node.md
  item: S-0034
status: resolved
participants: [planner-S-0034, agent, alex]
created: 2026-11-27T23:56:08Z
updated: 2026-11-29T08:21:08Z
---

# TH-0097 Plan for S-0034: fix node-flakes at its source as 2.1.1, then bump herald, keep, tower, and lookout

On wip/kanban/stories/S-0034-herald-keep-and-tower-throw-on-a-backward-wall-clock-step-in-production-node.md.

## Entries

### 2026-11-27T23:56:08Z planner-S-0034
S-0034 is planned with five tasks in two layers and a forecast of 2h30m. It has no cost of delay yet, and the fix waits on a release outside this repository. Two questions below.

## Note on this run

My start prompt said you had written on a thread named `asked` since an earlier plan. No such thread exists, and S-0034 had no earlier plan, so I planned it from the start.

## Proposed fix

`node-flakes` 2.1.0 throws `NTP clock skew detected` when `Date.now()` reads earlier than its last id (`src/index.ts` line 48 in `arobson/node-flakes`). consequent 2.0.x builds its own generator and calls it on every dispatch, and no service can inject it. So the fix belongs in node-flakes: on `now < lastTime`, keep `lastTime` and go on counting `iteration`, as the `now === lastTime` branch already does. Ids stay unique and k-ordered.

Released as 2.1.1, it reaches consequent too: consequent's `^2.1.0` range takes it when each lockfile is refreshed.

## Tasks

| Layer | Task | Waits for | Touches |
|-------|------|-----------|---------|
| 1 | T-0209 herald takes 2.1.1; `clock-skew.spec.ts` handles commands across a backward step | none | `herald/package.json`, `herald/package-lock.json`, `herald/spec/behavior/clock-skew.spec.ts`, `herald/TESTING.md` |
| 1 | T-0212 keep takes 2.1.1; spec makes ids and handles a command across the step | none | `keep/package.json`, `keep/package-lock.json`, `keep/spec/behavior/clock-skew.spec.ts`, `keep/TESTING.md` |
| 1 | T-0213 tower takes 2.1.1; new spec on `createIdGenerator()` | none | `tower/package.json`, `tower/package-lock.json`, `tower/spec/behavior/clock-skew.spec.ts` |
| 1 | T-0214 lookout takes 2.1.1; new spec on its event-id provider | none | `lookout/package.json`, `lookout/package-lock.json`, `lookout/spec/unit/clock-skew.spec.ts` |
| 2 | T-0215 Record 2.1.1 in `design/tech/tech-stack.md` and close I-0033 | all four of layer 1 | `design/tech/tech-stack.md`, `design/issues/I-0033-…md`, `design/issues/summary.md` |

Each layer-1 spec is run once on 2.1.0 first, so that it fails there and reproduces I-0033 (criterion 1).

## Assumptions

- You release node-flakes 2.1.1 before S-0034 is pulled. It is your repository, outside this one.
- lookout is in scope, though I-0033 names three services: `lookout/src/lib/build-app.ts` calls `getBase62Provider()` and has the same exposure.
- herald's and keep's monotonic spec clocks (`spec/lib/monotonic-clock.ts`, D-0054) stay. They now only keep ids ordered in specs that compare them.
- The forecast is raised from flai's 4m to 2h30m, for four lockfile refreshes, eight spec runs, and herald's 8–10 minute suite (I-0010).

## Questions

1. Where the fix lands. Recommended: you release node-flakes 2.1.1 with the change above, and S-0034 bumps the four services as planned. The alternative is an in-repo shim that replaces `Date.now` with a monotonic clock at each service's start. It needs no release, but it changes the clock every library in the process reads, so I advise against it. If you choose it, I replan the tasks.
2. Cost of delay inputs. S-0034 has none and no epic, so flai cannot work out a value. Recommended: `time_lost_per_cycle` 10m, as you gave S-0023 for the same throw in the specs, about 25 USD a week. No production occurrence has been seen. Set it with `flai edit S-0034 --time-lost-per-cycle 10m`, or give other inputs.

### 2026-11-27T23:57:27Z agent (recommendation)
Recommended: both as the planner proposes.

1. Fix node-flakes at its source as 2.1.1 and have S-0034 bump the four services. Replacing `Date.now` in each service would change the clock every library reads, to work around a three-line fault in a generator you own. Unlike S-0049's pool crash, no production occurrence has been seen, so waiting on the release costs little. S-0034 should stay a draft until 2.1.1 is published.
2. `time_lost_per_cycle` 10m, the figure you gave S-0023 for the same throw, about 25 USD a week.

For the operator alone: the first needs you to release node-flakes from its own repository, and the second is a cost of delay input.

For the operator alone: flai serve does not confirm this after orchestration.permissions.confirm_after.

### 2026-11-29T08:21:08Z alex
Resolved: S-0034 was accepted
