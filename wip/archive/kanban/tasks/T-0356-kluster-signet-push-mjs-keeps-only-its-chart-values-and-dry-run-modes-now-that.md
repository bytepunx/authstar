---
id: T-0356
type: task
nature: improvement
title: kluster-signet-push.mjs keeps only its chart-values and dry-run modes, now that provision.sh, the last caller of its direct push and checkout mode, is gone
status: done
parent: S-0072
owner: bytepunx
created: 2026-12-05T19:45:22Z
updated: 2026-12-05T19:48:26Z
transitions:
  - to: ready
    at: 2026-12-05T19:45:30Z
    by: agent-S-0072
  - to: in-progress
    at: 2026-12-05T19:45:33Z
    by: agent-S-0072
  - to: done
    at: 2026-12-05T19:48:26Z
    by: agent-S-0072
stream: S-0072
tags: []
touches: [scripts/kluster-signet-push.mjs, keep/src/lib/signet-stripe-config-store.ts, scripts/kluster-chart-values.sh, scripts/kluster-signet-remove.mjs, integration/scripts/lib-secrets.sh]
usage:
  source: log
  seconds: 173
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 48
      output: 15001
      cache_read: 4337482
      cache_write: 80714
      cost: 1.6777
---
# T-0356 kluster-signet-push.mjs keeps only its chart-values and dry-run modes, now that provision.sh, the last caller of its direct push and checkout mode, is gone

## Work

`scripts/kluster-signet-push.mjs` had three modes: `KLUSTER_SIGNET_OUTPUT` (the kluster deploy, through `kluster-chart-values.sh`), `KLUSTER_DRY_RUN=1` (its tests), and a direct `SyncBundle` push, with `KLUSTER_SIGNET_SECRETS=checkout` for the default namespace, which only `provision.sh`'s `push_bundles` ran. T-0325 deleted both. Remove the direct push (`push`, `tarGz`, `loadClient`, `call`), the checkout mode (`asInCheckout`, `checkoutSecrets`), and their imports; without `KLUSTER_SIGNET_OUTPUT` or a dry run the script dies naming them. Keep the dry run's output, which the harness and chart-values tests read. Reword the header, and the comments in `keep/src/lib/signet-stripe-config-store.ts` that cite the script's push or `tarGz` as precedent, to cite tower's `buildSecretArchive` and the chart's hook.

Waits for none: T-0325 and T-0326 are done. T-0327 waits for it, since `integration/README.md` describes the push.

## Done when

- The script has no push or checkout mode, and the harness and scripts tiers pass.
- No comment names the script's `tarGz` or its push.

## Notes
