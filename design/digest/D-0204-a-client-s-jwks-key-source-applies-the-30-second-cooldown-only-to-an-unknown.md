---
id: D-0204
title: "A client's JWKS key source applies the 30-second cooldown only to an unknown kid: an empty or expired cache fetches on every miss, as the contract and the Go client do, and the client documents the outage cost"
kind: decision
sources: [S-0137, S-0135, T-0558]
topics: [clients, jwt, elixir, authstar-elixir, dotnet, authstar-dotnet]
paths: [clients/conformance/README.md, clients/elixir/lib/authstar_client/jwks_keys.ex, clients/README.md, clients/dotnet/src/Authstar.Client/JwksKeySource.cs]
date: 2026-12-22
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0204 A client's JWKS key source applies the 30-second cooldown only to an unknown kid: an empty or expired cache fetches on every miss, as the contract and the Go client do, and the client documents the outage cost

S-0137's review of the Elixir client's `AuthstarClient.JwksKeys` found that, while the JWKS host is down, every request after the last failed fetch starts another fetch. The agent documented it rather than change it. Its narrative's Decisions: "Review findings documented rather than changed: JwksKeys fetches on every miss of an empty or expired cache, as the contract and the Go client do (the outage cost is in its moduledoc)".

The contract, `clients/conformance/README.md` § The JWKS key source, puts the 30-second cooldown on a `kid` the cache lacks, so forged `kid`s cannot make the source fetch on every request. It sets no cooldown on an empty or expired cache. The Elixir moduledoc states the cost: each such request can wait up to the fetcher's timeouts, 10 seconds to connect and 10 more to answer by default, before it answers `:key_resolution_failed`. Concurrent misses share one fetch.

S-0135 (accepted 2026-12-22) kept the same rule in the .NET client's `JwksKeySource`. Its narrative's Decisions, for T-0558: "failed fetches are not throttled (the contract sets no cooldown on failure)".

A later client keeps the contract's rule and states the same cost in its own docs. A review that asks for a cooldown on failed fetches is answered here. Changing the rule means changing the contract for every client.

Source: S-0137 (`wip/archive/agents/S-0137.md` § Decisions); S-0135 (`wip/archive/agents/S-0135.md` § Decisions), T-0558.
