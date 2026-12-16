---
id: T-0574
type: task
nature: feature
title: AuthstarClient.Plug verifies the Bearer token and assigns the claims on the conn
status: backlog
parent: S-0137
owner: bytepunx
created: 2026-12-16T06:06:56Z
updated: 2026-12-16T06:06:56Z
transitions: []
stream: S-0137
tags: [clients, elixir, plug]
touches: [clients/elixir/lib/authstar_client/plug.ex, clients/elixir/test/authstar_client/plug_test.exs, clients/elixir/mix.exs, clients/elixir/mix.lock]
after: [T-0572]
---
# T-0574 AuthstarClient.Plug verifies the Bearer token and assigns the claims on the conn

## Work

Add `plug` to `mix.exs` as an optional dependency, and compile `AuthstarClient.Plug` only when it is present. The plug takes a key source and an expected tenant or the per-tenant mode, reads the `authorization` header, verifies the Bearer token, assigns the claims as `conn.assigns.authstar_claims`, and halts with the status the error carries, with `www-authenticate: Bearer` on a 401. A degraded token passes on. Test it with `Plug.Test` for each case the story's third criterion lists.

It waits for T-0572, which changes `mix.exs` before it and whose key sources the plug's options name.

## Done when

- `mix test` passes in `clients/elixir`, warnings as errors.
- The library compiles without `plug` in a consumer that leaves it out.

## Notes
