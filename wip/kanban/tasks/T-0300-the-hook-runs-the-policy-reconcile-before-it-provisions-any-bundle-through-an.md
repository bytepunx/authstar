---
id: T-0300
type: task
nature: feature
title: The hook runs the policy reconcile before it provisions any bundle, through an admin client built from its operator token
status: backlog
parent: S-0069
owner: bytepunx
created: 2026-11-29T13:47:06Z
updated: 2026-11-29T13:47:06Z
transitions: []
stream: S-0069
tags: [hook]
touches: [chart/hook/src/runner.ts, chart/hook/src/runner.test.ts, chart/hook/src/index.ts]
after: [T-0298, T-0299]
---
# T-0300 The hook runs the policy reconcile before it provisions any bundle, through an admin client built from its operator token

## Work

In `chart/hook/src/index.ts`, build the signet admin client from the same address and operator token the GitOps client uses. In `runner.ts`, run the policy reconcile first when `hook.policies.create` is on, log each grant created or found, and stop before any `PutServiceConfig` when it throws. Extend `runner.test.ts`: the reconcile runs before the first bundle, a refused grant stops the run with no bundle written, and the switch off skips it. It waits for the policies module and the config fields it calls.

## Done when

- `flai test chart/hook/src/runner.ts` passes with the three new cases and every existing one
- The hook's log for a run names each of the four grants as created or present

## Notes
