---
id: T-0298
type: task
nature: feature
title: chart/hook/src/policies.ts reconciles ADR-0103's four signet policy grants against signet's list, with its tests
status: done
parent: S-0069
owner: bytepunx
created: 2026-11-29T13:46:50Z
updated: 2026-12-03T21:03:02Z
transitions:
  - to: ready
    at: 2026-12-03T21:00:43Z
    by: agent-S-0069
  - to: in-progress
    at: 2026-12-03T21:00:43Z
    by: agent-S-0069
  - to: done
    at: 2026-12-03T21:03:02Z
    by: agent-S-0069
stream: S-0069
tags: [hook]
touches: [chart/hook/src/policies.ts, chart/hook/src/policies.test.ts, chart/hook/src/testing/fakeAdminClient.ts]
usage:
  source: log
  seconds: 139
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 22
      output: 5064
      cache_read: 1761363
      cache_write: 25395
      cost: 0.6406
---
# T-0298 chart/hook/src/policies.ts reconciles ADR-0103's four signet policy grants against signet's list, with its tests

## Work

First check that `@bytepunx/signet-client`'s admin client, at the version `chart/hook/package.json` pins, exposes `ListPolicies` and `CreatePolicy`; if it does not, stop and say so on a thread on the story, since a client upgrade widens the story. Write `chart/hook/src/policies.ts`: the four grants of ADR-0103 in one list (herald to tower, keep, and portcullis; tower to portcullis), each a SPIFFE ID `spiffe://<trustDomain>/ns/<releaseNamespace>/sa/<writer>` with `put` on `<signetNamespace>/<target>/*`, as `integration/scripts/provision.sh` makes them; and a function that lists the policies, creates each missing grant, leaves present ones, and throws a `ProvisionError` naming the grant on a refused create. Write `policies.test.ts` against a fake admin client: a fresh signet, some present, all present, and a refused create. It waits for nothing in this story.

## Done when

- `flai test chart/hook/src/policies.ts` passes with the four cases
- The grant list cites ADR-0103 and matches `integration/scripts/provision.sh`'s

## Notes
