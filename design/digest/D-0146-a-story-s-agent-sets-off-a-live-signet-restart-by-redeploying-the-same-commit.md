---
id: D-0146
title: "A story's agent sets off a live signet restart by redeploying the same commit over its running namespace: the deploy's hook rewrites every bundle, and the agent's kluster account cannot reach signet's admin API"
kind: decision
sources: [S-0084]
topics: [kluster, signet, testing, integration]
paths: [scripts/kluster-deploy.sh, integration/scripts/lib.sh, design/issues/I-0040-a-redeploy-into-a-namespace-with-running-services-replaces-their-signet-bundles.md]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0146 A story's agent sets off a live signet restart by redeploying the same commit over its running namespace: the deploy's hook rewrites every bundle, and the agent's kluster account cannot reach signet's admin API

S-0084 had to show chronicle restarting in its container under the signet restart lock (ADR-0121). A restart needs a bundle change, and the story's agent cannot change a bundle through signet's admin API: its namespace-scoped kluster account does not reach it, and it never borrows flai's tokens (D-0132).

Its narrative's Decisions: "The chronicle restart was set off by redeploying the same commit over running pods (the hook rewrites every bundle, I-0040), since the agent's kluster credentials cannot reach signet's admin API." The redeploy at 45f04454 restarted chronicle in its container: restart count 0, no BackOff event, about 4.1s from its lock line to its next listening line.

A kluster deploy waits for the restarts its signet step sets off (D-0061), so the namespace is settled when the deploy ends. A rerun of the checks alone changes no bundle and sets off no restart (D-0105).

Source: S-0084 (`wip/archive/agents/S-0084.md` § Decisions).
