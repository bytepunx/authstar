---
id: T-0218
type: task
nature: improvement
title: "Regression test: no SOPS file is committed under integration/ and no harness script reads one"
status: done
parent: S-0048
owner: bytepunx
created: 2026-11-28T00:01:59Z
updated: 2026-11-28T04:20:28Z
transitions:
  - to: ready
    at: 2026-11-28T04:20:08Z
    by: agent-S-0048
  - to: in-progress
    at: 2026-11-28T04:20:08Z
    by: agent-S-0048
  - to: done
    at: 2026-11-28T04:20:28Z
    by: agent-S-0048
stream: S-0048
tags: [integration, signet, test]
touches: [scripts/harness-config.test.mjs]
after: [T-0216, T-0217]
usage:
  source: log
  seconds: 20
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 8
      output: 1789
      cache_read: 433014
      cache_write: 16181
      cost: 0.2474
---
# T-0218 Regression test: no SOPS file is committed under integration/ and no harness script reads one

## Work

Add a test to `scripts/harness-config.test.mjs`, beside its I-0014 test `no harness script registers a git repository with signet`, that reproduces I-0042:

- `integration/.sops.yaml` and `integration/secrets/` do not exist in the checkout.
- No line outside a comment in a script under `integration/scripts/` or `scripts/` names `.sops.yaml` or `secrets/authstar/`. Skip this test file and `.md` files, as the I-0014 test does.

Extend the file's header comment to name I-0042. It waits for T-0216, so that it passes when it closes, and for T-0217, which rewords the script comments this test reads past. Check that it reproduces the cause: run it at the story's base commit, where it must fail on the files T-0216 deletes.

## Done when

- `node --test scripts/harness-config.test.mjs` passes on the story branch.
- The same test fails at the story's base commit, naming `integration/.sops.yaml` or `integration/secrets/`, and the task's `## Notes` record that run.
- `flai test scripts/harness-config.test.mjs` passes the `harness` tier.

## Notes
