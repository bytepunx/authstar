---
id: T-0569
type: task
nature: feature
title: The authstar-client gem is a release-please component that a workflow publishes to RubyGems through Trusted Publishing on its tag
status: done
parent: S-0136
owner: bytepunx
created: 2026-12-16T06:05:53Z
updated: 2026-12-22T10:32:18Z
transitions:
  - to: ready
    at: 2026-12-22T10:27:12Z
    by: agent-S-0136
  - to: in-progress
    at: 2026-12-22T10:27:12Z
    by: agent-S-0136
  - to: done
    at: 2026-12-22T10:32:18Z
    by: agent-S-0136
stream: S-0136
tags: [clients, ruby, release, ci]
touches: [clients/ruby/authstar-client.gemspec, clients/ruby/lib/authstar/client/version.rb, clients/ruby/LICENSE, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-ruby.yml", docs/operators/index.md]
after: [T-0568]
usage:
  source: log
  seconds: 306
  estimated: true
  priced_by: harness
  models:
    - model: claude-haiku-5-5
      input: 2
      output: 678
      cache_read: 2126
      cache_write: 3226
      cost: 0.0008
    - model: claude-opus-5-5
      input: 29
      output: 10743
      cache_read: 3432653
      cache_write: 38426
      cost: 1.1634
---
# T-0569 The authstar-client gem is a release-please component that a workflow publishes to RubyGems through Trusted Publishing on its tag

## Work

Give the gemspec the metadata RubyGems shows (summary, license, homepage, source and changelog URIs, the files it ships, `rubygems_mfa_required`). Add `ruby` to `clients/release-please-config.json` as a `ruby` component whose version file is `lib/authstar/client/version.rb`, and to the manifest at `0.1.0`. Write `.github/workflows/publish-ruby.yml`: on the component's tag, test, build the gem, and push it to RubyGems through Trusted Publishing, with no API key. In `docs/operators/index.md`, list registering the trusted publisher on RubyGems.org, a pending one for a first release, as the operator's one-time step. Check that `authstar-client` is free on RubyGems; if it is taken, ask on the story's thread before going on.

It waits for T-0568, the last code change, and changes the gemspec after it.

## Done when

- `gem build authstar-client.gemspec` gives a gem that installs and requires in a clean Ruby.
- The operators guide names the gem and the step.

## Notes
