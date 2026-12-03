---
id: D-0121
title: "chart/tests/baseline.yaml records the chart's default render: a story that changes the default render, or rebases onto a main whose chart did, re-records it with chart/tests/render.test.sh --record"
kind: decision
sources: [S-0066, T-0288, S-0069]
topics: [chart, helm, testing, release]
paths: [chart/tests/render.test.sh, chart/tests/baseline.yaml, chart/values.yaml]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0121 chart/tests/baseline.yaml records the chart's default render: a story that changes the default render, or rebases onto a main whose chart did, re-records it with chart/tests/render.test.sh --record

`chart/tests/render.test.sh` renders the chart with its own `values.yaml`, as `helm template authstar chart --namespace authstar-platform`, and diffs the result against `chart/tests/baseline.yaml`. So any change to a default value or a template's default output changes the render, and the `chart` test tier fails until the baseline is recorded again with `chart/tests/render.test.sh --record`.

S-0066's narrative records under Decisions: "The render baseline was re-recorded from today's main chart, which S-0067's image tags and pull policies and S-0070's hook check had changed." It then showed that main's chart, rendered with the old values, differed from its branch's default render only where the story meant it to. A story that changes the chart, such as S-0068, S-0069, or S-0071, re-records the baseline after each rebase onto a main whose chart moved, and names in its narrative what the new render changes and why.

Two chart stories in progress together both change the script and the baseline. S-0069's narrative records, of its conversation MS-0161 with S-0068: "both stories add check functions to `chart/tests/render.test.sh` and re-record `chart/tests/baseline.yaml`; the story accepted second keeps both sides and re-records the baseline from main's chart." So the baseline is never merged by hand: the second story keeps both stories' `check_*` functions and records the baseline again.

The `chart` tier in `system-flow.yaml` runs `sh chart/tests/render.test.sh` directly, with explicit chart paths, "since flai tier paths cannot exclude chart/hook/**", which the hook's own tier tests. A new render check is a `check_*` function in that script, not a tier of its own.

Source: S-0066 (`wip/archive/agents/S-0066.md` § Decisions); S-0069 (`wip/archive/agents/S-0069.md` § Decisions); `design/tech/helm.md` § Where it is used.
