---
id: T-0394
type: task
nature: remediation
title: Run the harness tier's tests under the bound and the new test in the scripts tier
status: done
parent: S-0093
owner: bytepunx
created: 2026-12-06T07:25:05Z
updated: 2026-12-07T22:53:09Z
transitions:
  - to: ready
    at: 2026-12-07T22:50:23Z
    by: agent-S-0093
  - to: in-progress
    at: 2026-12-07T22:50:23Z
    by: agent-S-0093
  - to: done
    at: 2026-12-07T22:53:09Z
    by: agent-S-0093
stream: S-0093
tags: [scripts, harness, testing]
touches: [scripts/test.sh, system-flow.yaml, scripts/README.md]
after: [T-0392]
usage:
  source: log
  seconds: 166
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 17
      output: 3440
      cache_read: 1200833
      cache_write: 19379
      cost: 0.4567
---
# T-0394 Run the harness tier's tests under the bound and the new test in the scripts tier

## Work

Second layer: it waits for T-0392, whose `scripts/test-bounded.sh` it calls and whose test it adds to the `scripts` tier.

- In `scripts/test.sh`, run the `harness` arm's `node --test scripts/harness-config.test.mjs` and `bash scripts/golden-path-port-forward.test.sh` through `scripts/test-bounded.sh`. Take each limit from an environment variable with a default well above the file's usual run time on this host (measure it: run each three times and set the default to a few times the slowest), and name the variable in the script's usage comment.
- In the `scripts` arm, run `sh scripts/test-bounded.test.sh`, as D-0067 asks of every shell test under `scripts/`.
- With `flai manifest set`, as the story's agent and not a task sub-agent (D-0139): add `scripts/test-bounded.sh` and `scripts/test-bounded.test.sh` to the `scripts` tier's paths, and `scripts/test-bounded.sh` to the `harness` tier's. Run `flai check --strict` after.
- In `scripts/README.md`, add rows for `test-bounded.sh` and `test-bounded.test.sh`, and update the `test.sh` row and the `harness-config.test.mjs` and `golden-path-port-forward.test.sh` rows to say they run under the bound.

## Done when

- `flai test scripts/test-bounded.sh` runs the `scripts` and `harness` tiers, and both pass.
- With a throwaway test that leaves a socket open added to `scripts/harness-config.test.mjs` in the worktree and the limit set low, `flai test scripts/harness-config.test.mjs` fails within the limit and its findings name the file; the throwaway test is removed before the commit.
- `flai check --strict` is clean.

## Notes
