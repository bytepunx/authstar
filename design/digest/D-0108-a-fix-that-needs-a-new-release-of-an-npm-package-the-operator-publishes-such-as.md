---
id: D-0108
title: "A fix that needs a new release of an npm package the operator publishes, such as node-flakes, waits until npm view answers that version: the agent prepares the patch in scratch and asks, never a git or file dependency"
kind: decision
sources: [S-0034, TH-0122, I-0033, TH-0089, S-0049, I-0046, S-0111, TH-0268, I-0089]
topics: [dependencies, node, postgres, workflow, all]
paths: [design/tech/tech-stack.md, tower/package.json, keep/package.json, herald/package.json]
date: 2026-11-29
status: active
absorbed_by: ""
asked_again: []
cited: [S-0049, S-0111, S-0124, T-0441, T-0509, TH-0089, TH-0202, TH-0247, TH-0268]
---

# D-0108 A fix that needs a new release of an npm package the operator publishes, such as node-flakes, waits until npm view answers that version: the agent prepares the patch in scratch and asks, never a git or file dependency

S-0034 needed node-flakes 2.1.1 for I-0033, but npm served only 2.1.0. Its narrative's Decisions: "Publishing to the operator's npm account is outside this repository and the operator's to do, so I prepared the patch in bin/S-0034 and asked on TH-0122 instead of using a git or file dependency."

On TH-0122 the agent recommended that the operator apply the patch in `arobson/node-flakes` and release it to npm. It advised against an in-repo shim in place of the release. The managing session applied the patch and tagged `v2.1.1` at the operator's instruction, and said: "The operator publishes it to npm. Do not start T-0209 to T-0214 until `npm view node-flakes version` answers 2.1.1." A tag alone was not enough: the agent started its tasks only once npm served 2.1.1.

The operator chose the same way for consequent-postgres. S-0049 needed it to take tower's own pg pool (I-0046). On TH-0089 agent-S-0049 replaced its earlier in-repo shim recommendation with an upstream release, citing this entry, and prepared the patch in `bin/S-0049`. The operator answered on 2026-12-02: "I have published the patch but npm is lagging significantly, can you set up a watch for the version to show 2.1.0 then proceed with option 1?" S-0049's narrative records: "npm already served 2.1.0, so no watch was set up. S-0049 bumps tower to it and passes tower's own pool."

S-0111 did it a third time, for consequent-postgres 2.1.1 (I-0089). Its narrative's Decisions: "The fix lands upstream as consequent-postgres 2.1.1, published by the operator; no git or file dependency and no runtime shim meanwhile (D-0108)." On TH-0268 its agent put the patch and a patched clone under `bin/S-0111` in its worktree, with the checks it ran, and recommended the release, marked for the operator alone. The operator released 2.1.1 through the upstream pull request and release-please. The reply on TH-0268 confirmed that `npm view consequent-postgres version` answered 2.1.1 and that the published `dist/` held the fix before S-0111 bumped keep, tower, and herald to ^2.1.1.

So a story blocked on an upstream npm release writes the patch and its tests in its worktree's scratch, asks on a thread with that release as its recommended answer, and waits. It goes on once `npm view <package> version` answers the release. It does not depend on a git URL or a local path in the meantime, and does not shim the library at runtime.

Source: S-0034 (`wip/archive/agents/S-0034.md` § Decisions), TH-0122, TH-0089, S-0049 (`wip/archive/agents/S-0049.md` § Decisions), S-0111 (`wip/archive/agents/S-0111.md` § Decisions), TH-0268.
