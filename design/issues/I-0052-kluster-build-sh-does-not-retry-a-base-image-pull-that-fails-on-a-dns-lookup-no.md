---
id: I-0052
title: kluster-build.sh does not retry a base-image pull that fails on a DNS lookup (no such host), so one host DNS blip fails a whole deploy
class: efficiency
status: closed
count: 1
cost: 25m
first_reported: 2026-11-28T05:02:49Z
last_reported: 2026-11-28T05:02:49Z
updated: 2026-11-28T22:01:16Z
---

# I-0052 kluster-build.sh does not retry a base-image pull that fails on a DNS lookup (no such host), so one host DNS blip fails a whole deploy

## Description
kluster-build.sh does not retry a base-image pull that fails on a DNS lookup (no such host), so one host DNS blip fails a whole deploy

## Instances

### 2026-11-28T05:02:49Z
Story: S-0048.
S-0048's kluster deploy (job S-0048-deploy-20261128T044944Z, at 37e70a4) failed at build-portcullis at 05:02:15Z after about 12 minutes in flai serve's queue. Docker could not load metadata for gcr.io/distroless/cc-debian12:latest: "dial tcp: lookup gcr.io: no such host". scripts/kluster-build.sh logged "not a transient registry failure; not retrying", because its transient pattern (line 40) matches token, EOF, reset, timeout, 429 and 5xx failures but not a DNS lookup failure. A minute later gcr.io resolved on the host and `docker manifest inspect` of the image succeeded. So one short DNS blip failed the deploy, and the deploy had to be queued again behind every other story's job. Adding `no such host` (and perhaps `Temporary failure in name resolution`) to the transient pattern would retry it in place.

## Remediation
Closed 2026-11-28T22:01:16Z: duplicate of I-0053, recorded by another story's agent for the same DNS failure on 2026-11-28
