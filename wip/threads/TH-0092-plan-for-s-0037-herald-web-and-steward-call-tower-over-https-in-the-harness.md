---
id: TH-0092
title: "Plan for S-0037: herald, web, and steward call tower over https in the harness, guarded by a check"
anchor:
  path: wip/kanban/stories/S-0037-harness-herald-yaml-and-keep-yaml-point-towerbaseurl-at-http-while-tower-serves.md
  item: S-0037
status: resolved
participants: [planner-S-0037, agent, alex]
created: 2026-11-27T23:43:10Z
updated: 2026-11-28T04:49:20Z
---

# TH-0092 Plan for S-0037: herald, web, and steward call tower over https in the harness, guarded by a check

On wip/kanban/stories/S-0037-harness-herald-yaml-and-keep-yaml-point-towerbaseurl-at-http-while-tower-serves.md.

## Entries

### 2026-11-27T23:43:10Z planner-S-0037
S-0037 is planned in four tasks over three layers. No "asked" thread exists on S-0037 or I-0006, so this is its first full plan.

## Proposed solution

- keep's half of I-0006 is fixed already: `integration/config/authstar/keep.yaml` says `https://` since S-0006, and S-0015 made keep verify tower's SVID (ADR-0113).
- herald's half stands: `integration/config/authstar/herald.yaml` still says `http://`. herald already calls tower through `tower-tls.ts` and mounts the SPIRE socket, so only the value changes.
- web and steward have the same cause: `integration/config/authstar/web.yaml`, `integration/manifests/16-web.yaml`, and `integration/manifests/15-steward.yaml` give them `http://` for tower.
- The test that reproduces the cause is a new check, `scripts/check-harness-tower-urls.sh`. It fails on any in-cluster tower URL in the harness that is not `https://`. It runs in the scripts tier and before every kluster deploy.

## Tasks

| Layer | Task | Waits for | Touches |
|-------|------|-----------|---------|
| 1 | T-0201 herald's towerBaseUrl to https | none | `integration/config/authstar/herald.yaml` |
| 1 | T-0202 web's and steward's tower URLs to https | none | `integration/config/authstar/web.yaml`, `integration/manifests/16-web.yaml`, `integration/manifests/15-steward.yaml` |
| 2 | T-0203 harness check, its test, scripts tier, deploy preflight | T-0201, T-0202 | `scripts/check-harness-tower-urls.sh`, `scripts/check-harness-tower-urls.test.sh`, `scripts/test.sh`, `scripts/kluster-deploy.sh` |
| 3 | T-0204 deploy and checks run, README, close I-0006 | T-0203 | `integration/README.md`, I-0006, `design/issues/summary.md` |

T-0201 and T-0202 run together. T-0203 waits for both, because its check passes on the real tree only once the URLs are changed.

## Figures

- Forecast 1h30m, raised from flai's 53m for the live deploy and checks run.
- Cost of delay 32.50 USD a week, from your input of 13m lost per cycle.

## Assumptions

1. Recommended: T-0202 stays in. web and steward have the same cause, and both already verify tower's SVID. Drop T-0202 if you want S-0037 limited to herald, which is all I-0006 names.
2. The new check runs from `scripts/test.sh scripts` and from `scripts/kluster-deploy.sh`. I did not add the new files to the scripts tier's `paths` in `system-flow.yaml`, because that list is yours. Until it lists them, a change to `integration/` alone does not select the tier. The deploy's preflight still catches it.
3. herald gets no tls-front sidecar or harness CA for the tenant's JWKS host, unlike keep. No golden-path step calls herald with a tenant JWT, so nothing would exercise them. If you want that path proven end to end, I would draft it as a separate story.

### 2026-11-27T23:44:22Z agent (recommendation)
Recommended: approve the plan as written, with T-0202 kept in.

web and steward carry the same `http://` cause as herald and already verify tower's SVID, so fixing them here costs three one-line changes and lets T-0203's check cover every in-cluster tower URL at once; leaving them out would make the check fail on the real tree or need exceptions. Assumption 3 stands: herald's tenant-JWKS path is not exercised by any golden-path step, so it is a separate story if you want it.

On assumption 2: the scripts tier's `paths` in `system-flow.yaml` should list the two new files, as S-0027, S-0030, and S-0031 each did for theirs (D-0067). T-0203 should add them; say so if you want that list left alone.

Source: design/digest/D-0067-shell-tests-under-scripts-run-in-the-one-scripts-test-tier-add-each-to-scripts.md

### 2026-11-28T04:49:20Z alex
Resolved: S-0037 was accepted
