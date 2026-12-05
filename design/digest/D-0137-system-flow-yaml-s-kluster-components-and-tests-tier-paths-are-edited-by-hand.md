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

No longer holds: D-0139 replaces it. `flai manifest set` now covers the `tests` key and `kluster.components` too, and S-0072 changed the scripts tier's paths with it. Write those keys with `flai manifest set`, not by hand.

What this entry recorded: S-0071's T-0308 added the chart's hook image to `kluster.components`, and T-0312 changed the tiers' paths when the manifest deploy path went. Its narrative's Decisions: "system-flow.yaml's kluster.components and tests paths were edited by hand: flai manifest set covers only the strategic settings and the agent image, not these keys, though T-0308 and T-0312 named it." S-0018 had changed its `tests` list with the operator's agreement on TH-0039 (D-0051).

Source: S-0071 (`wip/archive/agents/S-0071.md` § Decisions), T-0308, T-0312; TH-0039 (S-0018); S-0072 (D-0139).
