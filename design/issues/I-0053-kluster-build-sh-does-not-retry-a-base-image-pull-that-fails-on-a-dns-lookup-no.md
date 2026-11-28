---
id: I-0053
title: kluster-build.sh does not retry a base-image pull that fails on a DNS lookup (no such host), so a passing resolver outage fails a kluster deploy
class: defect
status: closed
count: 1
cost: 20m
first_reported: 2026-11-28T05:03:12Z
last_reported: 2026-11-28T05:03:12Z
updated: 2026-11-28T22:30:16Z
---

# I-0053 kluster-build.sh does not retry a base-image pull that fails on a DNS lookup (no such host), so a passing resolver outage fails a kluster deploy

## Description
kluster-build.sh does not retry a base-image pull that fails on a DNS lookup (no such host), so a passing resolver outage fails a kluster deploy

## Instances

### 2026-11-28T05:03:12Z
Story: S-0043.
S-0043's review deploy into s-0043, at 997fddc, failed at build-portcullis with exit 1. Docker could not resolve the source metadata for `gcr.io/distroless/cc-debian12:latest`: "dial tcp: lookup gcr.io: no such host". `scripts/kluster-build.sh` logged "not a transient registry failure; not retrying", because its `transient` pattern (I-0026) does not list a DNS failure ("no such host", "Temporary failure in name resolution", "server misbehaving"). Minutes later `gcr.io` resolved and `docker manifest inspect gcr.io/distroless/cc-debian12` passed, so the outage had passed. S-0043 changes no portcullis file. Fix: add the DNS-failure messages to the transient pattern, with a case in `scripts/test-kluster-build.sh`.

## Remediation

Story S-0062 remediates this issue, created from it at 2026-11-28T22:01:16Z.
Closed 2026-11-28T22:30:16Z: S-0062 (T-0258, 4a7ed87) added the resolver's failure lines (no such host, Temporary failure in name resolution, server misbehaving) to the transient pattern in scripts/kluster-build.sh, so a base-image pull that fails on a DNS lookup is retried within KLUSTER_BUILD_ATTEMPTS. The case 'DNS lookup fails (no such host), then a pass' in scripts/test-kluster-build.sh reproduces the instance: it failed against the old script and passes now.
