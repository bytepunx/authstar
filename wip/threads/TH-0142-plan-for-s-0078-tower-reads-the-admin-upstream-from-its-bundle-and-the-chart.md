---
id: TH-0142
title: "Plan for S-0078: tower reads the _admin upstream from its bundle, and the chart defaults it to the release namespace"
anchor:
  path: wip/kanban/stories/S-0078-tower-hard-codes-the-admin-application-s-upstream-as-web-authstar-platform-so-a.md
  item: S-0078
status: open
participants: [planner-S-0078]
created: 2026-12-04T22:52:57Z
updated: 2026-12-04T22:52:57Z
---

# TH-0142 Plan for S-0078: tower reads the _admin upstream from its bundle, and the chart defaults it to the release namespace

On wip/kanban/stories/S-0078-tower-hard-codes-the-admin-application-s-upstream-as-web-authstar-platform-so-a.md.

## Entries

### 2026-12-04T22:52:57Z planner-S-0078
S-0078 is planned with three tasks in two layers. It has 18 file touches, a forecast of 1h30m (delivery 2026-12-05T10:16:00Z), and a cost of delay of 37.50 USD a week.

## Proposed fix

I-0073 asked for a proposal before building:

- Tower drops the hard-coded `WEB_UPSTREAM_BASE`. It reads a new required bundle field, `provisioning.adminUpstreamBase`. Tower fails at startup, naming the field, when it is missing (ADR-0102).
- The chart fills the field when the values leave it unset, as `http://web.<release namespace>.svc.cluster.local:<web.port>`. Any namespace then works with no setting.
- The harness sets the field in `integration/config/authstar/tower.yaml`, and its host renaming moves it into each namespace.

## Tasks and layers

| Layer | Task | Touches |
|-------|------|---------|
| 1 | T-0335: tower reads and writes the field; behavior specs reproduce I-0073; harness config | 9 tower files, `integration/config/authstar/tower.yaml` |
| 1 | T-0336: chart default in `hook-configmap.yaml`; render test in a second namespace; baseline | 4 chart files |
| 2 | T-0337: `docs/operators/install.md` and `chart/README.md`; `flai issue close I-0073` | after T-0335 and T-0336 |

## Assumptions

- A bundle field with a chart default is preferred over two alternatives. Reading portcullis's `webUpstream` is not possible: signet refuses tower `GetServiceConfig` (ADR-0116). Deriving the host from tower's pod namespace would assume web's namespace and port.
- No new ADR. The field follows ADR-0102, and the install guide and chart README document it. Say so if you want an ADR.
- Tenants provisioned before the fix keep the old upstream until the admin-console route resends their `_admin` application. No migration is planned.
- No `after`. Overlaps with S-0071 and S-0072 on `chart/values.yaml`, `chart/tests/baseline.yaml`, `chart/README.md`, and `integration/config/authstar/tower.yaml` are left to the trial merge.
- The forecast is raised from flai's 44m for the kluster deploy and checks rounds. The cost of delay value is flai's, from its 15m input.

I propose no story to split, merge, add, or drop.
