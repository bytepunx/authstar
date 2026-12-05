---
id: T-0325
type: task
nature: improvement
title: The five static deploy scripts are deleted, and lib.sh, lib-secrets.sh, and harness-config.test.mjs keep only what the kluster deploy and the golden path use
status: done
parent: S-0072
owner: bytepunx
created: 2026-12-02T20:28:06Z
updated: 2026-12-05T19:44:45Z
transitions:
  - to: ready
    at: 2026-12-05T19:40:51Z
    by: agent-S-0072
  - to: in-progress
    at: 2026-12-05T19:40:51Z
    by: agent-S-0072
  - to: done
    at: 2026-12-05T19:44:45Z
    by: agent-S-0072
stream: S-0072
tags: [integration]
touches: [integration/scripts/up.sh, integration/scripts/provision.sh, integration/scripts/deploy.sh, integration/scripts/deploy-local.sh, integration/scripts/down.sh, integration/scripts/lib.sh, integration/scripts/lib-secrets.sh, scripts/harness-config.test.mjs]
after: [T-0324]
usage:
  source: log
  seconds: 234
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 37
      output: 11439
      cache_read: 3307709
      cache_write: 61552
      cost: 1.2794
---
# T-0325 The five static deploy scripts are deleted, and lib.sh, lib-secrets.sh, and harness-config.test.mjs keep only what the kluster deploy and the golden path use

## Work

Criteria 1 and 3. Delete `integration/scripts/up.sh`, `provision.sh`, `deploy.sh`, `deploy-local.sh`, and `down.sh`. In `integration/scripts/lib.sh`, remove what only they used: on main before S-0071, `admin_token`, `push_bundles`, `SERVICES`, `CLUSTER_NAME`, `TRUST_DOMAIN`, `SIGNET_NAMESPACE`, and `REPO_ROOT` where nothing else reads it. Check each against its callers again on main, since S-0071 changes the kluster scripts. Keep `log`, `die`, `require_cmd`, the step helpers, `kube`, `restart_mark`, `wait_for_signet_restart` and its helpers, and `AUTHSTAR_NAMESPACE`. In `lib-secrets.sh`, keep `SECRET_ENTRIES` while a kluster script reads it, and rewrite the comments that name `provision.sh`. Remove the `push_bundles` test from `scripts/harness-config.test.mjs` and keep the `trap_step_failure` tests.

It waits for T-0324, since nothing is deleted before the Notes map the static path to the chart.

## Done when

- The five scripts are gone, and `git grep` finds no function or variable this task removed
- `bash -n` passes on `lib.sh` and `lib-secrets.sh`, and `flai test scripts/harness-config.test.mjs` passes

## Notes
