---
id: D-0108
title: "A fix that needs a new release of an npm package the operator publishes, such as node-flakes, waits until npm view answers that version: the agent prepares the patch in scratch and asks, never a git or file dependency"
kind: decision
sources: [S-0034, TH-0122, I-0033]
topics: [dependencies, node, workflow, all]
paths: [design/tech/tech-stack.md]
date: 2026-11-29
status: active
absorbed_by: ""
asked_again: []
cited: [S-0049, TH-0089]
---

# D-0108 A fix that needs a new release of an npm package the operator publishes, such as node-flakes, waits until npm view answers that version: the agent prepares the patch in scratch and asks, never a git or file dependency

S-0034 needed node-flakes 2.1.1 for I-0033, but npm served only 2.1.0. Its narrative's Decisions: "Publishing to the operator's npm account is outside this repository and the operator's to do, so I prepared the patch in bin/S-0034 and asked on TH-0122 instead of using a git or file dependency."

On TH-0122 the agent recommended that the operator apply the patch in `arobson/node-flakes` and release it to npm. It advised against an in-repo shim in place of the release. The managing session applied the patch and tagged `v2.1.1` at the operator's instruction, and said: "The operator publishes it to npm. Do not start T-0209 to T-0214 until `npm view node-flakes version` answers 2.1.1." A tag alone was not enough: the agent started its tasks only once npm served 2.1.1.

So a story blocked on an upstream npm release writes the patch and its tests in its worktree's scratch, asks on a thread with that release as its recommended answer, and waits. It does not depend on a git URL or a local path in the meantime.

Source: S-0034 (`wip/archive/agents/S-0034.md` § Decisions), TH-0122.
