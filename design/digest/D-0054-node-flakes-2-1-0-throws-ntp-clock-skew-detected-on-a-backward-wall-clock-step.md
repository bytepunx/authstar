---
id: D-0054
title: "node-flakes 2.1.0 throws NTP clock skew detected on a backward wall-clock step; herald's and keep's specs keep Date.now monotonic with spec/lib/monotonic-clock.ts, tower's and lookout's do not"
kind: cause
sources: [S-0023, TH-0040, I-0018, I-0033, T-0126, T-0173, S-0034, TH-0122]
topics: [testing, herald, keep, tower, lookout, node, dependencies]
paths: [herald/spec/lib/monotonic-clock.ts, keep/spec/lib/monotonic-clock.ts, herald/vitest.config.ts, keep/vitest.config.ts, herald/TESTING.md, design/tech/tech-stack.md, herald/spec/behavior/clock-skew.spec.ts, keep/spec/behavior/clock-skew.spec.ts, tower/spec/behavior/clock-skew.spec.ts, lookout/spec/unit/clock-skew.spec.ts]
date: 2026-11-15
status: active
absorbed_by: ""
asked_again: []
cited: [S-0034, TH-0097]
---

# D-0054 node-flakes 2.1.0 throws NTP clock skew detected on a backward wall-clock step; herald's and keep's specs keep Date.now monotonic with spec/lib/monotonic-clock.ts, tower's and lookout's do not

An intermittent `NTP clock skew detected` in a herald or keep spec was a real backward step of the host's wall clock, not a faked clock: S-0023 found no `useFakeTimers`, `setSystemTime`, or `Date.now` stub in herald's specs. `node-flakes` 2.1.0 throws whenever `Date.now()` reads earlier than the last id its generator made. consequent 2.0.1 builds one generator per `initialize()`, calls it in `createId` and on every dispatch, and offers no way to inject a clock. The host's WSL2 time sync makes such steps likely (planner-S-0023 on TH-0040).

S-0023 (accepted 2026-11-15) fixed the test suites only:

- herald and keep each name `spec/lib/monotonic-clock.ts` as a vitest setup file in `vitest.config.ts`, which keeps `Date.now()` from stepping back. A spec using vitest's fake timers replaces `Date` outright and bypasses it.
- tower's and lookout's suites carry no such guard. The planner's rule on TH-0040: leave a suite out until it flakes the same way, as T-0173 did for keep after S-0021 bumped I-0018 with a keep instance.

S-0034 (accepted 2026-11-29) fixed the services, closing I-0033. node-flakes 2.1.1, which the operator published after TH-0122 (D-0108), holds its last time on a backward step and keeps counting instead of throwing. In I-0033's fix: "herald, keep, tower, and lookout ask for ^2.1.1, and each lockfile resolves every node-flakes to 2.1.1, consequent's copy included." Each service's clock-skew spec steps the raw clock back 5 s, fails on 2.1.0, and passes on 2.1.1: `herald/spec/behavior/clock-skew.spec.ts`, `keep/spec/behavior/clock-skew.spec.ts`, `tower/spec/behavior/clock-skew.spec.ts`, and `lookout/spec/unit/clock-skew.spec.ts`.

herald's and keep's monotonic-clock guard stays, so specs that compare ids or timestamps see them in wall-time order. S-0034 rewrote its comments, which now say it "no longer prevents a throw". `design/tech/tech-stack.md` records the 2.1.1 range and that no lockfile may keep a nested 2.1.0.

Source: S-0023, TH-0040, I-0018, T-0173, I-0033, S-0034 (`wip/archive/agents/S-0034.md` § Decisions), TH-0122.
