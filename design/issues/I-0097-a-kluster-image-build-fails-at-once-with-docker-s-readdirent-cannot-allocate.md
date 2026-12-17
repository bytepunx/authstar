---
id: I-0097
title: "A kluster image build fails at once with docker's \"readdirent ... cannot allocate memory\" on its context directory, and kluster-build.sh does not retry it"
class: defect
status: closed
count: 1
cost: 15m
first_reported: 2026-12-09T00:50:28Z
last_reported: 2026-12-09T00:50:28Z
updated: 2026-12-17T09:52:34Z
---

# I-0097 A kluster image build fails at once with docker's "readdirent ... cannot allocate memory" on its context directory, and kluster-build.sh does not retry it

## Description
A kluster image build fails at once with docker's "readdirent ... cannot allocate memory" on its context directory, and kluster-build.sh does not retry it

## Instances

### 2026-12-09T00:50:28Z
Story: S-0099.
flai serve's review deploy of S-0099 at 1e4993f failed at build-keep with exit 102 on its first attempt: `ERROR: readdirent /home/alex/.docker/contexts/meta/<id>: cannot allocate memory`. kluster-build.sh treats it as not transient and does not retry. S-0099 changes no Dockerfile or keep dependency; the same code deployed and passed the golden path at 2c1626d minutes earlier. Free memory on the host was low at the time (many concurrent planner runs and namespace deploys); a few minutes later 45 GB was available. It cost a send-back from review and a redeploy.

## Remediation

Story S-0119 remediates this issue, created from it at 2026-12-15T23:58:25Z.
Closed 2026-12-17T09:52:34Z: Fixed by S-0119 (T-0497, 92e3de7): scripts/kluster-build.sh's transient pattern now names 'cannot allocate memory', docker's line when the host's kernel answers ENOMEM as it reads ~/.docker/contexts/meta/<id> while memory is short, so the build runs again within KLUSTER_BUILD_ATTEMPTS with the same backoff. The case 'host short of memory (cannot allocate memory), then a pass' in scripts/test-kluster-build.sh reproduces the instance and fails against the script as it was. A host that stays short of memory past the attempts still fails the build.
