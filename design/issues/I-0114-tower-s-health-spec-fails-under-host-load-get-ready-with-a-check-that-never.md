---
id: I-0114
title: "tower's health spec fails under host load: GET /_ready with a check that never settles answers past its 1050 ms upper bound"
class: defect
status: closed
count: 1
cost: 10m
first_reported: 2026-12-18T00:35:01Z
last_reported: 2026-12-18T00:35:01Z
updated: 2026-12-18T20:27:42Z
---

# I-0114 tower's health spec fails under host load: GET /_ready with a check that never settles answers past its 1050 ms upper bound

## Description
tower's health spec fails under host load: GET /_ready with a check that never settles answers past its 1050 ms upper bound

## Instances

### 2026-12-18T00:35:01Z
Story: S-0132.
S-0132's close-out (job S-0132-20261218T002952Z, commit 939a1f9) failed the tower tier in tower/spec/behavior/health.spec.ts, "GET /_ready answers 503 within its bound naming a check that never settles": `expected 1453 to be less than 1050`. S-0132 changes nothing in tower; the tier ran because the story changed scripts/test.sh. Other stories' tiers were running on the host at the same time (S-0131 and S-0138 were in progress). The spec measures wall-clock time against BOUND_MS + 1000, which host load overruns, as other specs did before (I-0066, I-0080, I-0098).

## Remediation

Story S-0142 remediates this issue, created from it at 2026-12-18T17:23:29Z.
Closed 2026-12-18T20:27:42Z: Fixed by S-0142 (T-0594, dbe90a1): tower/spec/behavior/health.spec.ts judges the never-settling /_ready case on vitest fake timers for setTimeout, clearTimeout, and Date, so /_ready must not answer at BOUND_MS - 1 and must answer 503 naming consequent at BOUND_MS, whatever the host's load. A sibling check that busy-waits 1100 ms of real time reproduces the load: the fake-clock case still passes, and the same request on the real clock runs past the old 1050 ms upper bound. The tower tier passed five times on the spec, two of them with 32 busy loops on 24 CPUs (load average 33 and 57).
