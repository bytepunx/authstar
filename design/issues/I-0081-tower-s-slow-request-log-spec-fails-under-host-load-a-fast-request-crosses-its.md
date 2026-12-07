---
id: I-0081
title: "tower's slow-request-log spec fails under host load: a /fast request crosses its threshold and is logged as slow, as keep's did before S-0086"
class: defect
status: open
count: 1
cost: 5m
first_reported: 2026-12-07T21:47:55Z
last_reported: 2026-12-07T21:47:55Z
updated: 2026-12-07T22:30:07Z
---

# I-0081 tower's slow-request-log spec fails under host load: a /fast request crosses its threshold and is logged as slow, as keep's did before S-0086

## Description
tower's slow-request-log spec fails under host load: a /fast request crosses its threshold and is logged as slow, as keep's did before S-0086

## Instances

### 2026-12-07T21:47:55Z
Story: S-0090.
S-0090's close-out (job S-0090-20261207T214550Z, at b82defc) stopped at the tower tier: spec/behavior/slow-request-log.spec.ts:60, "logs nothing for a request under the threshold", found 1 slow-request line, want 0; 425 other tower tests passed. The host was loaded: the close-out ran beside a queued kluster deploy and S-0083's deploy. S-0090 changes no tower file. This is I-0066's cause in tower's twin spec; D-0149 records keep's fix (vitest fake timers for setTimeout, clearTimeout, and Date), which tower's spec has not taken.

## Remediation

Story S-0104 remediates this issue, created from it at 2026-12-07T22:30:07Z.
