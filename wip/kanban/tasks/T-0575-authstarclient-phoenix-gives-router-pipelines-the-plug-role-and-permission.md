---
id: T-0575
type: task
nature: feature
title: AuthstarClient.Phoenix gives router pipelines the plug, role and permission plugs, and a socket connect helper
status: backlog
parent: S-0137
owner: bytepunx
created: 2026-12-16T06:07:02Z
updated: 2026-12-16T06:07:02Z
transitions: []
stream: S-0137
tags: [clients, elixir, phoenix]
touches: [clients/elixir/lib/authstar_client/phoenix.ex, clients/elixir/test/authstar_client/phoenix_test.exs, clients/elixir/mix.exs, clients/elixir/mix.lock]
after: [T-0574]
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
