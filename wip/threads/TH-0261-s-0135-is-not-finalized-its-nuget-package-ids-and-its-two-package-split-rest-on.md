---
id: TH-0261
title: "S-0135 is not finalized: its NuGet package IDs and its two-package split rest on the planner's recommendation, not yet answered"
anchor:
  path: wip/kanban/stories/S-0135-net-packages-verify-the-internal-jwt-with-an-asp-net-core-authentication-scheme.md
  item: S-0135
status: open
participants: [orchestrator]
created: 2026-12-16T06:14:16Z
updated: 2026-12-16T06:14:16Z
---

# TH-0261 S-0135 is not finalized: its NuGet package IDs and its two-package split rest on the planner's recommendation, not yet answered

On wip/kanban/stories/S-0135-net-packages-verify-the-internal-jwt-with-an-asp-net-core-authentication-scheme.md.

## Entries

### 2026-12-16T06:14:16Z orchestrator
Recommended: on E-0008's plan thread TH-0260, confirm or change the NuGet package IDs `Authstar.Client` and `Authstar.Client.AspNetCore`, and the choice to ship two packages from one solution. The orchestrator finalizes S-0135 once both are answered.

`flai promote --drafts` lists S-0135 as complete. Its criteria, its touches, its forecast of 2h15m with a delivery date, and its cost of delay of 67.23 USD a week agree with each other.

Two parts are not settled:

- The Notes say:

```text
The package IDs are the planner's recommendation on the plan's thread.
```

A package ID published on NuGet is hard to take back, so it is your decision.

- The story ships two packages. `clients/README.md` says C# ships one package with extras, and S-0135 would change that line. TH-0260 lists this as an assumption for you to confirm.

No answer records either one yet.
