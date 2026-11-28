---
id: T-0203
type: task
nature: remediation
title: "Harness check fails on an http:// tower URL, run by the scripts tier and the kluster deploy"
status: done
parent: S-0037
owner: bytepunx
created: 2026-11-27T23:42:46Z
updated: 2026-11-28T04:13:42Z
transitions:
  - to: ready
    at: 2026-11-28T04:12:00Z
    by: agent-S-0037
  - to: in-progress
    at: 2026-11-28T04:12:00Z
    by: agent-S-0037
  - to: done
    at: 2026-11-28T04:13:42Z
    by: agent-S-0037
stream: S-0037
tags: [integration, scripts, test]
touches: [scripts/check-harness-tower-urls.sh, scripts/check-harness-tower-urls.test.sh, scripts/test.sh, scripts/kluster-deploy.sh, system-flow.yaml, scripts/README.md]
after: [T-0201, T-0202]
usage:
  source: log
  seconds: 102
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 17
      output: 2549
      cache_read: 1659401
      cache_write: 16473
      cost: 0.5147
---
# T-0203 Harness check fails on an http:// tower URL, run by the scripts tier and the kluster deploy

## Work

Write `scripts/check-harness-tower-urls.sh`, POSIX `sh` under `set -eu`: it reads every file under `integration/config/authstar/` and `integration/manifests/` (or the folders given as arguments), finds each in-cluster tower URL (`tower.<namespace>.svc` or `tower.authstar.svc.cluster.local`, in a YAML value or an env `value:`), and exits non-zero naming the file and line of each that is not `https://`. It ignores comments and the public `localhost` URLs. This is the test that reproduces I-0006: on the tree before T-0201 and T-0202 it fails on herald.yaml, web.yaml, 16-web.yaml, and 15-steward.yaml.

Write `scripts/check-harness-tower-urls.test.sh`, in the style of `scripts/kluster-teardown.test.sh`: it builds fixture folders in a temporary directory and asserts the check fails on an `http://` tower URL, passes on `https://`, and passes over a comment and a localhost URL; then it runs the check on the real tree and asserts it passes. Run it from `scripts/test.sh`'s `scripts` project beside the other tests.

Call the check from `scripts/kluster-deploy.sh` before it seeds anything, so a deploy refuses a harness that points at tower over `http://`.

Waits for T-0201 and T-0202: its run on the real tree, and the deploy's preflight, pass only once both have changed the URLs.

## Done when

- `scripts/check-harness-tower-urls.sh` exits non-zero on a fixture with an `http://` tower URL, naming the file and line, and exits 0 on the real tree.
- `scripts/test.sh scripts` runs `scripts/check-harness-tower-urls.test.sh` and passes.
- `scripts/kluster-deploy.sh` runs the check before it seeds signet and stops when it fails.

## Notes
