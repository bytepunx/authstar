---
id: T-0169
type: task
nature: remediation
title: The golden-path scenario rotates the new tenant's identity-hash key and finds no prune failure in tower's log
status: done
parent: S-0029
owner: bytepunx
created: 2026-11-14T10:10:39Z
updated: 2026-11-29T07:44:32Z
transitions:
  - to: ready
    at: 2026-11-29T07:23:17Z
    by: agent-S-0029
  - to: in-progress
    at: 2026-11-29T07:23:17Z
    by: agent-S-0029
  - to: done
    at: 2026-11-29T07:44:32Z
    by: agent-S-0029
stream: S-0029
tags: [tower, integration]
touches: [integration/scripts/scenario-golden-path.sh, integration/README.md]
after: [T-0166]
usage:
  source: log
  seconds: 1275
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 163
      output: 38351
      cache_read: 13488066
      cache_write: 176223
      cost: 4.6633
---
# T-0169 The golden-path scenario rotates the new tenant's identity-hash key and finds no prune failure in tower's log

## Work

This task waits for T-0166, because it checks on a real signet the rotate-keys behavior T-0166 builds. I-0025 was found live; the fake never refused GetServiceConfig until S-0017 taught it to.

In `integration/scripts/scenario-golden-path.sh`, after the scenario provisions its tenant, call `POST /operator/tenants/<slug>/rotate-keys` with `{ "keys": ["identity-hash"] }` and tower's operator token. Assert the answer is 200 with the key in `rotated`. Then assert tower's log since the call holds no `pruning past-retention key generations failed` and no `GetServiceConfig`. Rotate identity-hash only: it is the one generations array provisioning writes. Describe the step in `integration/README.md`.

Deploy the story to its kluster namespace and run its checks with `flai kluster deploy S-0029 --job` and `flai checks run S-0029 --job`, and record the outcome in this task's Notes.

## Done when

- The scenario's rotate step passes on the story's kluster namespace.
- `integration/README.md` describes the step.
- `flai test` passes on the changed paths.

## Notes

Live, 2026-11-29: the first deploy at d184232c passed both I-0025 checks (rotation 200, identity-hash rotated; tower's log since the call held no prune failure and no GetServiceConfig), then failed: portcullis began no signet-coordinated restart within 120s after the rotation, so the required wait died (I-0061, recorded). With the wait in the settle window, the deploy and checks at b0699ca9 passed: golden path 33 passed, 0 failed, 0 skipped (checks log /home/alex/.flai/serve/checks/S-0029-20261129T074053Z.log).
