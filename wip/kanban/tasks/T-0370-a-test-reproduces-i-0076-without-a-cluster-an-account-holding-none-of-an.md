---
id: T-0370
type: task
nature: remediation
title: "A test reproduces I-0076 without a cluster: an account holding none of an accepted invite's grants gets each one, and no other case grants anything"
status: backlog
parent: S-0090
owner: bytepunx
created: 2026-12-05T20:13:43Z
updated: 2026-12-05T20:13:43Z
transitions: []
stream: S-0090
tags: [integration]
touches: [scripts/golden-path-admin-grants.test.sh, scripts/test.sh, system-flow.yaml, scripts/README.md]
after: [T-0368]
---
# T-0370 A test reproduces I-0076 without a cluster: an account holding none of an accepted invite's grants gets each one, and no other case grants anything

## Work

Waits for T-0368: it tests `ensure_admin_grants` in `integration/scripts/lib-admin-grants.sh`, which T-0368 writes.

Write `scripts/golden-path-admin-grants.test.sh`, POSIX `sh` under `set -eu`, like `scripts/kluster-signet-forward.test.sh`. Source the helper with a fake tower in place of the operator API: a stub `curl` first on `PATH`, or a small local server, that answers the invite and account reads from fixtures and records each grant posted.

Cases:

- I-0076's state: an `accepted` invite carrying 21 permissions and an account holding none. All 21 are posted, each once.
- An account holding some of them gets only the rest.
- An account holding them all gets no post.
- A `pending` invite gets no post.
- A grant the fake tower answers 400 fails the helper, naming the status.

Run it from `scripts/test.sh`'s `harness` branch, add it to the `harness` tier's `paths` in `system-flow.yaml` so that `flai test` selects it, and list it in `scripts/README.md`.

## Done when

- [ ] The test fails against the scenario as it was before T-0368, or against a helper that grants nothing, and passes against T-0368's helper.
- [ ] `scripts/test.sh harness` runs it, and `flai test scripts/golden-path-admin-grants.test.sh` selects the `harness` tier.
- [ ] `scripts/README.md` lists it, and `shellcheck` passes on it.

## Notes
