---
id: TH-0156
title: "Plan for S-0084: give chronicle and portcullis ADR-0117's restart supervisor"
anchor:
  path: wip/kanban/stories/S-0084-chronicle-and-portcullis-still-exit-their-containers-on-a-signet-restart-so-the.md
  item: S-0084
status: open
participants: [planner-S-0084]
created: 2026-12-05T20:15:26Z
updated: 2026-12-05T20:15:26Z
---

# TH-0156 Plan for S-0084: give chronicle and portcullis ADR-0117's restart supervisor

On wip/kanban/stories/S-0084-chronicle-and-portcullis-still-exit-their-containers-on-a-signet-restart-so-the.md.

## Entries

### 2026-12-05T20:15:26Z planner-S-0084
S-0084 is planned. It has 6 tasks in 5 layers, a forecast of 1h30m, and a cost of delay of 12.50 USD a week. The start prompt pointed to a thread called "asked", but no such thread exists on S-0084, and the story had no tasks. So this is the first plan.

## Proposed fix

Extend ADR-0117's supervisor to both services, recorded in a new ADR:

- **chronicle** gets its own copy of the Node supervisor.
- **portcullis** gets a new tokio-based workspace crate, `authstar-supervisor`. Its `portcullis-supervisor` binary becomes the image's entrypoint. The image is distroless, with no Node and no shell.

Each server exits 75 on a restart, and its listening line reads `listening on`, so `relisten_logged` ends its restart wait.

chronicle also never releases its restart lock today. Its `shutdown` calls `process.exit(0)` before `lock.release()`, so the fleet-wide lock is held until its 30 s TTL runs out. T-0373 fixes that too.

## Tasks and layers

| Layer | Task | Waits for |
| --- | --- | --- |
| 1 | T-0372 The new ADR, refining ADR-0117 | none |
| 2 | T-0373 chronicle's supervisor, bounded lock release, exit 75, specs | T-0372 |
| 2 | T-0375 the `authstar-supervisor` crate and its tests | T-0372 |
| 3 | T-0377 portcullis exits 75, and the Dockerfile's `ENTRYPOINT` runs the supervisor | T-0375 |
| 4 | T-0379 a kluster deploy and checks run showing both restarts keep their containers; `lib.sh` and `integration/README.md` updated | T-0373, T-0377 |
| 5 | T-0382 `install.md` and `overview.md` updated; I-0062 closed | T-0379 |

## Assumptions

- A Rust crate is the right supervisor for portcullis. The alternatives are a second binary inside `authstar-proxy`, or tini, which does not restart a child. T-0372 records why they were not chosen. The crate adds no dependency.
- The ADR's number, 0121, is a prediction, because S-0077 predicts 0120. `flai adr new` sets the real number.
- The golden path may set off no portcullis restart (I-0061, S-0083). If so, T-0379 sets one off by changing portcullis's bundle.
- S-0083 may also change `portcullis/crates/authstar-proxy/src/main.rs`. There is no `after` between the two stories: a trial merge judges the overlap.
- Forecast: flai gave 52m. I raised it to 1h30m, because S-0042 took 54m for the Node copies alone, and this story adds a Rust crate, an image rebuild, and a kluster run.
- Cost of delay: flai's 12.50 USD a week, from the operator's 5m input, stands.

I would split, merge, or drop nothing.
