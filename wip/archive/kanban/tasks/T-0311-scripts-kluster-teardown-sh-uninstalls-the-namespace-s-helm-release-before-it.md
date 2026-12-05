---
id: T-0311
type: task
nature: improvement
title: scripts/kluster-teardown.sh uninstalls the namespace's Helm release before it removes the namespace, with its test
status: done
parent: S-0071
owner: bytepunx
created: 2026-11-29T13:48:15Z
updated: 2026-12-03T22:20:04Z
transitions:
  - to: ready
    at: 2026-12-03T22:14:27Z
    by: agent-S-0071
  - to: in-progress
    at: 2026-12-03T22:14:27Z
    by: agent-S-0071
  - to: done
    at: 2026-12-03T22:20:04Z
    by: agent-S-0071
stream: S-0071
tags: [integration]
touches: [scripts/kluster-teardown.sh, scripts/kluster-teardown.test.sh, scripts/lib-kluster.sh]
usage:
  source: log
  seconds: 337
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 121
      output: 6415
      cache_read: 2194148
      cache_write: 36044
      cost: 0.8408
---
# T-0311 scripts/kluster-teardown.sh uninstalls the namespace's Helm release before it removes the namespace, with its test

## Work

Make `scripts/kluster-teardown.sh` run `helm uninstall authstar --namespace <ns>` when the release exists, before what it removes today, and leave the default namespace's release alone as it leaves that namespace. Cover an installed release, none, and the default namespace in `scripts/kluster-teardown.test.sh` under `KLUSTER_DRY_RUN=1`. It waits for the deploy task, which names the release.

## Done when

- `flai test scripts/kluster-teardown.sh` passes with the three cases
- A teardown of a story's namespace after a chart deploy leaves no release and no hook Job, recorded in this task's Notes

## Notes

Teardown of `s-0071` after chart deploys, at 1561d35a (report `.flai-cache/kluster/teardowns/s-0071-20261203T234307Z.log`):
- The first step was `helm: release authstar in s-0071 was present, uninstalled`.
- It then removed the vhost and user, the `s0071_*` databases, the 4 policies, and the bundles.
- flai deleted the namespace, which took the hook Jobs with it: the provision Job keeps Helm's default policy, so `helm uninstall` leaves it.
- The next deploy installed helm REVISION 1, so no release was left.
