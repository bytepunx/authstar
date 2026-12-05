---
id: T-0326
type: task
nature: improvement
title: Kept scripts, configs, the smoke target, and the services' testing guides name no deleted static-path file, and make smoke runs against a cluster the kluster deploy made
status: done
parent: S-0072
owner: bytepunx
created: 2026-12-02T20:28:16Z
updated: 2026-12-05T19:45:08Z
transitions:
  - to: ready
    at: 2026-12-05T19:40:51Z
    by: agent-S-0072
  - to: in-progress
    at: 2026-12-05T19:40:51Z
    by: agent-S-0072
  - to: done
    at: 2026-12-05T19:45:08Z
    by: agent-S-0072
stream: S-0072
tags: [integration]
touches: [scripts/smoke.sh, integration/scripts/scenario-golden-path.sh, integration/manifests/00-namespace.yaml, integration/config/authstar/tower.yaml, integration/config/authstar/lookout.yaml, integration/config/authstar/portcullis.yaml, integration/config/authstar/steward.yaml, integration/config/authstar/web.yaml, scripts/kluster-deploy.sh, scripts/kluster-signet-push.mjs, herald/TESTING.md, keep/TESTING.md, chart/hook/src/policies.ts, integration/scripts/chronicle-tls-front.mjs, design/system/overview.md, docs/contributors/index.md]
after: [T-0324]
usage:
  source: log
  seconds: 257
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 58
      output: 17970
      cache_read: 5195986
      cache_write: 96690
      cost: 2.0098
---
# T-0326 Kept scripts, configs, the smoke target, and the services' testing guides name no deleted static-path file, and make smoke runs against a cluster the kluster deploy made

## Work

Criterion 4, for the files that stay. Make `scripts/smoke.sh` and the `Makefile`'s `smoke` target say the golden path runs against a namespace `flai kluster deploy` made, and check for that namespace rather than for `up.sh`'s cluster. Rewrite each comment or line in a kept file that names `up.sh`, `provision.sh`, `deploy.sh`, `deploy-local.sh`, `down.sh`, or a deleted manifest: on main before S-0071, `integration/scripts/scenario-golden-path.sh` (its header and the comments on `14-chronicle.yaml` and `16-web.yaml`), `integration/manifests/00-namespace.yaml`, the comments in `integration/config/authstar/tower.yaml`, `lookout.yaml`, `portcullis.yaml`, `steward.yaml`, and `web.yaml`, `scripts/kluster-deploy.sh`, `scripts/kluster-signet.sh`, `scripts/kluster-signet-push.mjs`, and the CronJob sections of `herald/TESTING.md` and `keep/TESTING.md`, which should point at the chart's CronJob templates. Run `git grep` again on main, since S-0071 rewrites the kluster scripts, and leave alone a file it has already cleaned.

It waits for T-0324, which may answer that an outside caller keeps a script. It runs beside the deletion tasks: it changes only files they keep.

## Done when

- `git grep -nE 'up\.sh|provision\.sh|deploy-local\.sh|down\.sh|integration/scripts/deploy\.sh|(01-db-init-job|1[0-7]-[a-z-]+)\.yaml'` outside `wip/`, `design/`, `integration/README.md`, and `scripts/README.md` finds only lines that do not name a deleted file
- `bash -n` passes on each shell script this task changed

## Notes
