---
id: T-0354
type: task
nature: remediation
title: Close I-0075, naming S-0071's fix and S-0080's test
status: backlog
parent: S-0080
owner: bytepunx
created: 2026-12-05T19:38:13Z
updated: 2026-12-05T19:38:17Z
transitions: []
stream: S-0080
tags: [integration]
touches: [design/issues/I-0075-two-golden-path-runs-at-once-share-fixed-local-ports-so-one-run-s-port-forwards.md, design/issues/summary.md]
after: [T-0353]
---
# T-0354 Close I-0075, naming S-0071's fix and S-0080's test

## Work

Close I-0075 once the test that guards its fix passes. It waits for T-0353, since the reason names that test and the close must not come before it passes.

Run `flai issue close I-0075 --reason "<reason>"`, the reason saying that fd2b8bb2 (S-0071) made `port_forward` take the first free local port and wait for kubectl's own `Forwarding from` line, and that `scripts/golden-path-port-forward.test.sh` (S-0080) reproduces the shared-port case without a cluster. Update `design/issues/summary.md` only if `flai issue close` leaves it stale.

## Done when

- `flai issue show I-0075` gives status closed with that reason.
- `flai check --strict` is clean.

## Notes
