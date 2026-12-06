---
id: T-0338
type: task
nature: research
title: An ADR decides how the hook merges each service's values into the config signet holds, and records that SyncBundle deletes no secret
status: done
parent: S-0077
owner: bytepunx
created: 2026-12-04T22:52:19Z
updated: 2026-12-05T23:42:18Z
transitions:
  - to: ready
    at: 2026-12-05T23:40:33Z
    by: agent-S-0077
  - to: in-progress
    at: 2026-12-05T23:40:33Z
    by: agent-S-0077
  - to: done
    at: 2026-12-05T23:42:18Z
    by: agent-S-0077
stream: S-0077
tags: [hook]
touches: [design/adrs/README.md, design/adrs/0120-the-chart-s-hook-merges-each-service-s-values-into-the-config-signet-holds.md]
usage:
  source: log
  seconds: 105
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 31
      output: 7152
      cache_read: 2251564
      cache_write: 32976
      cost: 0.8276
---
# T-0338 An ADR decides how the hook merges each service's values into the config signet holds, and records that SyncBundle deletes no secret

## Work

The goal asks for a fix proposed from I-0071's instance before it is built. Read what writes into a service's config besides the hook: tower's `PatchServiceConfig` calls in `tower/src/routes/provisioning.ts`, `admin-console.ts`, `adopt-tenant.ts`, and `rotate-keys.ts`, and any in keep or herald. List each path they write. Check the bundle half against signet's `SyncBundle` contract: what `integration/README.md` and `keep/src/lib/signet-stripe-config-store.ts` record, and `@bytepunx/signet-client`'s own docs. Then write the ADR with `flai adr new`, refining ADR-0104, deciding:

- that the hook reads the current config with `GetServiceConfig`, merges the values into it, and puts the result at the version it read, re-reading on a version conflict a bounded number of times
- the merge rule: a key only signet holds is kept; values win where they set a key; the paths tower owns, each tenant's `sessionKeyGenerations`, `internalKeyGenerations`, and `identityHashKeyGenerations`, keep what signet holds once present; an upgrade deletes no key, so removing a tenant from the values does not remove it
- that `SyncBundle` adds or updates and never deletes, with the evidence, so the bundle half of I-0071 does not occur

The number and slug in this task's touches are predicted; `flai adr new` sets them. It waits for nothing: it is the first layer, and the tasks after it build what it decides.

## Done when

- The ADR is accepted in `design/adrs/`, names every path tower writes into portcullis's config, and states the merge rule and the conflict retry
- It says, with the evidence, whether the hook's `SyncBundle` can delete a secret tower wrote
- `design/adrs/README.md` lists it, and `flai check --strict` passes

## Notes
