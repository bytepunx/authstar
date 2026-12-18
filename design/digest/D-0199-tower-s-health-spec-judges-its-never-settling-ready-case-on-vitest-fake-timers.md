---
id: D-0199
title: tower's health spec judges its never-settling /_ready case on vitest fake timers for setTimeout, clearTimeout, and Date, so host load cannot push the answer past its upper bound (I-0114, fixed by S-0142)
kind: cause
sources: [I-0114, S-0142, T-0594]
topics: [testing, tower, node]
paths: [tower/spec/behavior/health.spec.ts, tower/src/lib/readiness.ts, design/issues/I-0114-tower-s-health-spec-fails-under-host-load-get-ready-with-a-check-that-never.md]
date: 2026-12-18
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0199 tower's health spec judges its never-settling /_ready case on vitest fake timers for setTimeout, clearTimeout, and Date, so host load cannot push the answer past its upper bound (I-0114, fixed by S-0142)

tower's health spec judged its "GET /_ready with a check that never settles" case on the wall clock, with a 1050 ms upper bound. Under host load the answer came later than that, and the spec failed (I-0114).

S-0142 (accepted 2026-12-18) fixed it in the spec alone. I-0114's fix reads: "tower/spec/behavior/health.spec.ts judges the never-settling /_ready case on vitest fake timers for setTimeout, clearTimeout, and Date, so /_ready must not answer at BOUND_MS - 1 and must answer 503 naming consequent at BOUND_MS, whatever the host's load. A sibling check that busy-waits 1100 ms of real time reproduces the load: the fake-clock case still passes, and the same request on the real clock runs past the old 1050 ms upper bound." The tower tier passed five times on the spec, two of them with 32 busy loops on 24 CPUs (load average 33 and 57).

What S-0142's narrative records under Decisions:

- `tower/src/lib/readiness.ts` needed no change: the three fake timers cover its `runBounded`, as they reached `keep/src/lib/slow-request-log.ts` in S-0086's fix (D-0149).
- T-0594 kept a real-clock case asserting that the busy-waiting sibling takes /_ready past 1050 ms. It shows in the suite that the old assertion fails under the simulated load. It cannot flake under load, since it is a lower bound. It costs about 1.1 s per run.

So a tower tier that fails at the never-settling /_ready case on a main with S-0142 is not I-0114 again: look for a new cause. The same fake-clock fix for the slow-request-log specs is D-0149.

Source: I-0114, S-0142 (`wip/archive/agents/S-0142.md` § Decisions), T-0594 (commit dbe90a1).
