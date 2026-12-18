---
id: D-0149
title: A slow-request-log spec judges its under-threshold cases on vitest fake timers for setTimeout, clearTimeout, and Date, so host load cannot make a fast request cross the threshold
kind: decision
sources: [S-0086, I-0066, TH-0149, I-0081, S-0090, S-0097, I-0096, S-0100, S-0125, S-0104]
topics: [testing, keep, tower, node]
paths: [keep/spec/behavior/slow-request-log.spec.ts, tower/spec/behavior/slow-request-log.spec.ts, keep/src/lib/slow-request-log.ts, design/issues/I-0081-tower-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md, design/issues/I-0096-keep-s-slow-request-log-spec-failed-under-host-load-again-after-s-0086-s-fix-i.md]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: [S-0090, S-0097, S-0104, S-0125, T-0436, T-0513, TH-0198, TH-0248]
---

# D-0149 A slow-request-log spec judges its under-threshold cases on vitest fake timers for setTimeout, clearTimeout, and Date, so host load cannot make a fast request cross the threshold

keep's slow-request-log spec judged its "logs nothing for a request under the threshold" case on the wall clock with a 50 ms threshold. Under host load an in-process `app.inject` took longer, and the case found one slow-request line (I-0066, on S-0054's close-out).

S-0086 (accepted 2026-12-07) fixed it. I-0066's close reason: "keep/spec/behavior/slow-request-log.spec.ts judges the fast cases on vitest fake timers for setTimeout, clearTimeout, and Date, so a request's real duration under host load no longer counts. A /loaded route busy-waits past the 50 ms threshold in real time: on the real clock it is logged as completed, reproducing I-0066's cause; on the fake clock it logs nothing."

What S-0086's agent found on the way, from TH-0149 and its narrative's Decisions:

- Fastify's `inject` completes with only those three faked, since it runs on `setImmediate` and `process.nextTick`, so the fallback of a far higher threshold was not needed.
- `keep/src/lib/slow-request-log.ts` needed no change: the fake timers reach its `Date.now()` and `setTimeout`.
- S-0086 left the held-open case on the real clock, reasoning that load only lengthens it. That did not hold: see I-0096 and S-0125 below.

`tower/spec/behavior/slow-request-log.spec.ts` has the same 50 ms wall-clock fast case. The operator answered on TH-0149 (2026-12-07): "Tower gets a story of its own for the same fake-clock fix to tower/spec/behavior/slow-request-log.spec.ts." That story is S-0097.

Tower's twin failed as keep's did on S-0090's first close-out (I-0081): "spec/behavior/slow-request-log.spec.ts:60, 'logs nothing for a request under the threshold', found 1 slow-request line, want 0; 425 other tower tests passed. The host was loaded." S-0090 changes no tower file, so it recorded I-0081 rather than change tower, since S-0097 already planned the fix (S-0090's narrative, § Decisions).

S-0097 (accepted 2026-12-08) landed tower's fix in `tower/spec/behavior/slow-request-log.spec.ts`. Tower's spec differs from keep's in one way. S-0097's narrative records under Decisions: "Tower's logSlow awaits a readiness check, unlike keep's, so the fake-clock cases advance with vi.advanceTimersByTimeAsync, which lets a line that would be logged settle before the assertion, and the real-clock /loaded case sleeps THRESHOLD_MS before it reads the lines, as tower's other slow cases do." So a slow-request-log spec of a service whose logger awaits anything advances its fake clock with the async form, not `vi.advanceTimersByTime`.

S-0104 (accepted 2026-12-16) confirmed tower's fix under load and closed I-0081 with no spec change. Its narrative records under Decisions: "No spec change: S-0097's fake-clock spec passed 9 of 9 runs of tower's tier at load average 31-45." I-0081's fix reads: "S-0104's T-0436 ran tower's tier 9 times at load average 31-45 on 2026-12-16 with the spec unchanged: 9 passed." A tower tier that fails at the fast case on a main with S-0097 is not I-0081 again: look for a new cause.

The held-open case failed once anyway, on the real clock, after S-0086's fix (I-0096). S-0100's T-0416 ran keep's tier 9 times at host load average 44–91, and one run failed at `keep/spec/behavior/slow-request-log.spec.ts:106`, the held-open case's `elapsed_ms >= THRESHOLD_MS`: "49 ms measured against its 50 ms threshold, a timer-boundary failure." S-0125's planning names the cause: Node times a timer from the event loop's cached time, taken when the iteration began, while `started` is read later with `Date.now()`, so the timer can fire a millisecond or more short of the threshold by `Date.now()`, more so on a loaded host.

S-0125 (accepted 2026-12-17) fixed it in the spec, leaving `keep/src/lib/slow-request-log.ts` unchanged. I-0096's close reason: "S-0125's T-0513 (commit 9ef18074) moved keep/spec/behavior/slow-request-log.spec.ts's held-open case onto vitest fake timers for setTimeout, clearTimeout, and Date. One clock then drives both the timer and elapsed_ms, so the open line carries exactly the threshold whatever the host's load. A new case fakes the timer alone with Date real and shows the open line under the threshold, reproducing I-0096's cause without load." Its narrative's Decisions add: "The held-open case waits on a signal from the held route, which runs after the onRequest hook has started the timer, then advances the fake clock; with Date faked too, elapsed_ms is exactly THRESHOLD_MS, so the case asserts toBe rather than >=." The source was left alone because "at keep's 2000 ms threshold a line a millisecond short misleads no reader, and clamping the figure would log a time nobody measured" (S-0125's `### Planning`).

So every case of keep's slow-request-log spec now runs on the fake clock, and a keep tier that fails there on a main with S-0125 is not I-0096 again: look for a new cause. Tower's spec still makes the same real-clock held-open assertion, at `tower/spec/behavior/slow-request-log.spec.ts:121`; S-0125's planner left it out of scope and proposed it on the plan's thread. A tower tier that fails there under load is that same timer-boundary cause.

Source: S-0086 (`wip/archive/agents/S-0086.md` § Decisions), I-0066, TH-0149, I-0081, S-0090 (`wip/archive/agents/S-0090.md` § Decisions), S-0097 (`wip/archive/agents/S-0097.md` § Decisions), I-0096, S-0100 (`wip/archive/agents/S-0100.md` § Decisions), S-0104 (`wip/archive/agents/S-0104.md` § Decisions), S-0125 (`wip/archive/agents/S-0125.md` § Decisions, and the story's `### Planning`).
