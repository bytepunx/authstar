---
id: I-0074
title: After the k3d API port moves, flai kluster deploy's flai-agent ServiceAccount step uses the stale kept kubeconfig and fails a deploy that passed
class: blocker
status: closed
count: 1
cost: 40m
first_reported: 2026-12-04T21:08:44Z
last_reported: 2026-12-04T21:08:44Z
updated: 2026-12-07T19:57:46Z
---

# I-0074 After the k3d API port moves, flai kluster deploy's flai-agent ServiceAccount step uses the stale kept kubeconfig and fails a deploy that passed

## Description
After the k3d API port moves, flai kluster deploy's flai-agent ServiceAccount step uses the stale kept kubeconfig and fails a deploy that passed

## Instances

### 2026-12-04T21:08:44Z
Story: S-0071.
S-0071, 2026-12-04: the k3d API moved from 127.0.0.1:40820 to 41154 (I-0023). scripts/kluster-deploy.sh healed it with a copy at state/s-0071/kubeconfig and deployed s-0071 at c905ca83 and 4ab3011a. flai's next step, "making the ServiceAccount flai-agent in the namespace s-0071", went on with the kept kubeconfig and failed with "dial tcp 127.0.0.1:40820: connect: connection refused", so both deploy jobs failed and kluster_checks is refused. Only flai kluster up, which agents may not run, writes the kept kubeconfig again. The same stale file made the operator's golden-path run into authstar die at its first port-forward after 45 minutes (TH-0139): the scenario now uses the healed copy too.

## Remediation

Story S-0089 remediates this issue, created from it at 2026-12-05T20:09:35Z.
Closed 2026-12-07T19:57:46Z: Transferred to the system-flow project on 2026-12-07 as its I-0446, carrying this issue's instance and its I-0367's unbuilt suggestion that flai write the kept kubeconfig again before a kluster job. The defect is in flai, so it is fixed there, not here (D-0107; operator on TH-0150). Until an installed flai heals it, S-0089's T-0410 makes kluster_heal_port in scripts/lib-kluster.sh warn, whenever it heals a moved port, that flai's own later steps, such as making the ServiceAccount flai-agent, still read the stale kept kubeconfig and that the operator's flai kluster up writes it again; scripts/test-kluster-kubeconfig.sh tests the warning.
