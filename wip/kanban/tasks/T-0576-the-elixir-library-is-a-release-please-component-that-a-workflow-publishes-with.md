---
id: T-0576
type: task
nature: feature
title: The Elixir library is a release-please component that a workflow publishes with its docs to Hex on its tag
status: done
parent: S-0137
owner: bytepunx
created: 2026-12-16T06:07:09Z
updated: 2026-12-18T17:59:05Z
transitions:
  - to: ready
    at: 2026-12-18T17:55:30Z
    by: agent-S-0137
  - to: in-progress
    at: 2026-12-18T17:55:30Z
    by: agent-S-0137
  - to: done
    at: 2026-12-18T17:59:05Z
    by: agent-S-0137
stream: S-0137
tags: [clients, elixir, release, ci]
touches: [clients/elixir/mix.exs, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-elixir.yml", docs/operators/index.md, clients/elixir/README.md, clients/elixir/mix.lock]
after: [T-0575]
usage:
  source: log
  seconds: 215
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 41
      output: 15917
      cache_read: 3558347
      cache_write: 48185
      cost: 1.3367
---
# T-0576 The Elixir library is a release-please component that a workflow publishes with its docs to Hex on its tag

## Work

Give `mix.exs` the `package` and `docs` metadata Hex and HexDocs show (description, licenses, links, the files it ships) and `ex_doc` as a dev dependency. Add `elixir` to `clients/release-please-config.json` as an `elixir` component and to the manifest at `0.1.0`. Write `.github/workflows/publish-elixir.yml`: on the component's tag, test, then `mix hex.publish --yes` with the package and its docs, authenticated by a `HEX_API_KEY` repository secret. In `docs/operators/index.md`, list the operator's one-time steps: the Hex account or organization that owns `authstar_client`, and a write-scoped API key stored as that secret. Check that `authstar_client` is free on Hex; if it is taken, ask on the story's thread before going on.

It waits for T-0575, the last code change, and changes `mix.exs` after it.

## Done when

- `mix hex.build` succeeds and `mix docs` builds the docs with no warning.
- The operators guide names the package, the secret, and the steps.

## Notes
