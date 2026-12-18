---
id: T-0598
type: task
nature: remediation
title: A steward e2e spec reproduces I-0115 by delaying steward's client bundle, and connects through the delay
status: backlog
parent: S-0143
owner: bytepunx
created: 2026-12-18T17:34:41Z
updated: 2026-12-18T17:34:48Z
transitions: []
stream: S-0143
tags: [steward, testing]
touches: [steward/tests/e2e/connect-under-load.spec.ts]
after: [T-0596]
---
# T-0598 A steward e2e spec reproduces I-0115 by delaying steward's client bundle, and connects through the delay

## Work

The story's first criterion asks for a test that reproduces the cause. A loaded host renders the Connect form late, and the reproduction can do the same on demand, without loading the shared host.

- Add `steward/tests/e2e/connect-under-load.spec.ts`. With `page.route`, delay the responses for steward's client bundle (`/_app/immutable/**`), so that the form renders well after the `load` event that `page.goto` returns on.
- Show that the delay reproduces I-0115: right after `goto`, a `fill` of the bearer token field with a short timeout does not find the field.
- Show that the fix holds: T-0596's `connect` still lands on `/tenants` through the same delay.
- Keep the delay a few seconds, so that the spec adds little to the steward tier.

This task waits for T-0596, whose helper it uses. It runs alongside T-0597: the two share no file.

## Done when

- The spec passes with `flai test steward/tests/e2e/connect-under-load.spec.ts`.
- Its Notes record that it fails with the render wait removed from `openConnect`, so it does catch the race.

## Notes
