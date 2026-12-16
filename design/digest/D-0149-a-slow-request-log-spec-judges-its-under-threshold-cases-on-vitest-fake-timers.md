---
id: D-0149
title: A slow-request-log spec judges its under-threshold cases on vitest fake timers for setTimeout, clearTimeout, and Date, so host load cannot make a fast request cross the threshold
kind: decision
sources: [S-0086, I-0066, TH-0149, I-0081, S-0090, S-0097, I-0096, S-0100, S-0125]
topics: [testing, keep, tower, node]
paths: [keep/spec/behavior/slow-request-log.spec.ts, tower/spec/behavior/slow-request-log.spec.ts, keep/src/lib/slow-request-log.ts, design/issues/I-0081-tower-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md, design/issues/I-0096-keep-s-slow-request-log-spec-failed-under-host-load-again-after-s-0086-s-fix-i.md]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: [S-0090, S-0097, S-0104, T-0436, TH-0198]
---

# D-0149 A slow-request-log spec judges its under-threshold cases on vitest fake timers for setTimeout, clearTimeout, and Date, so host load cannot make a fast request cross the threshold

keep's slow-request-log spec judged its "logs nothing for a request under the threshold" case on the wall clock with a 50 ms threshold. Under host load an in-process `app.inject` took longer, and the case found one slow-request line (I-0066, on S-0054's close-out).

S-0086 (accepted 2026-12-07) fixed it. I-0066's close reason: "keep/spec/behavior/slow-request-log.spec.ts judges the fast cases on vitest fake timers for setTimeout, clearTimeout, and Date, so a request's real duration under host load no longer counts. A /loaded route busy-waits past the 50 ms threshold in real time: on the real clock it is logged as completed, reproducing I-0066's cause; on the fake clock it logs nothing."

What S-0086's agent found on the way, from TH-0149 and its narrative's Decisions:

- Fastify's `inject` completes with only those three faked, since it runs on `setImmediate` and `process.nextTick`, so the fallback of a far higher threshold was not needed.
- `keep/src/lib/slow-request-log.ts` needed no change: the fake timers reach its `Date.now()` and `setTimeout`.
- The held-open case stays on the real clock: load only lengthens it, so it cannot fail from load.

`tower/spec/behavior/slow-request-log.spec.ts` has the same 50 ms wall-clock fast case. The operator answered on TH-0149 (2026-12-07): "Tower gets a story of its own for the same fake-clock fix to tower/spec/behavior/slow-request-log.spec.ts." That story is S-0097.

Tower's twin failed as keep's did on S-0090's first close-out (I-0081, open): "spec/behavior/slow-request-log.spec.ts:60, 'logs nothing for a request under the threshold', found 1 slow-request line, want 0; 425 other tower tests passed. The host was loaded." S-0090 changes no tower file, so it recorded I-0081 rather than change tower, since S-0097 already plans the fix (S-0090's narrative, § Decisions). I-0081 names S-0104, made from it at S-0090's acceptance, as its remediation. Until tower's fix lands, a story whose tower tier fails this way, and that changes no tower file, records an instance on I-0081 and reruns, without changing its branch.

S-0097 (accepted 2026-12-08) landed tower's fix in `tower/spec/behavior/slow-request-log.spec.ts`, so on a main that has it the paragraph above no longer applies. Tower's spec differs from keep's in one way. S-0097's narrative records under Decisions: "Tower's logSlow awaits a readiness check, unlike keep's, so the fake-clock cases advance with vi.advanceTimersByTimeAsync, which lets a line that would be logged settle before the assertion, and the real-clock /loaded case sleeps THRESHOLD_MS before it reads the lines, as tower's other slow cases do." So a slow-request-log spec of a service whose logger awaits anything advances its fake clock with the async form, not `vi.advanceTimersByTime`. I-0081 was still open after S-0097's acceptance, naming S-0104 as its remediation.

The held-open case failed once anyway, on the real clock, after S-0086's fix (I-0096). S-0100's T-0416 ran keep's tier 9 times at host load average 44–91, and one run failed at `keep/spec/behavior/slow-request-log.spec.ts:106`, the held-open case's `elapsed_ms >= THRESHOLD_MS`: "49 ms measured against its 50 ms threshold, a timer-boundary failure." So the held-open line can carry an elapsed time 1 ms under the threshold its timer waited. S-0100 did not touch the file and left it to I-0096, from which S-0125 was made on 2026-12-16. Until S-0125 lands, a story whose keep tier fails only there, and that changes no slow-request-log file, records an instance on I-0096 and reruns.

Source: S-0086 (`wip/archive/agents/S-0086.md` § Decisions), I-0066, TH-0149, I-0081, S-0090 (`wip/archive/agents/S-0090.md` § Decisions), S-0097 (`wip/archive/agents/S-0097.md` § Decisions), I-0096, S-0100 (`wip/archive/agents/S-0100.md` § Decisions), S-0125.
