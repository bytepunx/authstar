---
id: D-0001
title: "Signet source after the monorepo move: accept recommendation"
kind: answer
sources: [TH-0001, S-0001, S-0031]
topics: [all, integration, signet, kluster]
paths: [integration, integration/README.md, integration/scripts/provision.sh, design/system/overview.md]
date: 2026-11-06
status: absorbed
absorbed_by: "design/system/overview.md#cross-cutting"
asked_again: []
cited: [S-0031, T-0165, TH-0031, TH-0057]
---

# D-0001 Signet source after the monorepo move: accept recommendation

Signet's SOPS secrets source moves from the old `authstar-integration` repository to the monorepo's `integration/` folder, and the old per-component repositories are archived along with that switch.

S-0001 folded `authstar-integration` into `bytepunx/authstar` as `integration/` and raised signet's registration as a thread rather than holding the story on it. TH-0001 asked, on `design/system/overview.md` § State on 2026-10-21: "Before the harness is next run, decide whether signet syncs the monorepo's integration/ subdirectory or the old repository stays the registered source. Recommendation: point signet at the monorepo and archive the old per-component repositories together."

The operator, bytepunx, answered at 2026-11-06T17:57:51Z: "accept recommendation". The switch and the archiving are the operator's actions on signet and GitHub (D-0006).

S-0031 (accepted 2026-11-27) settled it another way: no git repository is registered with signet at all. `integration/scripts/provision.sh` pushes the harness's own bundles from the checkout through `SyncBundle` with `scripts/kluster-signet-push.mjs` and `KLUSTER_SIGNET_SECRETS=checkout`, as the story namespaces' deploys already did. So a branch's change to `integration/config/authstar/*.yaml` reaches the cluster on its next push. `design/system/overview.md` § Cross-cutting records this. Archiving `bytepunx/authstar-integration` stays the operator's action (`integration/README.md`).

Source: TH-0001, S-0001, S-0031.
