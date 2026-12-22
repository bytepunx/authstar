---
id: D-0203
title: "A client's framework layer answers a refused token with WWW-Authenticate: Bearer error=\"invalid_token\", as the Go middleware and the Elixir Plug do"
kind: decision
sources: [S-0137]
topics: [clients, jwt, elixir, authstar-elixir]
paths: [clients/README.md, clients/elixir/lib/authstar_client/plug.ex, clients/conformance/README.md]
date: 2026-12-22
status: active
absorbed_by: ""
asked_again: []
cited: [S-0135]
---

# D-0203 A client's framework layer answers a refused token with WWW-Authenticate: Bearer error="invalid_token", as the Go middleware and the Elixir Plug do

S-0137 built the Elixir client's `AuthstarClient.Plug`. Its review asked whether the 401 should carry `error="invalid_token"` in its challenge. The agent kept it. Its narrative's Decisions: "Review finding kept as is: the Plug answers a refused token with WWW-Authenticate Bearer error=\"invalid_token\", as the Go client's Challenge does; RFC 6750 compatible."

So the Go middleware and the Elixir Plug answer alike: 401 with `WWW-Authenticate: Bearer` when the token is missing, adding `error="invalid_token"` when a token was given and refused, and 503 when the key source cannot be read (`clients/README.md` § Go and § Elixir). The Rust and TypeScript sections of `clients/README.md` name only `WWW-Authenticate: Bearer`. A new client's framework layer, such as the Python, Java, .NET, or Ruby one, follows the Go and Elixir answer.

Source: S-0137 (`wip/archive/agents/S-0137.md` § Decisions).
