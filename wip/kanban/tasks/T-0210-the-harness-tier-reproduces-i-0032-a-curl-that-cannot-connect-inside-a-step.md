---
id: T-0210
type: task
nature: remediation
title: "The harness tier reproduces I-0032: a curl that cannot connect inside a step ends in a FAIL line"
status: done
parent: S-0043
owner: bytepunx
created: 2026-11-27T23:54:26Z
updated: 2026-11-28T04:41:30Z
transitions:
  - to: ready
    at: 2026-11-28T04:40:20Z
    by: agent-S-0043
  - to: in-progress
    at: 2026-11-28T04:40:20Z
    by: agent-S-0043
  - to: done
    at: 2026-11-28T04:41:30Z
    by: agent-S-0043
stream: S-0043
tags: [integration, testing]
touches: [scripts/harness-config.test.mjs, scripts/README.md]
after: [T-0208]
usage:
  source: log
  seconds: 70
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 16
      output: 110
      cache_read: 1031335
      cache_write: 17514
      cost: 0.4041
---
# T-0210 The harness tier reproduces I-0032: a curl that cannot connect inside a step ends in a FAIL line

## Work

Add test cases to `scripts/harness-config.test.mjs`, the harness tier's test. Changes under `integration/scripts/` already select that tier, and adding a case there leaves `scripts/test.sh` and the manifest's tiers as they are. Use no cluster and no network beyond the loopback.

- Run `bash` on a short script that sources `integration/scripts/lib.sh` under `set -euo pipefail`, calls `trap_step_failure` and `step "step 1/6: tenant provisioning"`, and assigns the output of `curl -sk https://127.0.0.1:<port>/tenants -w '\n%{http_code}'` to a variable, as step 1 does. Use a port nothing listens on: bind one and close it first. Assert that the run exits non-zero, and that its stderr holds a `FAIL:` line naming the step and exit code 7. Before T-0208 this script stopped with no `FAIL:` line, which is I-0032.
- Assert that `integration/scripts/scenario-golden-path.sh` calls `trap_step_failure`, and that it has no `log "step` heading left that `step` does not name, so the scenario cannot drop the trap unnoticed.

Skip the first case, saying why, when `curl` or `bash` is not on `PATH`. Update the file's opening comment and its row in `scripts/README.md` to say it covers I-0032 too.

This task waits for T-0208, whose helpers it runs.

## Done when

- `node --test scripts/harness-config.test.mjs` passes with the new cases.
- The first case fails against a `lib.sh` with no `trap_step_failure`.
- `scripts/README.md`'s row for `harness-config.test.mjs` names I-0032.
- `flai test scripts/harness-config.test.mjs` passes.

## Notes
