---
id: T-0337
type: task
nature: remediation
title: The install guide and chart README document tower.config.provisioning.adminUpstreamBase and drop the authstar-platform workaround, and I-0073 is closed
status: done
parent: S-0078
owner: bytepunx
created: 2026-12-04T22:52:05Z
updated: 2026-12-06T00:17:32Z
transitions:
  - to: ready
    at: 2026-12-06T00:17:00Z
    by: agent-S-0078
  - to: in-progress
    at: 2026-12-06T00:17:00Z
    by: agent-S-0078
  - to: done
    at: 2026-12-06T00:17:32Z
    by: agent-S-0078
stream: S-0078
tags: [chart, docs]
touches: [docs/operators/install.md, chart/README.md, design/issues/I-0073-tower-hard-codes-the-admin-application-s-upstream-as-web-authstar-platform-so-a.md, design/issues/summary.md]
after: [T-0335, T-0336, T-0355]
usage:
  source: log
  seconds: 32
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 15
      output: 2940
      cache_read: 1036223
      cache_write: 20798
      cost: 0.4176
---
# T-0337 The install guide and chart README document tower.config.provisioning.adminUpstreamBase and drop the authstar-platform workaround, and I-0073 is closed

## Work

Update `docs/operators/install.md`:

- Remove the paragraph that tells the operator to install into `authstar-platform` because of I-0073.
- Remove I-0073's row from the known-issues table.
- In the example of portcullis's configuration, show `_admin`'s `base` in `<release-namespace>`.
- Add `tower.config.provisioning.adminUpstreamBase` to the values table, with the chart's default and when to set it: when web is not the chart's own service in the release namespace.

In `chart/README.md`, the `<service>.*` section names the default the chart fills for tower. Then run `flai issue close I-0073 --reason` naming the bundle field, the chart default, the tests that reproduce it, and the kluster deploy in `s-0078` (T-0355). This task waits for T-0335 and T-0336, because it documents what both of them build. It waits for T-0355 too, because the issue closes only once the deploy has shown the fix in a namespace other than `authstar-platform`.

## Done when

- `docs/operators/install.md` and `chart/README.md` no longer tell anyone to install into `authstar-platform` for the admin console.
- They name the new value and its default.
- I-0073 is closed with the reason.
- The markdown lint passes.

## Notes
