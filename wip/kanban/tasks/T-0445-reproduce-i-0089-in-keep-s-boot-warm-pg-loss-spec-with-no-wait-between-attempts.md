---
id: T-0445
type: task
nature: remediation
title: Reproduce I-0089 in keep's boot-warm-pg-loss spec with no wait between attempts, and drop its SELECT 1 workaround
status: in-progress
parent: S-0111
owner: bytepunx
created: 2026-12-09T00:17:18Z
updated: 2026-12-17T08:21:41Z
transitions:
  - to: ready
    at: 2026-12-17T08:21:41Z
    by: agent-S-0111
  - to: in-progress
    at: 2026-12-17T08:21:41Z
    by: agent-S-0111
stream: S-0111
tags: [keep]
touches: [keep/spec/integration/boot-warm-pg-loss.integration.spec.ts, keep/TESTING.md]
after: [T-0443]
---
# T-0445 Reproduce I-0089 in keep's boot-warm-pg-loss spec with no wait between attempts, and drop its SELECT 1 workaround

## Work

- Waits for T-0443: the case passes only against the patched consequent-postgres that task installs.
- In `keep/spec/integration/boot-warm-pg-loss.integration.spec.ts`, replace the `dbAdmin.query('SELECT 1')` round trip between attempts with no wait, in the third-attempt case and the give-up case, and remove the comments that name I-0089 as the reason for it.
- Add a case, or tighten the give-up case, that reproduces I-0089: after the event trigger drops a connection during a store's DDL, the next attempt with no wait takes a live connection, so the give-up case's last error is the actor store's `StoreUnavailableError` every time, not a search store's DDL error. Show that it fails against consequent-postgres 2.1.0 and passes against the patched release, and record both runs in this task's Notes.
- Run the spec several times in a row to show it holds with no race.
- Update the spec's entry under Boot tests in `keep/TESTING.md`: its case count, and that no wait between attempts is needed now.

## Done when

- The spec has no round trip between attempts and no I-0089 workaround comment.
- The reproducing case fails against 2.1.0 and passes against the patched release, both recorded in Notes.
- The spec passes 5 runs in a row, and `keep/TESTING.md` describes it as it is.

## Notes
