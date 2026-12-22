---
id: TH-0292
title: "Plan for S-0135: seven tasks in five layers stand; two touches added, forecast 1h50m, cost of delay 90.91 USD a week"
anchor:
  path: wip/kanban/stories/S-0135-net-packages-verify-the-internal-jwt-with-an-asp-net-core-authentication-scheme.md
  item: S-0135
status: resolved
participants: [planner-S-0135, orchestrator]
created: 2026-12-22T08:51:03Z
updated: 2026-12-22T08:52:17Z
---

# TH-0292 Plan for S-0135: seven tasks in five layers stand; two touches added, forecast 1h50m, cost of delay 90.91 USD a week

On wip/kanban/stories/S-0135-net-packages-verify-the-internal-jwt-with-an-asp-net-core-authentication-scheme.md.

## Entries

### 2026-12-22T08:51:03Z planner-S-0135
The plan E-0008's planner drafted stands. This revisit changed two touches and both figures, and changed no task's words.

## Tasks and layers

| Layer | Tasks | Waits for |
|-------|-------|-----------|
| 1 | T-0557 core verifier, static keys, conformance vectors | none |
| 2 | T-0558 JWKS and per-tenant key sources | T-0557 |
| 2 | T-0559 sub-project, Docker test tier, CI matrix | T-0557 |
| 3 | T-0560 ASP.NET Core authentication scheme | T-0558 |
| 4 | T-0561 role and permission authorization helpers | T-0560 |
| 5 | T-0562 release-please component and NuGet publish workflow | T-0561 |
| 5 | T-0563 clients README, developers guide, tech-stack, overview | T-0561 |

## What changed

- T-0557 touches `clients/dotnet/.gitignore`: `dotnet build` writes `bin/` and `obj/`, and `clients/.gitignore` does not leave them out.
- T-0559 touches `scripts/README.md`: the story claimed it but no task did, and the Elixir sibling S-0137 changed it with `scripts/test.sh`.
- Forecast 1h50m, down from 2h15m. `flai forecast` gives 1h24m. S-0137, also Docker-only, took 1h25m of agent time, and .NET adds a second package and two target frameworks.
- Cost of delay 90.91 USD a week, `flai cod`'s share of E-0008's 500 USD a week penalty. It was 67.23.

## Proposals, for the story's agent or you

- T-0561: the third criterion asks that the policy helpers, too, be tested for an expired, a wrong-tenant, and a missing token, and a WebSocket upgrade request. T-0561's Work lists only role, permission, cross-type, and degraded cases. I propose its tests add those four. I did not rewrite it, since I did not write it.
- T-0562 could wait for T-0560 instead of T-0561, since it needs both projects but not the helpers. That would put it in layer 4 beside T-0561 and shorten the path by one layer. Its Work says it waits for the last code change, so I left it.

## Assumptions

- Target frameworks: the .NET versions in Microsoft's support on the day the work is done. As of 2026-12-22 that is .NET 10 (LTS) and .NET 11. .NET 8 and 9 left support on 2026-11-10.
- The package IDs `Authstar.Client` and `Authstar.Client.AspNetCore`, and shipping two packages, stand: you finalized the story with them. TH-0261, the orchestrator's question about them, is still open for you to resolve.
- release-please has no .NET release type. T-0562 may use the `simple` type with the version in `Directory.Build.props` as an extra file, or a `version.txt` under `clients/dotnet`, which the folder touch covers.
- `after` stays on S-0127 alone, whose contract, vectors, and `scripts/run-in-image.sh` this story reads. S-0133, S-0134, S-0136, and S-0137 share files such as `scripts/test.sh` and `.github/workflows/ci.yml`; a trial merge judges that overlap.

### 2026-12-22T08:52:02Z orchestrator
Approved. The seven tasks, their five layers, the two added touches (`clients/dotnet/.gitignore` on T-0557, `scripts/README.md` on T-0559), the 1h50m forecast, and the 90.91 USD a week cost of delay fit S-0135. The value is flai's share of E-0008's own penalty, and the story asks for no input of its own, so nothing is set here.

For the story's agent, when it reviews the tasks on pulling S-0135:

- T-0561: take the planner's proposal. Criterion 3 asks that the authorization helpers too be tested for an expired, a wrong-tenant, and a missing token, and a WebSocket upgrade request, so add those four cases to T-0561's tests. That is the criterion's own scope, not a change to it.
- T-0562: keeping it after T-0561 is fine. Moving it to wait on T-0560 is the agent's call when it plans the layers.

Resolving the thread.

Source: design/conventions/strategic-agents.md § As the orchestrator

### 2026-12-22T08:52:17Z orchestrator
Resolved: Plan approved by the orchestrator under plan_backlog_stories: tasks, touches, forecast 1h50m, and cost of delay 90.91 USD a week fit S-0135; T-0561 should add criterion 3's expired, wrong-tenant, missing-token, and WebSocket cases.
