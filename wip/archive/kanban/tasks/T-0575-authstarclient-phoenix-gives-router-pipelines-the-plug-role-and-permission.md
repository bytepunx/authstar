---
id: T-0575
type: task
nature: feature
title: AuthstarClient.Phoenix gives router pipelines the plug, role and permission plugs, and a socket connect helper
status: done
parent: S-0137
owner: bytepunx
created: 2026-12-16T06:07:02Z
updated: 2026-12-18T17:55:22Z
transitions:
  - to: ready
    at: 2026-12-18T17:46:29Z
    by: agent-S-0137
  - to: in-progress
    at: 2026-12-18T17:46:29Z
    by: agent-S-0137
  - to: done
    at: 2026-12-18T17:55:22Z
    by: agent-S-0137
stream: S-0137
tags: [clients, elixir, phoenix]
touches: [clients/elixir/lib/authstar_client/phoenix.ex, clients/elixir/test/authstar_client/phoenix_test.exs, clients/elixir/mix.exs, clients/elixir/mix.lock, clients/elixir/.formatter.exs]
after: [T-0574]
usage:
  source: log
  seconds: 533
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 76
      output: 27018
      cache_read: 7082232
      cache_write: 159844
      cost: 3.1125
---
# T-0575 AuthstarClient.Phoenix gives router pipelines the plug, role and permission plugs, and a socket connect helper

## Work

Add `phoenix` to `mix.exs` as an optional dependency, and compile `AuthstarClient.Phoenix` only when it is present. Give it a pipeline helper that plugs `AuthstarClient.Plug` from the endpoint's config, and `require_role` and `require_permission` plugs that halt with 403 when the claims lack one, so a degraded token, whose lists are empty by design, is refused by them.

For Channels and LiveView sockets, find how a socket's `connect/3` can read the `authorization` header portcullis puts on the upgrade request: Phoenix's `connect_info` options, or a plug in front of the endpoint's socket route. Write a `verify_socket/3` helper on what you find, and test it. If Phoenix offers no way to reach the header, write that in the module doc and the task's Notes, give the plug-in-front alternative, and say so on the story's thread.

Test the pipeline and the two plugs with `Phoenix.ConnTest`, and the socket helper with `Phoenix.ChannelTest`, for each case the story's third criterion lists.

It waits for T-0574, whose plug it wraps and which changes `mix.exs` before it.

## Done when

- `mix test` passes in `clients/elixir`, warnings as errors.
- The library compiles without `phoenix` in a consumer that leaves it out.

## Notes

Phoenix 1.8.19 gives a socket's `connect/3` no way to read the `authorization` header. Its `connect_info` exposes `x-*`, `sec-websocket-*`, `user-agent`, and trace-context headers, the URI, peer data, the session, and `:auth_token`. The endpoint's first plug is `socket_dispatch`, so no plug declared in the endpoint runs before a socket. Sources: `deps/phoenix/lib/phoenix/socket/transport.ex` and `endpoint.ex`.

The plug-in-front alternative is built. `AuthstarClient.Phoenix.SocketAuth` runs from the endpoint's own `call/2`, before `socket_dispatch`. It verifies the upgrade request, refuses it with the contract's 401 or 503, and hands the token to the socket's `:auth_token` connect info through `conn.private[:phoenix_transport_auth_token]`, the key Phoenix reads it from. That key is internal to Phoenix, not public API. `verify_socket/3` and `verify_connect_info/2` verify it again in `connect/3` and in LiveView. The module doc says what is not covered.
