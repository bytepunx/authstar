---
id: I-0086
title: kluster_teardown of a story sent back from review answers a stale checks job and never runs, so its agent cannot get a fresh namespace
class: blocker
status: closed
count: 1
cost: 15m
first_reported: 2026-12-07T23:40:53Z
last_reported: 2026-12-07T23:40:53Z
updated: 2026-12-16T08:44:03Z
---

# I-0086 kluster_teardown of a story sent back from review answers a stale checks job and never runs, so its agent cannot get a fresh namespace

## Description
kluster_teardown of a story sent back from review answers a stale checks job and never runs, so its agent cannot get a fresh namespace

## Instances

### 2026-12-07T23:40:53Z
Story: S-0093.
S-0093 was sent back from review at 23:39:43Z (TH-0185) after its checks failed in a reused s-0093 (I-0083's pattern). At 23:40Z and twice more over 2 minutes, kluster_teardown for S-0093 answered started false, kind teardown, job S-0093-checks-20261207T232927Z (a checks job id from 23:29:27Z, after the deploy job's own checks had ended at 23:32:57Z), ahead 1, and nothing ran; flai kluster deployments shows no job queued or running for s-0093, and 3 of 2 story namespaces live (S-0092, S-0093, S-0097). So the agent cannot tear down and redeploy fresh, which is the only way past I-0083. Likely flai's (system-flow): the teardown request matches a stale checks job of the story as its own.

## Remediation

Story S-0107 remediates this issue, created from it at 2026-12-08T05:30:04Z.
Closed 2026-12-16T08:44:03Z: Transferred to the system-flow project on 2026-12-16 as its I-0481 (system-flow commit bb0d18b3e), with no story there yet, carrying this issue's instance. The defect is in flai serve's kluster queue (flai/internal/serve: kluster_requests.go answerRequest, kluster.go enqueue and runIn, still so at flai 1.122.8, e45220b10), so it is fixed there, not here (D-0107). S-0107 found the cause and was cancelled, as the operator decided on TH-0249.
