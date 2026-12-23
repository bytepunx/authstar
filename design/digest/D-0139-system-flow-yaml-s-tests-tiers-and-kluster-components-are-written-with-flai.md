---
id: D-0139
title: system-flow.yaml's tests tiers and kluster.components are written with flai manifest set, by the story's agent, not by a task sub-agent or by hand
kind: decision
sources: [S-0072, S-0071, S-0108, S-0130, S-0132, T-0533, S-0141, S-0144]
topics: [kluster, workflow, all]
paths: [system-flow.yaml]
date: 2026-12-05
status: active
absorbed_by: ""
asked_again: []
cited: [S-0088, S-0092, S-0093, S-0096, S-0117, S-0130, S-0141, S-0144, S-0148, T-0394, T-0400, T-0412, T-0592, T-0611, TH-0164]
---

# D-0139 system-flow.yaml's tests tiers and kluster.components are written with flai manifest set, by the story's agent, not by a task sub-agent or by hand

`flai manifest set` now takes the `tests` key and `kluster.components`, beside the strategic settings and the agent image: its `--help` lists `tests (tests)` and `kluster.components (components)`. So a story that changes a test tier's paths or adds a kluster component writes them with `flai manifest set`, not by hand. This replaces D-0137, which S-0071 wrote while the command did not cover those keys.

S-0072's narrative records under Decisions: "system-flow.yaml is flai's to write: any tier path change is made by the story's agent with flai manifest set, not by a task sub-agent." It did so when `scripts/check-harness-tower-urls.sh` began reading `chart/values.yaml`: "the scripts tier selects chart/values.yaml for it (flai manifest set)."

No key covers one tier's paths alone: `tests` is a list, and `flai manifest set tests=...` writes the whole list. Its `--help` says each tier's comments stay with the tier while its name stays in the list. So give every tier, with the one you change. S-0093 did this for T-0394: "manifest tiers' paths written with flai manifest set tests=... by the story's agent (D-0139)." S-0108 edited the scripts tier's paths line by hand instead, recording "flai manifest set has no key for a tier's paths". That is true of a single tier, but `tests` covers the change. A hand edit is still right in one case: resolving a conflict in the manifest during a rebase, where `flai manifest set` cannot run (S-0093, D-0055).

Keep the change with the story's agent, in the story's worktree, so that task sub-agents running in parallel do not write the manifest at once. Run `flai check --strict` after it. A component added there reaches a story's own deploy only once it is on main (D-0130).

The same holds for `system-flow.yaml`'s sub-projects, written with `flai subproject` rather than `flai manifest set`. S-0130's narrative records under Decisions: "system-flow.yaml's sub-projects for the four packages are written by me, the story's agent, with flai subproject, not by T-0525's sub-agent (D-0139: the manifest is flai's and the story agent's to write)."

flai guard holds the rule for sub-projects: it refuses `flai subproject add` to a task sub-agent. S-0132's narrative records under Decisions: "T-0533: flai guard refused flai subproject add to the sub-agent, so I ran it: the sub-project is authstar-go (clients/go, kind go), beside authstar-client." So a story that adds a sub-project runs `flai subproject add` as the story's agent from the start, rather than giving it to a task's sub-agent.

S-0141 (accepted 2026-12-18) did the same for the scripts tier: "system-flow.yaml's scripts tier paths are written by me, the story's agent, with flai manifest set tests=..., not by T-0592's sub-agent (D-0139)."

S-0144 (accepted 2026-12-22) gave five integration tiers `suite: integration` in `system-flow.yaml`, and its agent worked that task itself rather than hand it to a sub-agent: "Both tasks are worked by me, the story's agent, not a task sub-agent: system-flow.yaml's tests are written with flai manifest set by the story's agent (D-0139)."

Source: S-0072 (`wip/archive/agents/S-0072.md` § Decisions); S-0071 (D-0137); S-0108 (`wip/archive/agents/S-0108.md` § Decisions); S-0130 (`wip/archive/agents/S-0130.md` § Decisions); S-0132 (`wip/archive/agents/S-0132.md` § Decisions), T-0533; S-0141 (`wip/archive/agents/S-0141.md` § Decisions); S-0144 (`wip/archive/agents/S-0144.md` § Decisions).
