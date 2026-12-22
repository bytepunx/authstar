---
id: D-0205
title: "A per-tenant key source's resolver must refuse every tenant the service does not serve: each tenant it answers gets a cache row and its own fetches for the source's life"
kind: decision
sources: [S-0137, S-0135, T-0558]
topics: [clients, jwt, elixir, authstar-elixir, dotnet, authstar-dotnet]
paths: [clients/conformance/README.md, clients/elixir/lib/authstar_client/per_tenant_keys.ex, clients/README.md, clients/dotnet/src/Authstar.Client/PerTenantJwksKeySource.cs]
date: 2026-12-22
status: active
absorbed_by: ""
asked_again: []
cited: [S-0135]
---

# D-0205 A per-tenant key source's resolver must refuse every tenant the service does not serve: each tenant it answers gets a cache row and its own fetches for the source's life

S-0137's review of the Elixir client's `AuthstarClient.PerTenantKeys` found that the source keeps a cache row and its own fetches for each tenant the caller's resolver answers. The agent documented this rather than bounding the cache. Its narrative's Decisions: "PerTenantKeys's resolver must refuse tenants the service does not serve (in its moduledoc)."

The moduledoc says it: "The resolver must refuse every tenant the service does not serve. Each tenant it answers gets a cache row and its own fetches, kept for the life of the source, so a resolver that answers any label, such as one built on a wildcard domain, lets forged headers add a row and an outbound fetch per label."

The contract, `clients/conformance/README.md` § The per-tenant key source, checks the header's `tenant` as one DNS label and makes an unknown tenant `key-resolution-failed`, but leaves the resolver to the caller. A later client's per-tenant source puts the same obligation on its resolver in its docs.

S-0135 (accepted 2026-12-22) built the .NET client's `PerTenantJwksKeySource` to it. Its narrative's Decisions, for T-0558: "the per-tenant source caches no unknown tenant, so forged labels add no entry (D-0205)." A tenant the resolver refuses leaves no row, so only the tenants it answers cost a row and fetches.

Source: S-0137 (`wip/archive/agents/S-0137.md` § Decisions); S-0135 (`wip/archive/agents/S-0135.md` § Decisions), T-0558.
