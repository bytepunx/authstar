---
id: T-0567
type: task
nature: feature
title: "Authstar::Client::Rack verifies the Bearer token in Rack middleware and puts the claims in the Rack env"
status: done
parent: S-0136
owner: bytepunx
created: 2026-12-16T06:05:39Z
updated: 2026-12-22T10:19:13Z
transitions:
  - to: ready
    at: 2026-12-22T10:14:17Z
    by: agent-S-0136
  - to: in-progress
    at: 2026-12-22T10:14:17Z
    by: agent-S-0136
  - to: done
    at: 2026-12-22T10:19:13Z
    by: agent-S-0136
stream: S-0136
tags: [clients, ruby, rack]
touches: [clients/ruby/lib/authstar/client/rack.rb, clients/ruby/test/rack_test.rb, clients/ruby/authstar-client.gemspec, clients/ruby/Gemfile, clients/ruby/Gemfile.lock]
after: [T-0564]
usage:
  source: log
  seconds: 296
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 22
      output: 8472
      cache_read: 2399124
      cache_write: 29923
      cost: 0.8507
---
# T-0567 Authstar::Client::Rack verifies the Bearer token in Rack middleware and puts the claims in the Rack env

## Work

Write `Authstar::Client::Rack`, a Rack middleware taking a key source and an expected tenant or the per-tenant mode. It reads `HTTP_AUTHORIZATION`, verifies the Bearer token, puts the claims in the env under `authstar.claims` with a helper to read them, and answers with the status the error carries, with `WWW-Authenticate: Bearer` on a 401. A degraded token passes on. Add `rack-test` as a development dependency and test it with a bare Rack app and a Sinatra app for each case the story's third criterion lists.

It waits for T-0564, whose verifier it wraps. It shares no path with T-0565, so the two run together.

## Done when

- `bundle exec rake` passes in `clients/ruby`.

## Notes
