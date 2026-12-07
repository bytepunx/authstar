---
id: I-0066
title: "keep's slow-request-log spec fails under host load: a /fast request crosses its 50 ms threshold and is logged as slow"
class: defect
status: closed
count: 1
cost: 5m
first_reported: 2026-12-02T17:34:35Z
last_reported: 2026-12-02T17:34:35Z
updated: 2026-12-07T00:31:27Z
---

# I-0066 keep's slow-request-log spec fails under host load: a /fast request crosses its 50 ms threshold and is logged as slow

## Description
keep's slow-request-log spec fails under host load: a /fast request crosses its 50 ms threshold and is logged as slow

## Instances

### 2026-12-02T17:34:35Z
Story: S-0054.
S-0054's close-out at 63bc167 stopped at the keep tier: keep/spec/behavior/slow-request-log.spec.ts:53, "logs nothing for a request under the threshold", found 1 slow-request line, not 0. THRESHOLD_MS is 50, and an in-process app.inject can take longer while the host runs a kluster deploy and other stories' tiers, as it did here. S-0054 changes nothing in keep; the tier ran because scripts/test.sh is in its paths. The same tier passed at 2cbe1c7 on 2026-11-29. A fix: give the spec a fake clock, or a threshold far above any in-process request, so the fast case does not depend on host load.

## Remediation

Story S-0086 remediates this issue, created from it at 2026-12-05T20:09:34Z.
Closed 2026-12-07T00:31:27Z: Fixed by S-0086 (T-0357, commit 15ebab5): keep/spec/behavior/slow-request-log.spec.ts judges the fast cases on vitest fake timers for setTimeout, clearTimeout, and Date, so a request's real duration under host load no longer counts. A /loaded route busy-waits past the 50 ms threshold in real time: on the real clock it is logged as completed, reproducing I-0066's cause; on the fake clock it logs nothing.
