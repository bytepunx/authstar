---
id: T-0383
type: task
nature: remediation
title: The tech stack records herald's pg pool and boot retry, the golden path passes step 5, and I-0057 is closed
status: backlog
parent: S-0081
owner: bytepunx
created: 2026-12-05T20:14:31Z
updated: 2026-12-05T20:14:31Z
transitions: []
stream: S-0081
tags: [herald]
touches: [design/tech/tech-stack.md, design/issues/I-0057-herald-crash-loops-at-boot-after-its-signet-coordinated-restart-consequent-s.md, design/issues/summary.md]
after: [T-0380]
---
# T-0383 The tech stack records herald's pg pool and boot retry, the golden path passes step 5, and I-0057 is closed

## Work

In `design/tech/tech-stack.md`, extend the paragraph that records tower's pool and I-0046: herald now asks for `consequent-postgres` `^2.1.0` and opens one pool built by its own `createPgPool`, with the same bounds. Add that consequent 2.0.1 caches a store adapter that failed to initialize and resolves a null instance, which is why herald's boot rebuilds consequent and seeds again within a bound (I-0057).

Deploy the story and run its kluster checks (`flai kluster deploy S-0081 --job`, then `flai checks run S-0081 --job`), and confirm golden-path step 5's herald restart wait passes.

Then close the issue: `flai issue close I-0057 --reason "<what fixed it>"`, naming the pool, `bootConsequent`, and the two specs that reproduce it.

It waits for T-0380, so the issue closes only once every test this story adds passes.

## Done when

- `design/tech/tech-stack.md` records herald's pool and the boot retry, and names I-0057.
- The story's kluster checks pass at its head, golden-path step 5 included.
- I-0057 is closed with a reason saying what fixed it.

## Notes
