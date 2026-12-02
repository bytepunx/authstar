---
id: T-0298
type: task
nature: feature
title: chart/hook/src/policies.ts reconciles ADR-0103's four signet policy grants against signet's list, with its tests
status: backlog
parent: S-0069
owner: bytepunx
created: 2026-11-29T13:46:50Z
updated: 2026-11-29T13:46:50Z
transitions: []
stream: S-0069
tags: [hook]
touches: [chart/hook/src/policies.ts, chart/hook/src/policies.test.ts]
---
# T-0298 chart/hook/src/policies.ts reconciles ADR-0103's four signet policy grants against signet's list, with its tests

## Work

First check that `@bytepunx/signet-client`'s admin client, at the version `chart/hook/package.json` pins, exposes `ListPolicies` and `CreatePolicy`; if it does not, stop and say so on a thread on the story, since a client upgrade widens the story. Write `chart/hook/src/policies.ts`: the four grants of ADR-0103 in one list (herald to tower, keep, and portcullis; tower to portcullis), each a SPIFFE ID `spiffe://<trustDomain>/ns/<releaseNamespace>/sa/<writer>` with `put` on `<signetNamespace>/<target>/*`, as `integration/scripts/provision.sh` makes them; and a function that lists the policies, creates each missing grant, leaves present ones, and throws a `ProvisionError` naming the grant on a refused create. Write `policies.test.ts` against a fake admin client: a fresh signet, some present, all present, and a refused create. It waits for nothing in this story.

## Done when

- `flai test chart/hook/src/policies.ts` passes with the four cases
- The grant list cites ADR-0103 and matches `integration/scripts/provision.sh`'s

## Notes
