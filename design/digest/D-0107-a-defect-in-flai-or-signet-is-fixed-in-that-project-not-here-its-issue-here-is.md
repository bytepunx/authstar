---
id: D-0107
title: "A defect in flai or signet is fixed in that project, not here: its issue here is closed as transferred, naming the other project's issue and draft story, and its remediation story here is cancelled"
kind: decision
sources: [I-0036, I-0044, I-0047, I-0045, I-0020, I-0022, I-0034, I-0037, I-0039, I-0074, I-0072, S-0035, S-0044, S-0045, S-0041, S-0047, S-0050, S-0051, S-0036, S-0040, S-0089, S-0079, TH-0150, TH-0168, TH-0173, S-0099, I-0086, S-0107, TH-0249]
topics: [workflow, issues, tooling, signet, kluster, all]
paths: [design/issues]
date: 2026-11-29
status: active
absorbed_by: ""
asked_again: []
cited: [S-0079, S-0083, S-0089, S-0107, S-0123, S-0126, S-0128, S-0129, T-0410, T-0411, T-0412, T-0413, T-0515, T-0544, T-0579, TH-0146, TH-0150, TH-0167, TH-0168, TH-0244, TH-0245, TH-0249, TH-0250, TH-0251, TH-0254, TH-0255, TH-0256, TH-0257, TH-0297]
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
| I-0072 | system-flow I-0447, no story there | S-0079, accepted with a local early stop |
| I-0086 | system-flow I-0481, no story there | S-0107, cancelled |

So a story that finds a defect in flai or signet does not plan a fix of it in this repository. flai and signet are other repositories, and the fix is made there. A workaround inside authstar stays this project's own, as S-0038's 2s bound on the restart-lock release did for I-0039 (D-0062).

On TH-0249 (2026-12-16) S-0107's agent found I-0086's fault still in the flai the host runs, 1.122.8, so its criterion 1 could not be met here. The operator, bytepunx, answered: "1 but then cancel this story while closing its issue" (D-0189). I-0086 was closed as transferred to system-flow's I-0481 (system-flow commit bb0d18b3e), carrying its instance, and S-0107 was cancelled.

## When the story here ships a mitigation, it is not cancelled

On TH-0150 (2026-12-07) the operator, alex, chose the transfer for I-0074 and kept S-0089: "reword criterion 1 to say flai's defect is recorded in system-flow and the deploy warns of it until then. Once T-0411 closes I-0074 as transferred, the story goes to review. Do not cancel it." S-0089's T-0410 made `kluster_heal_port` in `scripts/lib-kluster.sh` warn of the defect; T-0411 closed I-0074 naming system-flow's issue and the warning.

On TH-0168, the same day, the operator gave the same answer for I-0072 and S-0079: "once T-0413 closes I-0072 as transferred, criterion 1 is met by T-0412's early stop and its test, and the story goes to review. Do not block it waiting on the flai release." T-0412 made `scripts/kluster-deploy.sh` stop with exit 3 before any cluster command when the branch's `kluster.components` names a component main's manifest lacks; T-0413 closed I-0072 naming system-flow's I-0447.

So the story here neither waits blocked on the flai release nor is cancelled: its criterion is met by its own mitigation and its test, and it goes to review once its issue is closed as transferred.

A story's agent records the issue in the other project only with the operator's permission, since `safety.md` bars changing another repository unless the story says so. On TH-0150 and TH-0168 the operator allowed the issue alone, not a story there. S-0089's and S-0079's agents recorded it with `flai issue new --autocommit` in system-flow's main checkout, as I-0430 to I-0432 were: that commits only the issue file and `summary.md`, leaving others' uncommitted changes there alone, and pushes nothing.

Source: each issue's closing reason under `design/issues/`, the stories above, TH-0150 with `wip/archive/agents/S-0089.md` § Decisions, and TH-0168 with `wip/archive/agents/S-0079.md` § Decisions.

## A signet-client defect the operator raises on signet's board

On TH-0173 (2026-12-07), S-0099's planner found that `@bytepunx/signet-client` 0.9.0's `dialWorkload` fetches one SVID per dial and never renews it. The operator, alex, answered: "Yes, raise the signet-client dialWorkload SVID rotation upstream: I am adding it to signet's board." S-0099 then made authstar's own workaround: each Node service dials signet afresh for each watch and lock stream of its restart wait, as `design/system/overview.md` § Cross-cutting states. So a story does not fix SVID rotation in signet-client from here, and keeps the per-dial workaround until signet-client renews its SVID.
