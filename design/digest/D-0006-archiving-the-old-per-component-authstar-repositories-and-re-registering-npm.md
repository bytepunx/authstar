---
id: D-0006
title: Archiving the old per-component authstar repositories and re-registering npm Trusted Publishing against bytepunx/authstar are the operator's actions
kind: decision
sources: [S-0001, S-0002, S-0130]
topics: [all, release, clients]
paths: [clients/typescript, docs/operators/index.md]
date: 2026-11-06
status: active
absorbed_by: ""
asked_again: []
cited: [S-0031, S-0130, T-0165, T-0168, T-0525, TH-0057, TH-0260]
---

# D-0006 Archiving the old per-component authstar repositories and re-registering npm Trusted Publishing against bytepunx/authstar are the operator's actions

S-0001 recorded in its narrative's Decisions: "The old per-component GitHub repositories, their CI, and the npm Trusted Publishing bound to `bytepunx/authstar-clients` are left untouched; archiving them and re-registering the publisher are operator actions, noted in S-0002."

S-0002 then ported the two npm publish workflows to the monorepo's root, with `clients/typescript` paths and the same file names, "so re-registering the npm Trusted Publisher against `bytepunx/authstar` is the only step left to publish from here." No story's agent archives the old repositories or changes the npm publisher.

The operator has since decided, on TH-0001, that signet's secrets source moves to the monorepo's `integration/` and the old repositories are archived together with that switch (D-0001). S-0002's workflows have been on `main` since the operator merged its branch on 2026-11-06 (5263a88, D-0017).

S-0130 (accepted 2026-12-17) added four packages that were never published. Its narrative's Decisions: "npm Trusted Publishing can be registered only on an existing package (to the agent's knowledge), so docs/operators/index.md has an owner publish each new package's first version by hand, then register the publisher (D-0006)." `docs/operators/index.md` § "Publishing the client packages to npm" lists each package, its release tag, its workflow file, and its state on npm, and gives those steps. So a story that adds a package to a registry with trusted publishing documents the operator's first publish and registration there, and does neither itself.

Source: S-0001, S-0002, S-0130 (`wip/archive/agents/S-0130.md` § Decisions).
