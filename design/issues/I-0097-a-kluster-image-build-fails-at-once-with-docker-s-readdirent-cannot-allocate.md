---
id: I-0097
title: "A kluster image build fails at once with docker's \"readdirent ... cannot allocate memory\" on its context directory, and kluster-build.sh does not retry it"
class: defect
status: open
count: 1
cost: 15m
first_reported: 2026-12-09T00:50:28Z
last_reported: 2026-12-09T00:50:28Z
updated: 2026-12-15T23:58:25Z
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
