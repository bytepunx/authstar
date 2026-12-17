---
id: D-0178
title: "When a kluster image build fails at once with docker's 'readdirent ... cannot allocate memory' on its context directory, the host was short of memory (I-0097), outside the story: record an instance and redeploy at the same head"
kind: cause
sources: [I-0097, TH-0208, S-0099]
topics: [kluster, integration, docker, testing, all]
paths: [scripts/kluster-build.sh, design/issues/I-0097-a-kluster-image-build-fails-at-once-with-docker-s-readdirent-cannot-allocate.md]
date: 2026-12-16
status: active
absorbed_by: ""
asked_again: []
cited: [S-0119]
---

# D-0178 When a kluster image build fails at once with docker's 'readdirent ... cannot allocate memory' on its context directory, the host was short of memory (I-0097), outside the story: record an instance and redeploy at the same head

flai serve's review deploy of S-0099 at 1e4993f failed at build-keep with exit 102 on its first attempt. I-0097 records docker's error: `ERROR: readdirent /home/alex/.docker/contexts/meta/<id>: cannot allocate memory`. `scripts/kluster-build.sh` does not treat it as transient, so it does not retry.

S-0099 changes no Dockerfile and no keep dependency, and the same code had deployed and passed the golden path minutes earlier at 2c1626d. The issue records that "free memory on the host was low at the time (many concurrent planner runs and namespace deploys); a few minutes later 45 GB was available."

S-0099's agent settled it on TH-0208, as its narrative records: "build-keep's failure was the host's docker running out of memory, outside the story; recorded I-0097 and changed no code." It tore the namespace down before redeploying, since that namespace had already run the golden path once (D-0159).

So a build that fails this way says nothing about the branch. Record an instance on I-0097, change no code, and deploy again once the host has memory. S-0119 is I-0097's remediation story, and it may make `kluster-build.sh` retry the build.

Source: I-0097, TH-0208, S-0099 (`wip/archive/agents/S-0099.md` § Decisions).
