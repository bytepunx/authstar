---
id: T-0566
type: task
nature: feature
title: clients/ruby is a sub-project with a test tier in a pinned Ruby image, and CI runs it on its minimum and the latest Ruby
status: done
parent: S-0136
owner: bytepunx
created: 2026-12-16T06:05:35Z
updated: 2026-12-22T10:20:15Z
transitions:
  - to: ready
    at: 2026-12-22T10:14:17Z
    by: agent-S-0136
  - to: in-progress
    at: 2026-12-22T10:14:17Z
    by: agent-S-0136
  - to: done
    at: 2026-12-22T10:20:15Z
    by: agent-S-0136
stream: S-0136
tags: [clients, ruby, ci, testing]
touches: [system-flow.yaml, scripts/test.sh, scripts/README.md, ".github/workflows/ci.yml", docs/contributors/index.md]
after: [T-0564]
usage:
  source: log
  seconds: 358
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 40
      output: 12194
      cache_read: 5291428
      cache_write: 70209
      cost: 1.8162
---
# T-0566 clients/ruby is a sub-project with a test tier in a pinned Ruby image, and CI runs it on its minimum and the latest Ruby

## Work

Add `clients/ruby` as a sub-project of kind `ruby` with `flai subproject add`, and a test tier in `system-flow.yaml` that runs `scripts/test.sh clients/ruby` on `clients/ruby/**` and `clients/conformance/**`. In `scripts/test.sh`, add `clients/ruby` to the known projects and a branch that runs `bundle install` and `bundle exec rake` through `scripts/run-in-image.sh` in a Ruby image pinned by tag, so the host needs no Ruby. Add a CI job to `.github/workflows/ci.yml`, started by changes under `clients/ruby` or `clients/conformance`, that runs the same on the minimum Ruby and the latest. Say in `docs/contributors/index.md` that `make test` covers it and needs Docker.

It waits for T-0564, so the tier has a gem to run. It shares no path with T-0565 or the Rack task, so they run together.

## Done when

- `flai test clients/ruby/lib/authstar/client/verifier.rb` runs the tier and passes.
- `flai check --strict` passes.

## Notes
