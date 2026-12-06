---
id: T-0342
type: task
nature: remediation
title: The hook puts each service's values merged into the config signet holds, and a test shows an upgrade keeps a tenant tower wrote
status: done
parent: S-0077
owner: bytepunx
created: 2026-12-04T22:52:42Z
updated: 2026-12-05T23:46:34Z
transitions:
  - to: ready
    at: 2026-12-05T23:44:07Z
    by: agent-S-0077
  - to: in-progress
    at: 2026-12-05T23:44:07Z
    by: agent-S-0077
  - to: done
    at: 2026-12-05T23:46:34Z
    by: agent-S-0077
stream: S-0077
tags: [hook]
touches: [chart/hook/src/provision.ts, chart/hook/src/provision.test.ts, chart/hook/src/testing/fakeGitOpsClient.ts]
after: [T-0339]
usage:
  source: log
  seconds: 147
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 47
      output: 10876
      cache_read: 3423741
      cache_write: 50144
      cost: 1.2584
---
# T-0342 The hook puts each service's values merged into the config signet holds, and a test shows an upgrade keeps a tenant tower wrote

## Work

Reproduce I-0071 first: in `chart/hook/src/provision.test.ts`, give the fake GitOps client a portcullis config that holds a tenant tower wrote, with an `_admin` application and a rotated second key generation, and run `provisionService` with values whose `tenants` is `{}`. The test fails on main, since the put replaces the whole config. Then change `chart/hook/src/provision.ts`: take the content as well as the version from `GetServiceConfig`, put T-0339's merge of the values into it at that version, and on a version conflict read again and merge again, at most the number of times T-0338's ADR sets, failing as `PutServiceConfig` after the last. A missing config (`NOT_FOUND`) still puts the values at version 0. Leave the `SyncBundle` step as it is. Extend `chart/hook/src/testing/fakeGitOpsClient.ts` so `GetServiceConfig` answers content and a put at a stale version is refused, and update `chart/hook/src/runner.test.ts` where it asserts on what was put.

It waits for T-0339, whose merge it calls.

## Done when

- The reproduction passes: after a provision with `tenants: {}`, the tenant, its `_admin` application, and its key generations are in the config put
- A test covers the conflict retry and its limit, and a test covers a first install
- `flai test chart/hook` passes

## Notes
