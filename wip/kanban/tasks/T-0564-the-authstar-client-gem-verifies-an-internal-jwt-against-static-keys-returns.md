---
id: T-0564
type: task
nature: feature
title: The authstar-client gem verifies an internal JWT against static keys, returns frozen claims, and passes every conformance vector
status: done
parent: S-0136
owner: bytepunx
created: 2026-12-16T06:05:18Z
updated: 2026-12-22T10:14:01Z
transitions:
  - to: ready
    at: 2026-12-22T10:02:08Z
    by: agent-S-0136
  - to: in-progress
    at: 2026-12-22T10:02:11Z
    by: agent-S-0136
  - to: done
    at: 2026-12-22T10:14:01Z
    by: agent-S-0136
stream: S-0136
tags: [clients, ruby]
touches: [clients/ruby/authstar-client.gemspec, clients/ruby/Gemfile, clients/ruby/Gemfile.lock, clients/ruby/Rakefile, clients/ruby/lib/authstar/client.rb, clients/ruby/lib/authstar/client/version.rb, clients/ruby/lib/authstar/client/claims.rb, clients/ruby/lib/authstar/client/errors.rb, clients/ruby/lib/authstar/client/verifier.rb, clients/ruby/lib/authstar/client/static_keys.rb, clients/ruby/test/test_helper.rb, clients/ruby/test/verifier_test.rb, clients/ruby/test/conformance_test.rb, clients/ruby/.gitignore, clients/ruby/.rubocop.yml, clients/ruby/README.md]
usage:
  source: log
  seconds: 710
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 54
      output: 19584
      cache_read: 6257491
      cache_write: 70047
      cost: 2.1208
---
# T-0564 The authstar-client gem verifies an internal JWT against static keys, returns frozen claims, and passes every conformance vector

## Work

Create the gem at `clients/ruby`: `authstar-client.gemspec` (the oldest Ruby release still maintained upstream as its minimum), a `Gemfile` and lock, and a `Rakefile` whose default task runs the tests and the lint. Choose a maintained JWT gem with ES256 and JWK support, and say why in the gem's README section.

Write frozen claims, `Authstar::Client::Error` with the contract's reason code and the HTTP status it gives (401, or 503 for `key-resolution-failed`), a key-source duck type, static keys from a JWKS document, and `Authstar::Client.verify_internal_jwt(token, keys:, expected_tenant:, now: nil)`. Follow `clients/conformance/README.md` rule by rule. Test the cases in `test/verifier_test.rb`, and in `test/conformance_test.rb` read `../conformance/jwks.json` and `vectors.json` and check every vector.

This task waits for none: it is the gem's first.

## Done when

- `bundle exec rake` passes in `clients/ruby` (run through Docker, as the host has no Ruby), every vector included.
- A degraded token returns claims and raises nothing.

## Notes
