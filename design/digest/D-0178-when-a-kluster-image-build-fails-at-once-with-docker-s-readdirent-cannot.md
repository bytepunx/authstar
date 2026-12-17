---
id: D-0178
title: "When a kluster image build fails at once with docker's 'readdirent ... cannot allocate memory' on its context directory, the host was short of memory (I-0097), outside the story: record an instance and redeploy at the same head"
kind: cause
sources: [I-0097, TH-0208, S-0099, S-0119, T-0497]
topics: [kluster, integration, docker, testing, all]
paths: [scripts/kluster-build.sh, scripts/test-kluster-build.sh, scripts/README.md, integration/README.md, design/issues/I-0097-a-kluster-image-build-fails-at-once-with-docker-s-readdirent-cannot-allocate.md]
date: 2026-12-16
status: active
absorbed_by: ""
asked_again: []
cited: [S-0119]
---

# D-0178 When a kluster image build fails at once with docker's 'readdirent ... cannot allocate memory' on its context directory, the host was short of memory (I-0097), outside the story: record an instance and redeploy at the same head

flai serve's review deploy of S-0099 at 1e4993f failed at build-keep with exit 102 on its first attempt. I-0097 records docker's error: `ERROR: readdirent /home/alex/.docker/contexts/meta/<id>: cannot allocate memory`. S-0099 changes no Dockerfile and no keep dependency, and the same code had deployed and passed the golden path minutes earlier at 2c1626d. The issue records that "free memory on the host was low at the time (many concurrent planner runs and namespace deploys); a few minutes later 45 GB was available."

S-0099's agent settled it on TH-0208, as its narrative records: "build-keep's failure was the host's docker running out of memory, outside the story; recorded I-0097 and changed no code." It tore the namespace down before redeploying, since that namespace had already run the golden path once (D-0159).

S-0119 fixed I-0097. Its close reason: "scripts/kluster-build.sh's transient pattern now names 'cannot allocate memory', docker's line when the host's kernel answers ENOMEM as it reads ~/.docker/contexts/meta/<id> while memory is short, so the build runs again within KLUSTER_BUILD_ATTEMPTS with the same backoff." The case "host short of memory (cannot allocate memory), then a pass" in `scripts/test-kluster-build.sh` reproduces it. S-0119's narrative says the fix follows D-0097, as S-0062 did for DNS failures. `scripts/README.md` gives the attempts (default 3) and the delays (5 s, then doubled).

So this error no longer fails a build on its first attempt. A build that still fails with it after its attempts means the host stayed short of memory past the retries: that says nothing about the branch. Record an instance on I-0097, change no code, and deploy again at the same head once the host has memory.

Source: I-0097, TH-0208, S-0099 (`wip/archive/agents/S-0099.md` § Decisions), S-0119 (`wip/archive/agents/S-0119.md` § Decisions), T-0497.
