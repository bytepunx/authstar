---
id: T-0396
type: task
nature: remediation
title: Close I-0058 naming the bound that fixed it
status: backlog
parent: S-0093
owner: bytepunx
created: 2026-12-06T07:25:11Z
updated: 2026-12-06T07:25:11Z
transitions: []
stream: S-0093
tags: [issues]
touches: [design/issues/I-0058-flai-test-has-no-time-limit-so-a-harness-test-that-leaves-a-socket-open-holds.md]
after: [T-0394]
---
# T-0396 Close I-0058 naming the bound that fixed it

## Work

Third layer: it waits for T-0394, since the issue is closed only once the `harness` tier runs under the bound.

- Run `flai issue close I-0058 --reason "<reason>"`, the reason naming `scripts/test-bounded.sh`, the `harness` tier's limits and their variables, and `scripts/test-bounded.test.sh` as the test that reproduces the hang.
- Tick both criteria of S-0093 with `flai criteria tick` once each is verified.

## Done when

- I-0058's status is closed and its file carries the reason.
- `flai check --strict` is clean.

## Notes
