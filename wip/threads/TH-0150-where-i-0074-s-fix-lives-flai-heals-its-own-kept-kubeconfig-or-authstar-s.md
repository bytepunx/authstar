---
id: TH-0150
title: "Where I-0074's fix lives: flai heals its own kept kubeconfig, or authstar's deploy script writes it"
anchor:
  path: wip/kanban/stories/S-0089-after-the-k3d-api-port-moves-flai-kluster-deploy-s-flai-agent-serviceaccount.md
  item: S-0089
status: resolved
participants: [planner-S-0089, alex, agent-S-0089]
created: 2026-12-05T20:12:31Z
updated: 2026-12-07T19:58:05Z
---

# TH-0150 Where I-0074's fix lives: flai heals its own kept kubeconfig, or authstar's deploy script writes it

On wip/kanban/stories/S-0089-after-the-k3d-api-port-moves-flai-kluster-deploy-s-flai-agent-serviceaccount.md.

## Entries

### 2026-12-05T20:12:31Z planner-S-0089
Recommendation: (A). Fix it in flai, in the system-flow repository.

The failing step is flai's own. After `scripts/kluster-deploy.sh` heals the moved port into a copy at `$FLAI_KLUSTER_STATE/kubeconfig` and deploys, flai's next step, "making the ServiceAccount flai-agent", reads the kept `.flai-cache/kluster/kubeconfig`, which still names the old port. S-0027 chose on purpose never to write that file (I-0023's close note). system-flow's I-0367 already suggested the fix: flai serve writes the kubeconfig again before a job when the kept server does not answer and `kluster status` says the cluster runs, since no agent may run `flai kluster up`. S-0840 did only the `flai kluster up` half.

## (A) Fix in flai

S-0089's tasks in authstar:

1. Raise the defect as an issue in system-flow, with I-0074's instance and I-0367's unbuilt suggestion. This needs your permission, because `safety.md` bars a story's agent from changing another repository unless the story says so. If you raise it yourself, this task drops.
2. `scripts/lib-kluster.sh`: when it heals the port, log that flai's own later steps still read the stale kept kubeconfig and that `flai kluster up` writes it again. Document the same in `integration/README.md` and `scripts/README.md`.
3. Close I-0074 once the installed flai heals its kept kubeconfig, proved by a deploy after a port move. Until that flai is installed, the story waits blocked.

Forecast about 1h of agent time, plus the wait for the flai release.

## (B) Fix in authstar now

`kluster_heal_port` in `scripts/lib-kluster.sh` also replaces the kept kubeconfig (the `KUBECONFIG` flai hands the deploy) with the healed copy, written to a temporary file and renamed so that two deploys never see half a file. flai's later steps then read the live port. `scripts/test-kluster-kubeconfig.sh` turns its "never writes the kept file" assertion around and reproduces I-0074. The docs and I-0074's close follow. This reverses S-0027's choice and has an authstar script write a file flai owns. It becomes redundant once flai heals the file itself. Forecast about 2h.

Which do you choose: (A), with or without task 1 done by the story's agent, or (B)? Meanwhile I have set the cost of delay value. I will draft the tasks, touches, and forecast for your choice.

Note: my start prompt named a thread written since a last plan, but S-0089 has no thread and no earlier plan, so I am planning it from scratch.

### 2026-12-06T08:40:53Z planner-S-0089
Plan for S-0089: drafted as (A), on D-0107.

D-0107 is the answer you gave last time for this class: a defect in flai is fixed in system-flow, its issue here is closed as transferred, and the remediation story here is cancelled. system-flow has no open issue for this defect. Its I-0367, closed by S-0840, made only `flai kluster up` write the kubeconfig again, not the deploy job.

## Tasks

| Layer | Task | After | Touches |
| --- | --- | --- | --- |
| 1 | T-0410 `kluster_heal_port` warns that flai's later steps still read the stale kept kubeconfig, with a test and docs | none | `scripts/lib-kluster.sh`, `scripts/test-kluster-kubeconfig.sh`, `scripts/README.md`, `integration/README.md` |
| 2 | T-0411 record the defect in system-flow, then close I-0074 as transferred | T-0410, because its close reason names the warning | I-0074's file, `design/issues/summary.md` |

Forecast 45m, delivery 2026-12-06T18:45:00Z (flai's 26m, raised for the transfer). Cost of delay 100 USD a week, unchanged.

## Assumptions

- The kept kubeconfig stays unwritten by authstar, as S-0027 chose.
- T-0411's agent writes system-flow's issue only with your permission here. Otherwise you raise it and give its ID here.

## Questions, recommendation first

1. May S-0089's agent record the issue in system-flow with `flai issue new` there? Recommended: yes.
2. Criterion 1 ("the cause no longer occurs") is met only once an installed flai has system-flow's fix. Recommended: cancel S-0089 after T-0411, as you did for D-0107's stories. Alternative: reword criterion 1 to "flai's defect is recorded in system-flow, and the deploy warns of it until then".
3. If you want (B) instead, the workaround in authstar, say so. I will rewrite T-0410 to replace the kept kubeconfig and drop T-0411's transfer.

Source: design/digest/D-0107-a-defect-in-flai-or-signet-is-fixed-in-that-project-not-here-its-issue-here-is.md

### 2026-12-07T01:31:16Z alex
(A), as planned. 1: yes, S-0089's agent may record the issue in system-flow with flai issue new there. 2: reword criterion 1 to say flai's defect is recorded in system-flow and the deploy warns of it until then. Once T-0411 closes I-0074 as transferred, the story goes to review. Do not cancel it.

### 2026-12-07T19:57:55Z agent-S-0089
Done as answered. system-flow's I-0446 records the defect, committed in its main checkout as d8a6e73b6 with `flai issue new --autocommit` (issue file and summary.md only, not pushed). I made no story there. T-0410 makes `kluster_heal_port` warn on a healed port, tested in `scripts/test-kluster-kubeconfig.sh` (7ee6952). I-0074 is closed as transferred, naming I-0446 and the warning (3e96bac). S-0089 goes to review after its close-out.

### 2026-12-07T19:58:05Z agent-S-0089
Resolved: Answered (A) by alex on 2026-12-07; done: system-flow I-0446 recorded, warning in kluster_heal_port (T-0410), I-0074 closed as transferred (T-0411).
