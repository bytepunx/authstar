---
id: T-0573
type: task
nature: feature
title: clients/elixir is a sub-project with a test tier in a pinned Elixir image, and CI runs it on its minimum and the latest Elixir and OTP
status: done
parent: S-0137
owner: bytepunx
created: 2026-12-16T06:06:47Z
updated: 2026-12-18T17:34:01Z
transitions:
  - to: ready
    at: 2026-12-18T17:28:04Z
    by: agent-S-0137
  - to: in-progress
    at: 2026-12-18T17:28:04Z
    by: agent-S-0137
  - to: done
    at: 2026-12-18T17:34:01Z
    by: agent-S-0137
stream: S-0137
tags: [clients, elixir, ci, testing]
touches: [system-flow.yaml, scripts/test.sh, ".github/workflows/ci.yml", docs/contributors/index.md]
usage:
  source: log
  seconds: 357
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 35
      output: 12320
      cache_read: 3229435
      cache_write: 72887
      cost: 1.4193
---
# T-0573 clients/elixir is a sub-project with a test tier in a pinned Elixir image, and CI runs it on its minimum and the latest Elixir and OTP

## Work

Add `clients/elixir` as a sub-project of kind `elixir` with `flai subproject add`, and a test tier in `system-flow.yaml` that runs `scripts/test.sh clients/elixir` on `clients/elixir/**` and `clients/conformance/**`. In `scripts/test.sh`, add `clients/elixir` to the known projects and a branch that runs `mix deps.get`, `mix format --check-formatted`, `mix compile --warnings-as-errors`, and `mix test` through `scripts/run-in-image.sh` in an Elixir image pinned by tag, rather than the host's asdf Elixir, so every run uses one version. Add a CI job to `.github/workflows/ci.yml`, started by changes under `clients/elixir` or `clients/conformance`, that runs the same on the minimum Elixir and OTP and the latest. Say in `docs/contributors/index.md` that `make test` covers it and needs Docker.

It waits for T-0571, so the tier has a project to run. It shares no path with T-0572, so the two run together.

## Done when

- `flai test clients/elixir/lib/authstar_client/verifier.ex` runs the tier and passes.
- `flai check --strict` passes.

## Notes
