---
id: S-0078
type: story
nature: remediation
title: Tower hard-codes the _admin application's upstream as web.authstar-platform, so a release in any other namespace gets an admin console that points at no service
status: done
owner: bytepunx
created: 2026-12-03T23:27:37Z
updated: 2026-12-06T06:31:52Z
transitions:
  - to: ready
    at: 2026-12-05T19:36:47Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-06T00:02:36Z
    by: agent-S-0078
  - to: review
    at: 2026-12-06T00:28:05Z
    by: agent-S-0078
  - to: done
    at: 2026-12-06T06:31:52Z
    by: bytepunx
tags: [tower, chart]
topics: [helm, signet, kluster]
touches: [tower/src/routes/provisioning.ts, tower/src/routes/admin-console.ts, tower/src/lib/signet-bundle-config.ts, tower/src/lib/build-app.ts, tower/spec/behavior/signet-bundle-config.spec.ts, tower/spec/behavior/provisioning.spec.ts, tower/spec/behavior/admin-console.spec.ts, tower/spec/e2e/tenant-provisioning-and-login.e2e.spec.ts, tower/spec/integration/provisioning.integration.spec.ts, integration/config/authstar/tower.yaml, chart/templates/hook-configmap.yaml, chart/values.yaml, chart/tests/render.test.sh, chart/tests/baseline.yaml, chart/README.md, docs/operators/install.md, design/issues/I-0073-tower-hard-codes-the-admin-application-s-upstream-as-web-authstar-platform-so-a.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1538
  priced_by: harness
  turns:
    - day: 2026-12-06
      ceremony: 2
      hand_edits: 1
      work: 43
  models:
    - model: claude-opus-5-5
      input: 162
      output: 32146
      cache_read: 11331758
      cache_write: 227442
      cost: 4.5669
  strategic:
    - kind: planner
      seconds: 254
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 84
          output: 378
          cache_read: 2891853
          cache_write: 222273
          cost: 0.1811
        - model: claude-opus-5-5
          input: 369
          output: 30592
          cache_read: 19223520
          cache_write: 452980
          cost: 9.056
    - kind: orchestrator
      seconds: 52
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 41
          output: 271
          cache_read: 1308816
          cache_write: 203866
          cost: 1.6147
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: flai
    at: 2026-12-03T23:27:37Z
  value: 37.5
  by: planner-S-0078
  at: 2026-12-04T22:52:46Z
forecast:
  duration: 1h30m
  delivery: 2026-12-06T15:29:00Z
  basis: "Its own forecast of 1h30m; 1st in the pull order with an in-progress limit of 2, behind S-0076 and S-0077."
  by: flai
  at: 2026-12-05T23:51:14Z
finalized:
  by: bytepunx
  at: 2026-12-05T19:36:33Z
---
# S-0078 Tower hard-codes the _admin application's upstream as web.authstar-platform, so a release in any other namespace gets an admin console that points at no service

## Goal

This story remediates [I-0073](../../../design/issues/I-0073-tower-hard-codes-the-admin-application-s-upstream-as-web-authstar-platform-so-a.md), "Tower hard-codes the _admin application's upstream as web.authstar-platform, so a release in any other namespace gets an admin console that points at no service". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0073 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0073 is closed with `flai issue close I-0073 --reason` saying what fixed it

## Tasks
- T-0335 Tower writes the _admin application's upstream from its bundle's provisioning.adminUpstreamBase, in place of the hard-coded web.authstar-platform
- T-0336 The chart fills tower's provisioning.adminUpstreamBase with web's service in the release namespace when the values leave it unset, with a render test
- T-0337 The install guide and chart README document tower.config.provisioning.adminUpstreamBase and drop the authstar-platform workaround, and I-0073 is closed
- T-0355 The kluster deploy in s-0078 starts tower on the chart's default adminUpstreamBase, naming web in s-0078

## Notes

Cost of delay inputs set by flai from I-0073. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-03T22:35:55Z, 0 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0073's one instance. Tower stops hard-coding `WEB_UPSTREAM_BASE` (`tower/src/routes/provisioning.ts`). It reads the `_admin` application's upstream from its own bundle, as a new required field `provisioning.adminUpstreamBase`. A missing field stops tower at startup and names the field, as ADR-0102 requires of every bundle field. Both writers of the `_admin` application use the field: tenant creation (`provisioning.ts`) and the admin-console route (`admin-console.ts`). When the values leave the field unset, the chart fills it in `hook-configmap.yaml` as `http://web.<release namespace>.svc.cluster.local:<web.port>`. The chart's web Service is named `web` (`chart/templates/web/service.yaml`). A release in any namespace then works with no extra setting. Tower cannot read portcullis's `webUpstream`, because signet refuses `GetServiceConfig` to it (ADR-0116). Deriving the host from tower's own pod namespace would silently assume web's namespace and port. Both options were set aside for that reason.

Replan, 2026-12-05, after the operator finalized the story. The code is unchanged since the first plan: the constant and its two uses are where they were. S-0071 is now accepted: the kluster deploy installs from the chart and passes `integration/config/authstar/tower.yaml` as `tower.config` (`scripts/kluster-chart-values.sh`). So the harness now leaves the field unset, with a comment, instead of setting it. The deploy in `s-0078` then runs on the chart's default, which is the fix as a consumer installs it. T-0355 is added to run that deploy and record the value before T-0337 closes I-0073. The golden path has no step on the admin console, so T-0355 reads the rendered value rather than a page. Adding such a step would touch `integration/scripts/scenario-golden-path.sh`, which S-0072 rewrites; it is left out.

Tenants provisioned before the fix keep the old upstream until the admin-console route writes their `_admin` application again. That route always resends it. Migrating them is left out of scope.

Touches, each a file:

| Touch | Source | Why |
|-------|--------|-----|
| `tower/src/routes/provisioning.ts`, `tower/src/routes/admin-console.ts` | design (I-0073) | The constant and its two uses |
| `tower/src/lib/signet-bundle-config.ts`, `tower/src/lib/build-app.ts` | co-change, layout | Resolve the new field, fail loud; the test default config |
| `tower/spec/behavior/signet-bundle-config.spec.ts`, `provisioning.spec.ts`, `admin-console.spec.ts` | co-change | The reproducing tests |
| `tower/spec/e2e/tenant-provisioning-and-login.e2e.spec.ts`, `tower/spec/integration/provisioning.integration.spec.ts` | co-change, layout | They build a `ProvisioningConfig`, which gains a field |
| `integration/config/authstar/tower.yaml` | declared, layout | The harness's tower config, which the kluster deploy passes to the chart: a comment that the chart fills the field |
| `chart/templates/hook-configmap.yaml`, `chart/values.yaml` | design, co-change | The chart's default from the release namespace |
| `chart/tests/render.test.sh`, `chart/tests/baseline.yaml` | layout | Render test in a second namespace; the default render changes |
| `chart/README.md`, `docs/operators/install.md` | design (I-0073 names the guide's workaround) | Document the value; drop "install into `authstar-platform`" and the known-issue row |
| `design/issues/I-0073-…md`, `design/issues/summary.md` | design (criterion 2) | `flai issue close` writes them |

`flai touches suggest` also listed `tower/src/actors/tenant_actor.ts`, `tower/src/server.ts`, `tower/TESTING.md`, `chart/templates/_helpers.tpl`, and `tower/package.json`. None of them carries the upstream: `server.ts` passes the resolved config on unchanged, and the hook pushes config as rendered. No folder touch. T-0355 changes no file and has no touches.

No `after`. The story reads nothing that another open story writes; S-0071, whose kluster deploy T-0355 uses, is done. S-0072 (in progress) touches `chart/tests/render.test.sh` and `integration/config/authstar/tower.yaml`, and S-0077 (ready) touches `chart/README.md` and `docs/operators/install.md`. A trial merge judges those overlaps (ADR-0230).

Forecast: `flai forecast` gives 44m: 129 s per unit of size over 15 done remediation stories, times size 20 (2 criteria, 18 touches). It stays raised to 1h30m. The story has a kluster namespace, and each deploy and checks round took about 10m on S-0071; T-0355 makes one or two rounds explicit, plus the chart render test and the close-out. The delivery is flai's replan of 2026-12-05T19:35:55Z on that 1h30m, behind S-0072, S-0074, S-0075, S-0076, and S-0077.

Cost of delay: `flai cod` gives 37.50 USD a week, from flai's input of 15m time lost per 168h cycle at 150 USD an hour. It stands. Until the fix lands, the install guide's workaround (install into `authstar-platform`) bounds the loss.

Layers: T-0335 (tower) and T-0336 (chart) share no file and run together. T-0355 (kluster deploy) waits for both. T-0337 (docs, issue close) waits for all three.
