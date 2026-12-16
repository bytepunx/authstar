---
id: T-0569
type: task
nature: feature
title: The authstar-client gem is a release-please component that a workflow publishes to RubyGems through Trusted Publishing on its tag
status: backlog
parent: S-0136
owner: bytepunx
created: 2026-12-16T06:05:53Z
updated: 2026-12-16T06:05:53Z
transitions: []
stream: S-0136
tags: [clients, ruby, release, ci]
touches: [clients/ruby/authstar-client.gemspec, clients/ruby/lib/authstar/client/version.rb, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-ruby.yml", docs/operators/index.md]
after: [T-0568]
---
# T-0569 The authstar-client gem is a release-please component that a workflow publishes to RubyGems through Trusted Publishing on its tag

## Work

Give the gemspec the metadata RubyGems shows (summary, license, homepage, source and changelog URIs, the files it ships, `rubygems_mfa_required`). Add `ruby` to `clients/release-please-config.json` as a `ruby` component whose version file is `lib/authstar/client/version.rb`, and to the manifest at `0.1.0`. Write `.github/workflows/publish-ruby.yml`: on the component's tag, test, build the gem, and push it to RubyGems through Trusted Publishing, with no API key. In `docs/operators/index.md`, list registering the trusted publisher on RubyGems.org, a pending one for a first release, as the operator's one-time step. Check that `authstar-client` is free on RubyGems; if it is taken, ask on the story's thread before going on.

It waits for T-0568, the last code change, and changes the gemspec after it.

## Done when

- `gem build authstar-client.gemspec` gives a gem that installs and requires in a clean Ruby.
- The operators guide names the gem and the step.

## Notes
