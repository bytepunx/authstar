---
id: T-0539
type: task
nature: improvement
title: The scripts tier finds and runs every script test, so flai test runs a new one without a list to edit
status: backlog
parent: S-0128
owner: bytepunx
created: 2026-12-16T06:01:06Z
updated: 2026-12-16T06:01:06Z
transitions: []
stream: S-0128
tags: [scripts, testing]
touches: [scripts/test.sh, scripts/lib-projects.sh, scripts/script-tests.test.sh, system-flow.yaml, scripts/README.md]
---
# T-0539 The scripts tier finds and runs every script test, so flai test runs a new one without a list to edit

## Work

Waits for nothing: it is the first layer.

- In `scripts/lib-projects.sh`, add a function that, given a folder, lists its script tests in a stable order: every `*.test.sh` and `test-*.sh`, leaving out the `harness` tier's (`golden-path-*.test.sh`) and `test-bounded.sh`, which is a runner, not a test.
- In `scripts/test.sh`, make the `scripts` name run each test that function lists for `scripts/`, in place of its fixed list. Run each through the shell its first line names (`sh` or `bash`), so no test needs its executable bit. Keep the `test.sh: <path>` line before each.
- Write `scripts/script-tests.test.sh`, which reproduces I-0108's gap in a temporary folder: a test file dropped in is listed and run without being named anywhere, a failing one fails the run naming it, and the harness tier's tests and `test-bounded.sh` are left out.
- In `system-flow.yaml`, replace the `scripts` tier's per-script entries with `scripts/*.sh`, keeping its other paths (`integration/config/authstar/**`, `integration/manifests/**`, `integration/values/**`, `integration/scripts/chronicle-tls-front.mjs`, `chart/values.yaml`, `chart/tools/aggregate-manifest.mjs`, `system-flow.yaml`).
- In `scripts/README.md`, say that `test.sh scripts` runs every script test it finds, and list `script-tests.test.sh`.

## Done when

- `flai test scripts/script-tests.test.sh` selects the `scripts` tier and passes.
- A test file added under `scripts/` with no other change is run by `flai test` on its path.
- Every test the fixed list ran still runs under the `scripts` name, and the `harness` tier's do not.

## Notes

Drafted by planner-S-0128. `flai guard` passes `flai test`, since it sees only the command line, so a tier that finds a new test is the way a task sub-agent runs it.
