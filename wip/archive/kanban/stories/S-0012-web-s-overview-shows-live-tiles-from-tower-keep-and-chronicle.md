---
id: S-0012
type: story
nature: feature
title: Web's Overview shows live tiles from tower, keep, and chronicle
status: done
parent: E-0004
owner: alex
created: 2026-10-21T05:13:43Z
updated: 2026-11-28T01:22:58Z
transitions:
  - to: ready
    at: 2026-11-09T20:44:57Z
    by: bytepunx
  - to: in-progress
    at: 2026-11-28T00:19:24Z
    by: agent-S-0012
  - to: review
    at: 2026-11-28T00:39:23Z
    by: agent-S-0012
  - to: in-progress
    at: 2026-11-28T00:42:48Z
    by: flai
  - to: review
    at: 2026-11-28T01:22:49Z
    by: alex
  - to: done
    at: 2026-11-28T01:22:58Z
    by: alex
blocked:
  - from: 2026-11-28T00:51:17Z
    until: 2026-11-28T01:22:50Z
    reason: awaiting the operator on TH-0024
tags: [web]
touches: [web/src/lib/server/clients/chronicle.ts, web/src/lib/server/config.ts, web/src/hooks.server.ts, web/src/app.d.ts, web/spec/fixtures/fake-chronicle-client.ts, web/spec/fixtures/fake-chronicle-server.ts, web/spec/integration/chronicle.integration.spec.ts, web/spec/behavior/config.spec.ts, integration/config/authstar/web.yaml, integration/manifests/16-web.yaml, docs/operators/index.md, web/src/lib/server/clients/keep.ts, web/src/lib/server/clients/tower.ts, web/spec/fixtures/fake-keep-client.ts, web/spec/fixtures/fake-tower-client.ts, web/spec/fixtures/fake-keep-server.ts, web/spec/fixtures/fake-tower-server.ts, web/spec/integration/overview-clients.integration.spec.ts, design/tech/tech-stack.md, web/src/lib/components/ActiveUsersChart.svelte, web/src/lib/components/AuthFunnelChart.svelte, web/spec/components/active-users-chart.spec.ts, web/spec/components/auth-funnel-chart.spec.ts, web/src/routes/(admin)/+page.server.ts, web/src/routes/(admin)/+page.svelte, web/src/lib/components/ActiveUsersTile.svelte, web/src/lib/components/RevenueSummaryTile.svelte, web/src/lib/components/RecentActivityTile.svelte, web/spec/behavior/overview.spec.ts, web/spec/components/overview-tiles.spec.ts, web/src/routes/(admin)/analytics/+page.server.ts, web/src/routes/(admin)/analytics/+page.svelte, web/spec/behavior/analytics.spec.ts, web/spec/components/analytics-page.spec.ts, web/src/lib/permissions.ts, web/spec/behavior/permissions.spec.ts, integration/README.md, web/TESTING.md, design/system/overview.md, design/stories/web/002-overview.md, docs/users/index.md, web/spec/behavior/admin-layout.spec.ts, web/spec/components/nav.spec.ts, web/e2e/admin-nav-and-errors.spec.ts, design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md, design/issues/summary.md]
after: [S-0009, S-0010, S-0011]
usage:
  source: log
  seconds: 1702
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 4
      test_runs: 2
      hand_edits: 2
      work: 90
  models:
    - model: claude-opus-5-5
      input: 462
      output: 126437
      cache_read: 41390737
      cache_write: 492295
      cost: 14.0809
  strategic:
    - kind: orchestrator
      seconds: 110
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 72
          output: 548
          cache_read: 2266274
          cache_write: 355837
          cost: 2.8866
cost_of_delay:
  value: 47.06
  by: planner-S-0012
  at: 2026-11-06T18:09:26Z
forecast:
  duration: 8h
  delivery: 2027-03-19T13:27:00Z
  basis: "Its own forecast of 8h; 1st in the pull order with an in-progress limit of 4, behind S-0007 and S-0030."
  by: flai
  at: 2026-11-28T00:09:14Z
---
# S-0012 Web's Overview shows live tiles from tower, keep, and chronicle

## Goal

The Overview screen ADR-0061 and story web/002 describe shows the tenant's real numbers: accounts and applications from tower, subscription and revenue summary from keep, and the auth funnel and active users from chronicle, each tile degrading to an explicit "unavailable" when its source fails.

## Acceptance criteria
- [x] Web has a chronicle client authenticated with the forwarded internal JWT
- [x] The Overview renders the tiles story web/002 lists, each from its live source, with loading and unavailable states
- [x] The analytics section renders chronicle's auth funnel and active users as charts
- [x] Behavior tests against the fake backends cover every tile state; the integration harness shows non-zero funnel numbers after a scripted login

## Tasks
- T-0059 Web has a chronicle client that forwards the internal JWT
- T-0065 Keep and tower clients read the revenue summary and the activity feed
- T-0067 Web has a charting library and chart components for active users and the auth funnel
- T-0074 Overview renders three permission-gated tiles that load live and degrade to unavailable
- T-0078 Analytics section charts chronicle's auth funnel and active users
- T-0081 Integration README names web's chronicle setting and what the golden path proves of the funnel
- T-0082 Docs and design describe the live Overview and the Analytics section

## Notes

Waits for S-0009 and S-0010 so the numbers are real. Charting library choice is a `design/tech` entry.

### Planning

After:

- S-0009: web's chronicle client forwards the ES256 internal JWT portcullis mints, and S-0009 makes chronicle verify that token per tenant (`chronicle/src/lib/auth.ts`). Chronicle checks an HS256 shared secret until S-0009 lands. S-0009 also rewrites the golden path's chronicle step (T-0038), which the harness task here builds on.
- S-0010: the harness criterion needs portcullis to emit the scripted login's events to lookout. Today step 6 of `integration/scripts/scenario-golden-path.sh` posts a synthetic event instead.
- S-0011: its T-0027 adds the `built` flag to `AdminSection` in `web/src/lib/permissions.ts` and sets it false for `analytics`. This story's analytics task reads that flag and sets it true. Landing before S-0011 would let S-0011 hide the new section again.

Touches, by source:

- Design: ADR-0061 and `design/stories/web/002-overview.md` name the three tiles and their routes. ADR-0059 and `design/stories/web/007-analytics.md` name the analytics charts and the shared active-users call. The story's notes name the `design/tech` entry, which goes in `design/tech/tech-stack.md` under "web, steward (SvelteKit)".
- Layout:
  - Clients and wiring: `web/src/lib/server/clients/*.ts`, `web/src/hooks.server.ts`, `web/src/app.d.ts`, and `web/src/lib/server/config.ts`, after the existing tower and keep clients.
  - Fakes and specs: under `web/spec/` by tier, after `web/TESTING.md`.
  - Harness wiring: `integration/config/authstar/web.yaml` and `integration/manifests/16-web.yaml`.
  - Docs: `docs/operators/index.md` for the new chronicle URL setting.
- Co-change: `flai touches suggest` had nothing to start from, since the story declared no touches.
- Folder touches: none.

Figures:

- Forecast 8h, raised from the 1h default. One done story with usage is too little history. The work spans seven tasks: a new client, two client extensions, a charting dependency, three tiles, an analytics page, a live-harness step, and docs. S-0009 was planned at 6h for five tasks.
- Cost of delay 47.06 USD a week. This is `flai cod`'s share of E-0004's 100 USD a week from the operator's inputs: 8h of the 17h forecast across its three open stories without inputs. It stands unchanged.

Assumptions, open on the plan thread:

- The Recent Activity tile reads tower's activity feed alone. Keep and herald have no activity route, and adding them is backend work outside this web story.
- The goal's "accounts and applications from tower" is met by that tile. Tower has no counts route.

### Criterion 4

The behaviour half is met. The specs `web/spec/behavior/overview.spec.ts`, `analytics.spec.ts`, and `web/spec/components/overview-tiles.spec.ts` run against the fake clients. They cover each tile with data, unavailable, and absent, and each chart unavailable on its own.

The harness half is golden-path step 6, which counts step 2's real login (S-0010). It passed on `s-0012` at 68a6d3c (checks job `S-0012-checks-20261128T004816Z`): "chronicle's auth funnel counts step 2's dex login, emitted by portcullis (logins=2 dex_succeeded=2 signups=1)". Before review the deploy was refused, because S-0007 and S-0030 held both agent namespaces (I-0049, D-0072). The first review checks run, at a480a56, was cancelled by flai serve before any step ran (TH-0101).

The golden path does not fetch web's `/analytics`. Web cannot verify a forwarded token in-cluster until S-0007's harness wiring for web lands (`integration/README.md`, "Not yet done").
- 2026-11-28T00:42:48Z: moved to in-progress: flai serve's checks of S-0012 against its kluster namespace ended cancelled, at the check golden-path, at commit a480a56b6978
