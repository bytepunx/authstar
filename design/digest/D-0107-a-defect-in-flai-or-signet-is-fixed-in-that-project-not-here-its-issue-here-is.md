---
id: D-0107
title: "A defect in flai or signet is fixed in that project, not here: its issue here is closed as transferred, naming the other project's issue and draft story, and its remediation story here is cancelled"
kind: decision
sources: [I-0036, I-0044, I-0047, I-0045, I-0020, I-0022, I-0034, I-0037, I-0039, I-0074, S-0035, S-0044, S-0045, S-0041, S-0047, S-0050, S-0051, S-0036, S-0040, S-0089, TH-0150]
topics: [workflow, issues, tooling, signet, kluster, all]
paths: [design/issues]
date: 2026-11-29
status: active
absorbed_by: ""
asked_again: []
cited: [S-0079, S-0083, S-0089, T-0410, T-0411, T-0412, T-0413, TH-0146, TH-0150, TH-0167, TH-0168]
---

# D-0107 A defect in flai or signet is fixed in that project, not here: its issue here is closed as transferred, naming the other project's issue and draft story, and its remediation story here is cancelled

On 2026-11-29 the operator, alex, cancelled every remediation story in this project whose defect lies in flai or in signet, and closed each issue with a reason naming where it went. I-0036's reason is typical: "Transferred to the system-flow project on 2026-11-29 as its I-0430, with draft story S-0861, carrying this issue's instances. The defect is in flai, so it is fixed there, not here."

| Here | Went to | Story here |
|------|---------|------------|
| I-0037 | system-flow I-0428, S-0860 | S-0036, cancelled |
| I-0036, I-0044 | system-flow I-0430, S-0861 | S-0035, S-0044, cancelled |
| I-0047, I-0045 | system-flow I-0431, S-0862 | S-0045, S-0047, cancelled |
| I-0020, I-0022, I-0034 | system-flow I-0432, S-0863 | S-0041, S-0050, S-0051, cancelled |
| I-0039 | signet I-0018, S-0036 there | S-0040, cancelled |
| I-0074 | system-flow I-0446, no story there | S-0089, accepted with a local warning |

So a story that finds a defect in flai or signet does not plan a fix of it in this repository. flai and signet are other repositories, and the fix is made there. A workaround inside authstar stays this project's own, as S-0038's 2s bound on the restart-lock release did for I-0039 (D-0062).

## When the story here ships a mitigation, it is not cancelled

On TH-0150 (2026-12-07) the operator, alex, chose the transfer for I-0074 and kept S-0089: "reword criterion 1 to say flai's defect is recorded in system-flow and the deploy warns of it until then. Once T-0411 closes I-0074 as transferred, the story goes to review. Do not cancel it." S-0089's T-0410 made `kluster_heal_port` in `scripts/lib-kluster.sh` warn of the defect; T-0411 closed I-0074 naming system-flow's issue and the warning.

A story's agent records the issue in the other project only with the operator's permission, since `safety.md` bars changing another repository unless the story says so. On TH-0150 the operator allowed the issue alone, not a story there. S-0089's agent recorded it with `flai issue new --autocommit` in system-flow's main checkout, as I-0430 to I-0432 were: that commits only the issue file and `summary.md`, leaving others' uncommitted changes there alone, and pushes nothing.

Source: each issue's closing reason under `design/issues/`, the stories above, and TH-0150 with `wip/archive/agents/S-0089.md` § Decisions.
