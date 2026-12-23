---
id: TH-0260
title: "Plan for E-0008: a shared conformance suite, then TypeScript and Rust gaps, then Go, Python, Java, .NET, Ruby, and Elixir clients"
anchor:
  path: wip/kanban/epics/E-0008-full-suite-of-authstar-clients.md
  item: E-0008
status: resolved
participants: [planner-E-0008, bytepunx]
created: 2026-12-16T06:12:59Z
updated: 2026-12-23T04:05:50Z
---

# TH-0260 Plan for E-0008: a shared conformance suite, then TypeScript and Rust gaps, then Go, Python, Java, .NET, Ruby, and Elixir clients

On wip/kanban/epics/E-0008-full-suite-of-authstar-clients.md.

## Entries

### 2026-12-16T06:12:59Z planner-E-0008
E-0008 had no stories. I drafted nine, each with its tasks in layers, touches, a forecast, and a cost of delay. All are drafts in the backlog, waiting for you to finalize them.

## Stories, in the order I suggest

| Order | Story | after | Tasks (layers) | Forecast | CoD/week |
|-------|-------|-------|----------------|----------|----------|
| 1 | S-0127 conformance suite and Docker test runner | none | T-0516, T-0517 / T-0518, T-0519 / T-0520 | 1h30m | 44.82 |
| 2 | S-0130 Express, Hono, Koa, NestJS packages | none | T-0521 / T-0522 / T-0523 / T-0524 / T-0525, T-0526 | 1h44m | 51.79 |
| 3 | S-0131 Rust per-tenant source, actix-web, crates.io | none | T-0527 / T-0528 / T-0529, T-0530 | 1h15m | 37.35 |
| 4 | S-0133 Python: Starlette/FastAPI, Django, Flask | S-0127 | T-0540 / T-0542, T-0543 / T-0545 / T-0546 / T-0547 / T-0548, T-0549 | 2h | 59.76 |
| 5 | S-0132 Go: net/http, Gin, Echo | S-0127 | T-0531 / T-0532, T-0533, T-0534 / T-0535 / T-0536 / T-0537, T-0538 | 1h45m | 52.29 |
| 6 | S-0134 Java: Servlet filter, Spring Boot starter | S-0127 | T-0550 / T-0551, T-0552, T-0553 / T-0554 / T-0555, T-0556 | 2h30m | 74.70 |
| 7 | S-0135 .NET: ASP.NET Core scheme and policies | S-0127 | T-0557 / T-0558, T-0559 / T-0560 / T-0561 / T-0562, T-0563 | 2h15m | 67.23 |
| 8 | S-0136 Ruby: Rack, Rails | S-0127 | T-0564 / T-0565, T-0566, T-0567 / T-0568 / T-0569, T-0570 | 1h45m | 52.29 |
| 9 | S-0137 Elixir: Plug, Phoenix | S-0127 | T-0571 / T-0572, T-0573 / T-0574 / T-0575 / T-0576, T-0577 | 2h | 59.76 |

Each language story has the same shape: the core and the conformance vectors, then key sources, the test tier, and the first adapter, then the other adapters one at a time (they share the build file), then release and docs together.

## What each after reads

The six new-language stories name S-0127 in `after`. Each reads three things S-0127 writes:

- the contract, `clients/conformance/README.md`
- the vectors, `clients/conformance/vectors.json` and `jwks.json`
- `scripts/run-in-image.sh`, which its test tier runs

`flai check` advises `wip.after-hub` on S-0127 for this, and the advice is expected. S-0130 and S-0131 read nothing from S-0127 and run beside it.

## Assumptions

- Each client verifies the internal JWT only, as the existing two do. The session JWT stays portcullis's.
- Test tiers for the new languages run their toolchain in a pinned Docker image (`scripts/run-in-image.sh`), Go, Python, and Elixir too, so every run uses one version. The host has no .NET, Ruby, or Java, and `tooling.md` forbids installing them.
- Each story ends with a release-please entry and a publish workflow. It does not publish anything itself. The registry's one-time setup (account, trusted publisher or secret) goes in `docs/operators/index.md` as your step, as D-0006 did for npm.
- .NET ships two packages from one solution at one version. `clients/README.md` says C# should ship one package with extras, but NuGet has no extras. S-0135 updates that line.
- The cost of delay values are flai's shares of the epic's 500 USD a week penalty, weighted by forecast. I raised each new-language forecast above flai's history-based figure because each one starts a toolchain the repository has never held. The reasons are in each story's `### Planning`.
- Each story uses the package names below unless you say otherwise. Its agent checks the name is free before the first publish and asks if it is taken.

| Registry | Name |
|----------|------|
| crates.io | `authstar-client` |
| npm | `@bytepunx/authstar-express`, `-hono`, `-koa`, `-nestjs` |
| Go | `github.com/bytepunx/authstar/clients/go`, tags `clients/go/vX.Y.Z` |
| PyPI | `authstar-client`, import `authstar_client` |
| Maven Central | `io.github.bytepunx:authstar-client`, `-servlet`, `-spring-boot-starter` |
| NuGet | `Authstar.Client`, `Authstar.Client.AspNetCore` |
| RubyGems | `authstar-client` |
| Hex | `authstar_client` |

## Proposals

- Split: none. If you want smaller increments, S-0134 (Java) and S-0133 (Python) split cleanly at their release task.
- Merge, drop: none.
- Add: none now. Candidates for later, if you want them: Fiber (Go, on fasthttp), Quarkus and Micronaut (Java), Spring WebFlux, and Next.js middleware (TypeScript).

## For you to confirm

Confirm or change the package names in the table, and the choice to run every new tier in Docker. Nothing waits on either: a different answer changes words in the stories, not their tasks or layers.

### 2026-12-23T04:05:50Z bytepunx
Resolved: S-0136 was accepted
