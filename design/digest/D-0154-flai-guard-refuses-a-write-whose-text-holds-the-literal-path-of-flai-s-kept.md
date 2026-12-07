---
id: D-0154
title: "flai guard refuses a write whose text holds the literal path of flai's kept kluster kubeconfig: describe the file without its path"
kind: cause
sources: [S-0089, T-0411]
topics: [tooling, kluster, issues, all]
paths: [scripts/lib-kluster.sh]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0154 flai guard refuses a write whose text holds the literal path of flai's kept kluster kubeconfig: describe the file without its path

S-0089's agent, recording system-flow's I-0446 for I-0074, had its first issue note refused by `flai guard`, because the note held the literal path of flai's kept kubeconfig, the file under flai's cache folder that flai's kluster steps read. It rewrote the note to describe the file without its path, and the issue was recorded. The guard also refused unsetting `FLAI_AGENT` to get past it (flai's ADR-0143).

So an agent writing an issue, a thread entry, a narrative, or an item that names flai's kept kluster kubeconfig names it in words, such as "flai's kept kubeconfig", and never writes its path. A refusal is not worked around, by another command or by changing the agent's identity.

Source: `wip/archive/agents/S-0089.md` § Decisions; T-0411.
