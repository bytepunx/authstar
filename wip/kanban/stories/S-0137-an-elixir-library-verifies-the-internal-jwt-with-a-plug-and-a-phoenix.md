---
id: S-0137
type: story
nature: feature
title: An Elixir library verifies the internal JWT, with a Plug and a Phoenix integration, and publishes to Hex
status: ready
parent: E-0008
owner: bytepunx
created: 2026-12-16T06:06:25Z
updated: 2026-12-17T11:17:04Z
transitions:
  - to: ready
    at: 2026-12-17T11:17:04Z
    by: bytepunx
tags: [clients, elixir]
topics: [jwt, documentation, release, elixir]
touches: [clients/elixir, clients/elixir/mix.exs, clients/elixir/mix.lock, clients/elixir/.formatter.exs, clients/elixir/lib/authstar_client.ex, clients/elixir/lib/authstar_client/claims.ex, clients/elixir/lib/authstar_client/error.ex, clients/elixir/lib/authstar_client/verifier.ex, clients/elixir/lib/authstar_client/static_keys.ex, clients/elixir/lib/authstar_client/jwks_keys.ex, clients/elixir/lib/authstar_client/per_tenant_keys.ex, clients/elixir/lib/authstar_client/plug.ex, clients/elixir/lib/authstar_client/phoenix.ex, clients/elixir/test/test_helper.exs, clients/elixir/test/authstar_client/verifier_test.exs, clients/elixir/test/authstar_client/conformance_test.exs, clients/elixir/test/authstar_client/jwks_keys_test.exs, clients/elixir/test/authstar_client/per_tenant_keys_test.exs, clients/elixir/test/authstar_client/plug_test.exs, clients/elixir/test/authstar_client/phoenix_test.exs, system-flow.yaml, scripts/test.sh, scripts/README.md, ".github/workflows/ci.yml", docs/contributors/index.md, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-elixir.yml", docs/operators/index.md, clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md]
after: [S-0127]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: orchestrator
      seconds: 19
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 6
          output: 36
          cache_read: 257432
          cache_write: 31627
          cost: 0.3101
cost_of_delay:
  value: 59.76
  by: planner-E-0008
  at: 2026-12-16T06:12:09Z
forecast:
  duration: 2h
  delivery: 2026-12-18T03:33:00Z
  basis: "Its own forecast of 2h; 20th in the pull order with an in-progress limit of 2, behind S-0112, S-0118, S-0121, S-0122, S-0124, S-0125, S-0131, S-0132, S-0138, S-0139, S-0110, S-0114, S-0120, S-0123, S-0126, S-0128, S-0129, S-0133, S-0134, S-0135 and S-0136."
  by: flai
  at: 2026-12-17T10:33:34Z
finalized:
  by: bytepunx
  at: 2026-12-17T11:16:59Z
---
# S-0137 An Elixir library verifies the internal JWT, with a Plug and a Phoenix integration, and publishes to Hex

## Goal

An Elixir application behind portcullis verifies the internal JWT with a library from this repository instead of hand-rolling it. `clients/` has no Elixir directory yet. The library lives at `clients/elixir`, published to Hex as `authstar_client` with modules under `AuthstarClient`: one package, with Plug and Phoenix as optional dependencies, so a non-web consumer pulls in neither.

It keeps the contract in `clients/conformance/README.md` and passes every vector there. A Plug covers every Plug application, Phoenix's controllers and LiveView's HTTP requests among them; Phoenix, the framework most Elixir web applications run on, gets helpers for its router pipelines and its sockets.

## Acceptance criteria

- [ ] The library verifies an internal JWT as the contract says, returns a typed struct with `enrichment_status` as an atom, `roles` and `permissions` apart, and an `email/1` helper, returns `{:error, %AuthstarClient.Error{}}` carrying the contract's reason code, and passes every vector in `clients/conformance` at the vector's time
- [ ] It offers the contract's three key sources, a fixed JWKS URL, the per-tenant source with a resolver the caller gives, and static keys; the fetching sources run under the application's supervision tree and serve concurrent callers from a shared cache
- [ ] `AuthstarClient.Plug` assigns the claims on the conn and answers as the contract says; the Phoenix integration gives a router pipeline helper, role and permission plugs, and a socket `connect` helper that verifies the token of a Channels or LiveView socket where Phoenix exposes it; each is tested for a valid, a degraded, an expired, a wrong-tenant, and a missing token, and a WebSocket upgrade request
- [ ] `clients/elixir` is a sub-project in `system-flow.yaml` with a test tier that runs `mix test`, `mix format --check-formatted`, and `mix credo` or the compiler's warnings as errors, through `scripts/run-in-image.sh` in a pinned Elixir image, and CI runs them on the declared minimum Elixir and OTP and the latest
- [ ] It is a release-please component with a publish workflow that publishes the package and its docs to Hex on its tag; the Hex account and the API key secret are listed in `docs/operators/index.md` as the operator's steps
- [ ] `clients/README.md` and `docs/developers/index.md` show a Plug and a Phoenix upstream verifying the token, `design/tech/tech-stack.md` records each dependency, and `design/system/overview.md`'s `clients` row names Elixir

## Tasks
- T-0571 AuthstarClient verifies an internal JWT against static keys, returns a typed struct, and passes every conformance vector
- T-0572 AuthstarClient's supervised key sources fetch a JWKS over HTTPS with cache, refetch, and cooldown, and resolve each tenant's JWKS
- T-0573 clients/elixir is a sub-project with a test tier in a pinned Elixir image, and CI runs it on its minimum and the latest Elixir and OTP
- T-0574 AuthstarClient.Plug verifies the Bearer token and assigns the claims on the conn
- T-0575 AuthstarClient.Phoenix gives router pipelines the plug, role and permission plugs, and a socket connect helper
- T-0576 The Elixir library is a release-please component that a workflow publishes with its docs to Hex on its tag
- T-0577 clients/README.md and the developers guide show a Plug and a Phoenix upstream verifying the token, and tech-stack.md records the library's dependencies

## Notes

Drafted by the planner for E-0008. The package name is the planner's recommendation on the plan's thread. Hex has no trusted publishing, so the workflow needs an API key the operator makes.

### Planning

Tasks and layers:

| Layer | Tasks | Why |
|-------|-------|-----|
| 1 | T-0571 | The project, its claims, errors with their HTTP status, and verification against static keys |
| 2 | T-0572, T-0573 | Key sources and the tier build on T-0571; no path in common |
| 3 | T-0574 | The Plug; after T-0572 for `mix.exs` and the key sources its options name |
| 4 | T-0575 | Phoenix; after T-0574, whose plug it wraps |
| 5 | T-0576, T-0577 | Release and docs, once the library is whole; no path in common |

Touches, and where each came from (none was declared before this plan):

| Touch | Source |
|-------|--------|
| `clients/elixir` (folder) | layout: a new directory. Kept as a folder touch because the agent may add files there, such as fixtures or a test support module, that no task can name yet; no other open story touches below it |
| `clients/elixir/mix.exs`, `mix.lock`, `.formatter.exs`, `lib/` and `test/` files | design: `clients/README.md` § Core; criteria 1 to 3 |
| `system-flow.yaml`, `scripts/test.sh`, `.github/workflows/ci.yml`, `docs/contributors/index.md` | layout: how S-0054 added the Rust crate's tier; criterion 4 |
| `scripts/README.md` | co-change (20%): it describes what `scripts/test.sh` runs |
| `clients/release-please-config.json`, `clients/.release-please-manifest.json`, `.github/workflows/publish-elixir.yml`, `docs/operators/index.md` | criterion 5 |
| `clients/README.md`, `docs/developers/index.md`, `design/tech/tech-stack.md`, `design/system/overview.md` | criterion 6 |

`flai touches suggest` also listed `integration/README.md`, `chart/README.md`, `portcullis/TESTING.md`, and the TypeScript packages' files. This story changes none of them.

`after`: S-0127. This story reads S-0127's contract (`clients/conformance/README.md`), its vectors (`clients/conformance/vectors.json` and `jwks.json`), and `scripts/run-in-image.sh`, which its tier runs.

Figures:

- Forecast: `flai forecast` gave 1h13m, the median 114 s per unit of size over 12 done large feature stories, times size 38. Raised to 2h. It starts a language new to the repository, run in Docker; its key sources need a supervised, concurrent cache; and whether a Phoenix socket can read the `authorization` header is not known until T-0575 looks. The delivery is flai's play-out with the 47 minutes added.
- Cost of delay: 59.76 USD a week, `flai cod`'s share of E-0008's 500 USD a week penalty by this story's forecast. Kept, for the reason S-0127 gives.
