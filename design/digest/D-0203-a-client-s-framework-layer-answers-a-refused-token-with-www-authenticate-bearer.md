---
id: D-0203
title: "A client's framework layer answers a refused token with WWW-Authenticate: Bearer error=\"invalid_token\", as the Go middleware and the Elixir Plug do"
kind: decision
sources: [S-0137, S-0135, T-0560, S-0136]
topics: [clients, jwt, elixir, authstar-elixir, dotnet, authstar-dotnet, ruby, authstar-ruby]
paths: [clients/README.md, clients/elixir/lib/authstar_client/plug.ex, clients/conformance/README.md, clients/dotnet/src/Authstar.Client.AspNetCore/AuthstarAuthenticationHandler.cs, clients/ruby/lib/authstar/client/rack.rb]
date: 2026-12-22
status: active
absorbed_by: ""
asked_again: []
cited: [S-0135]
---

# D-0203 A client's framework layer answers a refused token with WWW-Authenticate: Bearer error="invalid_token", as the Go middleware and the Elixir Plug do

S-0137 built the Elixir client's `AuthstarClient.Plug`. Its review asked whether the 401 should carry `error="invalid_token"` in its challenge. The agent kept it. Its narrative's Decisions: "Review finding kept as is: the Plug answers a refused token with WWW-Authenticate Bearer error=\"invalid_token\", as the Go client's Challenge does; RFC 6750 compatible."

So the Go middleware and the Elixir Plug answer alike: 401 with `WWW-Authenticate: Bearer` when the token is missing, adding `error="invalid_token"` when a token was given and refused, and 503 when the key source cannot be read (`clients/README.md` § Go and § Elixir). The Rust and TypeScript sections of `clients/README.md` name only `WWW-Authenticate: Bearer`. A new client's framework layer follows the Go and Elixir answer.

S-0135 (accepted 2026-12-22) followed it in the .NET client's ASP.NET Core authentication scheme, `Authstar.Client.AspNetCore`. Its narrative's Decisions, for T-0560: "A refused token's challenge adds error=\"invalid_token\" (D-0203)."

S-0136 (accepted 2026-12-23) followed it in the Ruby gem's Rack middleware, `Authstar::Client::Rack`, and named the response body too. Its narrative's Decisions: "Rack middleware answers with a JSON body naming the reason code, as the Go and Elixir clients do, and Bearer error=\"invalid_token\" on a refused token." So the refusal's body is JSON naming the contract's reason code, beside the challenge.

Source: S-0137 (`wip/archive/agents/S-0137.md` § Decisions); S-0135 (`wip/archive/agents/S-0135.md` § Decisions), T-0560; S-0136 (`wip/archive/agents/S-0136.md` § Decisions).
