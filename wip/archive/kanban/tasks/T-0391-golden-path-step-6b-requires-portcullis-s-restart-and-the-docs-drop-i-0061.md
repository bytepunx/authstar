---
id: T-0391
type: task
nature: remediation
title: Golden-path step 6b requires portcullis's restart and the docs drop I-0061
status: done
parent: S-0083
owner: bytepunx
created: 2026-12-05T20:15:38Z
updated: 2026-12-07T21:35:23Z
transitions:
  - to: ready
    at: 2026-12-07T21:34:31Z
    by: agent-S-0083
  - to: in-progress
    at: 2026-12-07T21:34:32Z
    by: agent-S-0083
  - to: done
    at: 2026-12-07T21:35:23Z
    by: agent-S-0083
stream: S-0083
tags: [integration, portcullis]
touches: [integration/scripts/scenario-golden-path.sh, integration/README.md, docs/operators/install.md]
after: [T-0390]
usage:
  source: log
  seconds: 51
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 12
      output: 1301
      cache_read: 668954
      cache_write: 8730
      cost: 0.2297
---
# T-0391 Golden-path step 6b requires portcullis's restart and the docs drop I-0061

## Work

This task waits for T-0390: step 6b can require the restart only once the fix makes it happen.

- In `integration/scripts/scenario-golden-path.sh`, step 6b's `wait_for_signet_restart` for portcullis gets the fifth argument `required`, as step 5's waits have. Rewrite the comment above the step, which cites I-0061 as the reason it keeps the settle window. This is the regression test for I-0061: the run dies naming portcullis when no restart begins.
- In `integration/README.md`, update step 6b's row in the restart-wait table, the paragraph that lists the waits keeping the settle window, and the section "Step 6b: tower's tenant key rotation", so that none says portcullis begins no restart.
- In `docs/operators/install.md`, remove I-0061's row from the known-issues table.
- Close the issue with `flai issue close I-0061 --reason "<what fixed it, with the commit>"`, which writes the issue and `design/issues/summary.md`.

## Done when

- `flai checks run S-0083 --job` passes on the story's namespace with step 6b's wait `required`.
- `bash -n` and shellcheck pass on the scenario, and the markdown lint passes on both documents.
- I-0061 is closed, its reason names the fix, and no document but the issue calls I-0061 open.

## Notes
