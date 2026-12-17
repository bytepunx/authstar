---
id: D-0191
title: Tasks that each add a package to the clients/typescript npm workspace run one after another, since each edits its package.json workspaces and rewrites package-lock.json
kind: decision
sources: [S-0130]
topics: [planning, clients, typescript]
paths: [clients/typescript/package.json, clients/typescript/package-lock.json]
date: 2026-12-17
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0191 Tasks that each add a package to the clients/typescript npm workspace run one after another, since each edits its package.json workspaces and rewrites package-lock.json

S-0130's planner put its four framework packages in four layers, T-0521 → T-0522 → T-0523 → T-0524, and the story's agent kept that plan. Its narrative records under Decisions: "The four package tasks run one after another because each adds itself to clients/typescript/package.json's workspaces and rewrites package-lock.json; T-0525 and T-0526 wait on T-0524 because they name all four packages, and share no path, so they run together."

So when a story adds more than one package to the `clients/typescript` workspace, its tasks for them share `clients/typescript/package.json` and `clients/typescript/package-lock.json` and cannot run in parallel. The tasks that name every new package, such as release configuration and documentation, follow the last of them.

Source: S-0130 (`wip/archive/agents/S-0130.md` § Decisions and § Notes, Planning).
