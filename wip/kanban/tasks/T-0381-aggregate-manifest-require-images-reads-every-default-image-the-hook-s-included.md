---
id: T-0381
type: task
nature: remediation
title: aggregate-manifest --require-images reads every default image, the hook's included, anonymously and before any skip
status: done
parent: S-0088
owner: bytepunx
created: 2026-12-05T20:14:30Z
updated: 2026-12-07T22:34:05Z
transitions:
  - to: ready
    at: 2026-12-07T22:31:38Z
    by: agent-S-0088
  - to: in-progress
    at: 2026-12-07T22:31:38Z
    by: agent-S-0088
  - to: done
    at: 2026-12-07T22:34:05Z
    by: agent-S-0088
stream: S-0088
tags: [chart, release]
touches: [chart/tools/aggregate-manifest.mjs, scripts/aggregate-manifest.test.sh, scripts/test.sh, system-flow.yaml, chart/README.md]
usage:
  source: log
  seconds: 147
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 29
      output: 10173
      cache_read: 1924168
      cache_write: 62088
      cost: 1.0851
---
# T-0381 aggregate-manifest --require-images reads every default image, the hook's included, anonymously and before any skip

## Work

Make the guard `scripts/chart-package.sh` relies on run. Today `chart/tools/aggregate-manifest.mjs --require-images` skips a service whose `signet.namespace` is empty before it reads the image. Every service in `chart/values.yaml` has `signet: {}`, so the `chart/v0.1.0` release checked no image. The hook's image is not checked at all.

- With `--require-images`, read each of the nine default images, the eight services' and the hook's (`hook.image.repository` with `hook.image.tag` or `imageTags.hook`), before any skip. Leave what `manifest.json` holds unchanged: the signet-namespace skip still decides which services it lists.
- Read anonymously: run `crane` with an empty `DOCKER_CONFIG`, so a private repository fails as it does for an operator with no Docker Hub login.
- Add `--wait <seconds>`: retry an image that cannot be read until the bound passes, then fail naming it. The default is no wait. T-0384 passes it from `scripts/chart-package.sh`.
- Add `scripts/aggregate-manifest.test.sh`. It stubs `crane` and `yq` on `PATH`, so it needs `node` but no network. It reproduces I-0070: values with `signet: {}` and one unreadable image fail naming that image; an unreadable hook image fails; all readable passes; `--wait` retries until the stub answers, and fails naming the image once the bound passes.
- Run the test from `scripts/test.sh` with the `scripts` tier's other tests, and add the test and `chart/tools/aggregate-manifest.mjs` to that tier's `paths` in `system-flow.yaml`.
- Update `--require-images` and `--wait` in `chart/README.md`.

Waits for no task: it is the first layer.

## Done when

- `scripts/aggregate-manifest.test.sh` fails against the script as it is on main, and passes after the change.
- `flai test chart/tools/aggregate-manifest.mjs scripts/aggregate-manifest.test.sh` passes.
- `node chart/tools/aggregate-manifest.mjs --check` still answers as it did on main for the committed `manifest.json`.

## Notes
