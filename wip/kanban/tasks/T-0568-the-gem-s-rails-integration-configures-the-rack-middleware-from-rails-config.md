---
id: T-0568
type: task
nature: feature
title: The gem's Rails integration configures the Rack middleware from Rails config and gives controllers the claims and role and permission filters
status: backlog
parent: S-0136
owner: bytepunx
created: 2026-12-16T06:05:46Z
updated: 2026-12-22T10:14:09Z
transitions: []
stream: S-0136
tags: [clients, ruby, rails]
touches: [clients/ruby/lib/authstar/client/rails.rb, clients/ruby/lib/authstar/client.rb, clients/ruby/test/rails_test.rb, clients/ruby/authstar-client.gemspec, clients/ruby/Gemfile, clients/ruby/Gemfile.lock]
after: [T-0565, T-0567]
---
# T-0568 The gem's Rails integration configures the Rack middleware from Rails config and gives controllers the claims and role and permission filters

## Work

Write `Authstar::Client::Rails`, loaded only when Rails is: a Railtie that reads `config.authstar` (the JWKS URL and expected tenant, or the per-tenant mode with a resolver) and inserts the Rack middleware, and a controller concern giving `authstar_claims`, `require_authstar_role`, and `require_authstar_permission`, the last two answering 403 when the role or permission is missing, so a degraded token, whose lists are empty by design, is refused by them. Add Rails as a development dependency and test it with a minimal Rails application for each case the story's third criterion lists and the two filters.

It waits for T-0565, whose key sources the Railtie builds from config, and for T-0567, whose middleware it inserts and which changes the gemspec and lock before it.

## Done when

- `bundle exec rake` passes in `clients/ruby`.
- Requiring `authstar/client` without Rails loaded does not load the Railtie.

## Notes
