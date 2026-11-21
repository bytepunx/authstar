---
id: D-0061
title: A kluster deploy waits for the signet-coordinated restarts its signet step sets off, so a redeploy over running services ends settled (I-0040, fixed by S-0039)
kind: cause
sources: [I-0040, S-0039, T-0186]
topics: [integration, kluster, testing, signet, shell]
paths: [scripts/kluster-deploy.sh, integration/scripts/lib.sh, integration/README.md, design/issues/I-0040-a-redeploy-into-a-namespace-with-running-services-replaces-their-signet-bundles.md]
date: 2026-11-18
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0061 A kluster deploy waits for the signet-coordinated restarts its signet step sets off, so a redeploy over running services ends settled (I-0040, fixed by S-0039)

A redeploy into a namespace whose services were already running replaced their signet bundles, so the services restarted after the deploy passed, and the first checks run landed in the restart (I-0040).

S-0039 found it when its first deploy of `s-0039` was interrupted mid-rollout by S-0022's review deploy. Its narrative's Decisions: "The redeploy's signet step reseeded the bundles of services already running, so tower, keep, herald, and chronicle restarted after the deploy passed; the first checks run's step 1 hit tower's closed port (curl 35, no FAIL line: I-0032)."

S-0039 fixed it in the story, as task T-0186, rather than tearing `s-0039` down, because "a teardown would leave S-0014 and S-0022 holding both namespace slots, and every deploy at the branch's head reseeds signet, so no checks run at the head could pass without it."

I-0040's fix, as recorded at its close: "scripts/kluster-deploy.sh marks tower, keep, herald, chronicle, and portcullis before its signet step and waits for their signet-coordinated restarts after the rollouts, so a deploy ends with the namespace settled." It uses the golden path's helper in `integration/scripts/lib.sh` (D-0060), which now takes the deploy's kube context in `KLUSTER_KUBE_CONTEXT`. Verified by the redeploy of `s-0039` at 19867b9 over running services: each workload's new pod was Ready, and the checks run that followed passed 11/11.

A checks run that fails right after a passing redeploy, on a branch without S-0039, is this defect rather than the story's change.

Source: I-0040, S-0039, T-0186.
