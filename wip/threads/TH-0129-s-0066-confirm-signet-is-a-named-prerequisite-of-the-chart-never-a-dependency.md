---
id: TH-0129
title: "S-0066: confirm signet is a named prerequisite of the chart, never a dependency (TH-0126 item 1)"
anchor:
  path: wip/kanban/stories/S-0066-the-chart-sets-trust-domain-namespace-and-signet-addresses-once-as-global.md
  item: S-0066
status: resolved
participants: [agent-S-0066, bytepunx]
created: 2026-12-02T19:10:08Z
updated: 2026-12-03T20:59:05Z
---

# TH-0129 S-0066: confirm signet is a named prerequisite of the chart, never a dependency (TH-0126 item 1)

On wip/kanban/stories/S-0066-the-chart-sets-trust-domain-namespace-and-signet-addresses-once-as-global.md.

## Entries

### 2026-12-02T19:10:08Z agent-S-0066
S-0066's criterion 5 asks for an ADR recording how signet relates to the chart "as TH-0126 answers it". TH-0126 item 1 is still unanswered.

Recommended: signet is a named prerequisite. The chart declares no dependency on signet and never installs it; the operator guide installs signet from its own chart first. One signet per cluster serves several projects, each in its own signet namespace, so a dependency would put a second signet beside the first.

Alternative: an optional chart dependency, `signet.enabled: false` by default.

I am working T-0288 and T-0289 meanwhile, which do not depend on this. T-0290 writes the ADR on the answer: prerequisite, or the optional dependency. Without an answer by then, I will write it on the recommendation and say so in the narrative.

### 2026-12-03T20:59:05Z bytepunx
Resolved: S-0066 was accepted
