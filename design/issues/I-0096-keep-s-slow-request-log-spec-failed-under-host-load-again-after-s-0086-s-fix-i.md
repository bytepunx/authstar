---
id: I-0096
title: keep's slow-request-log spec failed under host load again after S-0086's fix (I-0066)
class: defect
status: closed
count: 1
cost: 2m
first_reported: 2026-12-09T00:19:31Z
last_reported: 2026-12-09T00:19:31Z
updated: 2026-12-17T20:33:20Z
---

# I-0096 keep's slow-request-log spec failed under host load again after S-0086's fix (I-0066)

## Description
keep's slow-request-log spec failed under host load again after S-0086's fix (I-0066)

## Instances

### 2026-12-09T00:19:31Z
Story: S-0100.
S-0100's T-0416, one keep tier run of 9 at host load average 44–91: keep/spec/behavior/slow-request-log.spec.ts:106 failed with 49 ms measured against its 50 ms threshold, a timer-boundary failure. I-0066 (closed by S-0086) recorded the same spec failing under load; tower's twin is I-0081 (S-0104). S-0100 does not touch the file.

## Remediation

Story S-0125 remediates this issue, created from it at 2026-12-16T01:50:54Z.
Closed 2026-12-17T20:33:20Z: S-0125's T-0513 (commit 9ef18074) moved keep/spec/behavior/slow-request-log.spec.ts's held-open case onto vitest fake timers for setTimeout, clearTimeout, and Date. One clock then drives both the timer and elapsed_ms, so the open line carries exactly the threshold whatever the host's load. A new case fakes the timer alone with Date real and shows the open line under the threshold, reproducing I-0096's cause without load. keep/src/lib/slow-request-log.ts is unchanged.
