---
id: D-0137
title: system-flow.yaml's kluster.components and tests tier paths are edited by hand, since flai manifest set covers only the strategic settings and the agent image
kind: decision
sources: [S-0071, T-0308, T-0312, TH-0039, S-0018]
topics: [kluster, workflow, all]
paths: [system-flow.yaml]
date: 2026-12-05
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0137 system-flow.yaml's kluster.components and tests tier paths are edited by hand, since flai manifest set covers only the strategic settings and the agent image

The project map says `system-flow.yaml` is edited only in `name`, `description`, and `dashboard`, and that `flai` owns the rest. But `flai manifest set` covers only the strategic settings and the agent image, not the `kluster:` block's `components` or the `tests` tiers' paths. A story that changes those keys does so with the operator's agreement, as S-0018 did for its `tests` list on TH-0039 (D-0051).

S-0071's T-0308 added the chart's hook image to `kluster.components`, and T-0312 changed the tiers' paths when the manifest deploy path went. Its narrative's Decisions: "system-flow.yaml's kluster.components and tests paths were edited by hand: flai manifest set covers only the strategic settings and the agent image, not these keys, though T-0308 and T-0312 named it." Run `flai check --strict` after such an edit.

A component added there reaches a story's own deploy only once it is on main (D-0130, I-0072).

Source: S-0071 (`wip/archive/agents/S-0071.md` § Decisions), T-0308, T-0312; TH-0039 (S-0018).
