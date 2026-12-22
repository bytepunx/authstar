---
id: D-0198
title: "Story tasks that each change a different clients/typescript package still do not run as parallel sub-agents in one worktree: the one typescript tier builds core's dist and tests every workspace, so their runs race; the story's agent works small ones itself"
kind: decision
sources: [S-0139, S-0134]
topics: [planning, delegation, typescript, java, clients, testing]
paths: [clients/typescript/package.json, clients/java/pom.xml, system-flow.yaml]
date: 2026-12-18
status: active
absorbed_by: ""
asked_again: []
cited: [S-0134]
---

# D-0198 Story tasks that each change a different clients/typescript package still do not run as parallel sub-agents in one worktree: the one typescript tier builds core's dist and tests every workspace, so their runs race; the story's agent works small ones itself

S-0139 had five layer-2 tasks, T-0583 to T-0587, one for each framework package (fastify, express, hono, koa, nestjs). Each touched only its own package's files, so the planner put them in one layer to run together. The story's agent worked all five itself instead of handing each to a task sub-agent. Its narrative records under Decisions: "Worked layer 2 (T-0583..T-0587) myself rather than through five task sub-agents, against the start prompt's hand-each-task-to-a-sub-agent: each is a two-line change and one test, and the typescript tier builds the whole workspace's dist, so parallel sub-agents in one worktree would race on it (delegation.md: do not delegate what is slower)."

`system-flow.yaml` declares one `typescript` tier for all of `clients/typescript/**`. The workspace's `npm test` in `clients/typescript/package.json` runs `npm run build -w core && npm run test --workspaces`. So any package's test rebuilds core's `dist` and tests every package, whichever package changed.

S-0134 (accepted 2026-12-22) met the same limit in the Java build. Its two layer-2 tasks, T-0551 (the JWKS key sources) and T-0553 (the Servlet filter), share no path, but both build on T-0550's core. Its narrative's Decisions: "Layer 2's two tasks run one after the other, not as parallel sub-agents: both build the whole Maven reactor in one worktree, so a half-written core file in one would fail the other's build (as D-0198 found for the TypeScript workspace)." The `java-client` tier runs `mvn verify` over the reactor that `clients/java/pom.xml` lists, so a test of one module compiles every module.

Tasks that touch different packages or modules of one client share no path, but they share its one build. Run them one after another, whether that build is an npm workspace or a Maven reactor. When each task is a few lines, the story's agent works them itself and runs the tier once at the end of the layer, as D-0031 does for the test tier. D-0191 covers the separate case of tasks that each add a package to the workspace.

Source: S-0139 (`wip/archive/agents/S-0139.md` § Decisions); S-0134 (`wip/archive/agents/S-0134.md` § Decisions).
