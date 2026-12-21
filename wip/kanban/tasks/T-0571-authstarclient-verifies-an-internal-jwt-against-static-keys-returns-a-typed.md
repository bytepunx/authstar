---
id: T-0571
type: task
nature: feature
title: AuthstarClient verifies an internal JWT against static keys, returns a typed struct, and passes every conformance vector
status: done
parent: S-0137
owner: bytepunx
created: 2026-12-16T06:06:34Z
updated: 2026-12-18T17:33:54Z
transitions:
  - to: ready
    at: 2026-12-18T17:28:04Z
    by: agent-S-0137
  - to: in-progress
    at: 2026-12-18T17:28:04Z
    by: agent-S-0137
  - to: done
    at: 2026-12-18T17:33:54Z
    by: agent-S-0137
stream: S-0137
tags: [clients, elixir]
touches: [clients/elixir/mix.exs, clients/elixir/mix.lock, clients/elixir/.formatter.exs, clients/elixir/lib/authstar_client.ex, clients/elixir/lib/authstar_client/claims.ex, clients/elixir/lib/authstar_client/error.ex, clients/elixir/lib/authstar_client/verifier.ex, clients/elixir/lib/authstar_client/static_keys.ex, clients/elixir/test/test_helper.exs, clients/elixir/test/authstar_client/verifier_test.exs, clients/elixir/test/authstar_client/conformance_test.exs, clients/elixir/.gitignore, clients/elixir/lib/authstar_client/key_source.ex, scripts/README.md]
usage:
  source: log
  seconds: 350
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 38
      output: 14177
      cache_read: 3320268
      cache_write: 63945
      cost: 1.3914
---
# T-0571 AuthstarClient verifies an internal JWT against static keys, returns a typed struct, and passes every conformance vector

## Work

Create the Mix project at `clients/elixir`, app `:authstar_client`, declaring the oldest Elixir and OTP releases still supported upstream as its minimum. Choose a maintained JOSE library, and say why in the module doc.

Write the claims struct, `AuthstarClient.Error` with the contract's reason code and the HTTP status it gives (401, or 503 for `key-resolution-failed`), a key-source behaviour, static keys from a JWKS document, and `AuthstarClient.verify_internal_jwt(token, keys, expected_tenant, opts)` with an option for the time to verify at, returning `{:ok, claims}` or `{:error, error}`. Follow `clients/conformance/README.md` rule by rule. Test the cases in `verifier_test.exs`, and in `conformance_test.exs` read `../conformance/jwks.json` and `vectors.json` and check every vector.

This task waits for none: it is the library's first.

## Done when

- `mix test` and `mix format --check-formatted` pass in `clients/elixir`, and `mix compile --warnings-as-errors` is clean, every vector included.
- A degraded token returns `{:ok, claims}`.

## Notes
