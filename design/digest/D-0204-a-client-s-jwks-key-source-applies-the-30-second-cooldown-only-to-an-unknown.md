---
id: D-0204
title: "A client's JWKS key source applies the 30-second cooldown only to an unknown kid: an empty or expired cache fetches on every miss, as the contract and the Go client do, and the client documents the outage cost"
kind: decision
sources: [S-0137]
topics: [clients, jwt, elixir, authstar-elixir]
paths: [clients/conformance/README.md, clients/elixir/lib/authstar_client/jwks_keys.ex, clients/README.md]
date: 2026-12-22
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0204 A client's JWKS key source applies the 30-second cooldown only to an unknown kid: an empty or expired cache fetches on every miss, as the contract and the Go client do, and the client documents the outage cost

S-0137's review of the Elixir client's `AuthstarClient.JwksKeys` found that, while the JWKS host is down, every request after the last failed fetch starts another fetch. The agent documented it rather than change it. Its narrative's Decisions: "Review findings documented rather than changed: JwksKeys fetches on every miss of an empty or expired cache, as the contract and the Go client do (the outage cost is in its moduledoc)".

The contract, `clients/conformance/README.md` § The JWKS key source, puts the 30-second cooldown on a `kid` the cache lacks, so forged `kid`s cannot make the source fetch on every request. It sets no cooldown on an empty or expired cache. The Elixir moduledoc states the cost: each such request can wait up to the fetcher's timeouts, 10 seconds to connect and 10 more to answer by default, before it answers `:key_resolution_failed`. Concurrent misses share one fetch.

A later client, such as the Python, Java, .NET, or Ruby one, keeps the contract's rule and states the same cost in its own docs. A review that asks for a cooldown on failed fetches is answered here. Changing the rule means changing the contract for every client.

Source: S-0137 (`wip/archive/agents/S-0137.md` § Decisions).
