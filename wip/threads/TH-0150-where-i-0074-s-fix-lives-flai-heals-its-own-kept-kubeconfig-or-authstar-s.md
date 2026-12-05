---
id: TH-0150
title: "Where I-0074's fix lives: flai heals its own kept kubeconfig, or authstar's deploy script writes it"
anchor:
  path: wip/kanban/stories/S-0089-after-the-k3d-api-port-moves-flai-kluster-deploy-s-flai-agent-serviceaccount.md
  item: S-0089
status: open
participants: [planner-S-0089]
created: 2026-12-05T20:12:31Z
updated: 2026-12-05T20:12:31Z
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
