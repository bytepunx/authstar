---
id: S-0136
type: story
nature: feature
title: A Ruby gem verifies the internal JWT, with Rack middleware and a Rails integration, and publishes to RubyGems
status: done
parent: E-0008
owner: bytepunx
created: 2026-12-16T06:05:09Z
updated: 2026-12-23T04:05:50Z
transitions:
  - to: ready
    at: 2026-12-22T08:48:33Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-22T10:00:56Z
    by: agent-S-0136
  - to: review
    at: 2026-12-22T10:47:20Z
    by: agent-S-0136
  - to: validate
    at: 2026-12-22T11:16:16Z
    by: flai
  - to: in-progress
    at: 2026-12-22T11:16:26Z
    by: flai
  - to: review
    at: 2026-12-22T11:26:47Z
    by: agent-S-0136
  - to: in-progress
    at: 2026-12-22T11:33:51Z
    by: bytepunx
  - to: review
    at: 2026-12-22T12:10:55Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-23T03:37:43Z
    by: bytepunx
  - to: review
    at: 2026-12-23T04:00:24Z
    by: agent-S-0136
  - to: validate
    at: 2026-12-23T04:00:34Z
    by: flai
  - to: done
    at: 2026-12-23T04:05:50Z
    by: bytepunx
tags: [clients, ruby]
topics: [jwt, documentation, release, ruby]
touches: [clients/ruby, clients/ruby/authstar-client.gemspec, clients/ruby/Gemfile, clients/ruby/Gemfile.lock, clients/ruby/Rakefile, clients/ruby/lib/authstar/client.rb, clients/ruby/lib/authstar/client/version.rb, clients/ruby/lib/authstar/client/claims.rb, clients/ruby/lib/authstar/client/errors.rb, clients/ruby/lib/authstar/client/verifier.rb, clients/ruby/lib/authstar/client/static_keys.rb, clients/ruby/lib/authstar/client/jwks_keys.rb, clients/ruby/lib/authstar/client/per_tenant_keys.rb, clients/ruby/lib/authstar/client/rack.rb, clients/ruby/lib/authstar/client/rails.rb, clients/ruby/test/test_helper.rb, clients/ruby/test/verifier_test.rb, clients/ruby/test/conformance_test.rb, clients/ruby/test/jwks_keys_test.rb, clients/ruby/test/per_tenant_keys_test.rb, clients/ruby/test/rack_test.rb, clients/ruby/test/rails_test.rb, system-flow.yaml, scripts/test.sh, scripts/README.md, ".github/workflows/ci.yml", docs/contributors/index.md, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-ruby.yml", docs/operators/index.md, clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md, design/issues/I-0126-two-steps-of-the-ruby-gem-s-release-path-could-not-be-checked-whether-release.md, design/issues/summary.md, design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md, design/issues/I-0128-a-story-s-rebase-merge-handed-to-the-merger-was-left-unsettled-the-merger-s-run.md]
after: [S-0127]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 4780
  priced_by: harness
  turns:
    - day: 2026-12-22
      ceremony: 5
      work: 85
    - day: 2026-12-23
      work: 61
  subagents:
    - type: fork
      runs: 7
      calls: 98
      cost: 8.0394
      last: 2026-12-22T10:27:55Z
    - type: verifier
      runs: 1
      calls: 6
      cost: 0.2002
      last: 2026-12-22T10:46:27Z
    - type: web-fetch
      runs: 1
      calls: 1
      cost: 0.0015
      last: 2026-12-22T10:31:44Z
  models:
    - model: claude-haiku-5-5
      input: 4
      output: 1356
      cache_read: 4251
      cache_write: 6451
      cost: 0.0015
    - model: claude-opus-5-5
      input: 536
      output: 162737
      cache_read: 70619287
      cache_write: 937007
      cost: 24.2395
    - model: claude-sonnet-5-5
      input: 14
      output: 4334
      cache_read: 204715
      cache_write: 54547
      cost: 0.2002
  strategic:
    - kind: orchestrator
      seconds: 116
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 46
          output: 363
          cache_read: 1339949
          cache_write: 464386
          cost: 1.9757
cost_of_delay:
  value: 52.29
  by: planner-E-0008
  at: 2026-12-16T06:11:47Z
forecast:
  duration: 1h45m
  delivery: 2026-12-22T16:14:00Z
  basis: "Its own forecast of 1h45m; 3rd in the pull order with an in-progress limit of 2, behind S-0135, S-0110 and S-0114."
  by: flai
  at: 2026-12-22T09:50:59Z
finalized:
  by: bytepunx
  at: 2026-12-22T08:47:34Z
---
# S-0136 A Ruby gem verifies the internal JWT, with Rack middleware and a Rails integration, and publishes to RubyGems

## Goal

A Ruby application behind portcullis verifies the internal JWT with a gem from this repository instead of hand-rolling it. `clients/` has no Ruby directory yet. The gem lives at `clients/ruby`, named `authstar-client` and required as `authstar/client`, with module `Authstar::Client`: one gem whose Rails integration loads only under Rails, as `clients/README.md` says for a language whose registry cannot link local sources.

It keeps the contract in `clients/conformance/README.md` and passes every vector there. Rack middleware covers every Rack application, Rails, Sinatra, Hanami, and Roda among them; Rails, the most used, gets an integration of its own.

## Acceptance criteria

- [x] The gem verifies an internal JWT as the contract says, returns frozen claims with `enrichment_status` as a value, `roles` and `permissions` apart, and an `email` helper, raises an error carrying the contract's reason code, and passes every vector in `clients/conformance` at the vector's time
- [x] It offers the contract's three key sources, a fixed JWKS URL, the per-tenant source with a resolver the caller gives, and static keys, each thread-safe for threaded servers such as Puma
- [x] Its Rack middleware puts the claims in the Rack env and answers as the contract says; its Rails integration configures that middleware from Rails configuration and gives controllers the claims and `require_authstar_role` and `require_authstar_permission` filters; each is tested for a valid, a degraded, an expired, a wrong-tenant, and a missing token, and a WebSocket upgrade request
- [x] `clients/ruby` is a sub-project in `system-flow.yaml` with a test tier that runs its tests and lint through `scripts/run-in-image.sh` in a pinned Ruby image, and CI runs them on the gem's declared minimum Ruby and the latest
- [x] It is a release-please component with a publish workflow that publishes to RubyGems through Trusted Publishing on its tag; registering the trusted publisher on RubyGems.org is listed in `docs/operators/index.md` as the operator's step
- [x] `clients/README.md` and `docs/developers/index.md` show a Rack and a Rails upstream verifying the token, `design/tech/tech-stack.md` records each dependency, and `design/system/overview.md`'s `clients` row names Ruby

## Tasks
- T-0564 The authstar-client gem verifies an internal JWT against static keys, returns frozen claims, and passes every conformance vector
- T-0565 The authstar-client gem fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS from its domain
- T-0566 clients/ruby is a sub-project with a test tier in a pinned Ruby image, and CI runs it on its minimum and the latest Ruby
- T-0567 Authstar::Client::Rack verifies the Bearer token in Rack middleware and puts the claims in the Rack env
- T-0568 The gem's Rails integration configures the Rack middleware from Rails config and gives controllers the claims and role and permission filters
- T-0569 The authstar-client gem is a release-please component that a workflow publishes to RubyGems through Trusted Publishing on its tag
- T-0570 clients/README.md and the developers guide show a Rack and a Rails upstream verifying the token, and tech-stack.md records the gem's dependencies

## Notes

Drafted by the planner for E-0008. The gem name is the planner's recommendation on the plan's thread. The host has no Ruby: the tier runs it in Docker, as S-0127's `scripts/run-in-image.sh` allows.

### Planning

Tasks and layers:

| Layer | Tasks | Why |
|-------|-------|-----|
| 1 | T-0564 | The gem, its claims, errors with their HTTP status, and verification against static keys |
| 2 | T-0565, T-0566, T-0567 | Key sources, the tier, and the Rack middleware all build on T-0564; no path in common |
| 3 | T-0568 | Rails; after T-0565, whose key sources it builds from config, and T-0567, whose middleware it inserts and which changes the gemspec before it |
| 4 | T-0569, T-0570 | Release and docs, once the gem is whole; no path in common |

Touches, and where each came from (none was declared before this plan):

| Touch | Source |
|-------|--------|
| `clients/ruby` (folder) | layout: a new directory. Kept as a folder touch because the agent may add files there, such as a lint config or fixtures, that no task can name yet; no other open story touches below it |
| `clients/ruby/*.gemspec`, `Gemfile`, `Gemfile.lock`, `Rakefile`, `lib/` and `test/` files | design: `clients/README.md` § Core; criteria 1 to 3 |
| `system-flow.yaml`, `scripts/test.sh`, `.github/workflows/ci.yml`, `docs/contributors/index.md` | layout: how S-0054 added the Rust crate's tier; criterion 4 |
| `scripts/README.md` | co-change (20%): it describes what `scripts/test.sh` runs |
| `clients/release-please-config.json`, `clients/.release-please-manifest.json`, `.github/workflows/publish-ruby.yml`, `docs/operators/index.md` | criterion 5 |
| `clients/README.md`, `docs/developers/index.md`, `design/tech/tech-stack.md`, `design/system/overview.md` | criterion 6 |

`flai touches suggest` also listed `integration/README.md`, `chart/README.md`, `portcullis/TESTING.md`, and the TypeScript packages' files. This story changes none of them.

`after`: S-0127. This story reads S-0127's contract (`clients/conformance/README.md`), its vectors (`clients/conformance/vectors.json` and `jwks.json`), and `scripts/run-in-image.sh`, which its tier runs.

Figures:

- Forecast: `flai forecast` gave 1h17m, the median 114 s per unit of size over 12 done large feature stories, times size 40. Raised to 1h45m. Ruby exists only in Docker here, and the Rails integration needs a minimal Rails application in the tests. The delivery is flai's play-out with the 28 minutes added.
- Cost of delay: 52.29 USD a week, `flai cod`'s share of E-0008's 500 USD a week penalty by this story's forecast. Kept, for the reason S-0127 gives.
- 2026-12-22T11:16:16Z: moved to validate: approved by bytepunx at 2026-12-22T11:10:50Z; flai serve pulled it into the validating lane validate, first in approval order among the eligible, the lane then holding 1 of its limit of 1 (ADR-0394)
- 2026-12-22T11:16:26Z: moved to in-progress: state job S-0136-20261222T111626Z on entering validate: the rebase stopped on conflicts in .github/workflows/ci.yml, docs/contributors/index.md, scripts/README.md and 2 more: the rebase of story/S-0136 onto main stopped on conflicts in .github/workflows/ci.yml, docs/contributors/index.md, scripts/README.md, scripts/test.sh, system-flow.yaml, which flai aborted, so the branch is as it was; its output is in /home/alex/git/bytepunx/authstar/.flai-cache/verify/jobs/S-0136.state.log
- 2026-12-22T11:33:51Z: moved to in-progress: Failed rebase
- 2026-12-23T03:37:43Z: moved to in-progress: failed rebase
- 2026-12-23T04:00:34Z: moved to validate: approved by bytepunx at 2026-12-22T12:25:09Z; flai serve pulled it into the validating lane validate, first in approval order among the eligible, the lane then holding 1 of its limit of 1 (ADR-0394)
