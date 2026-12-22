---
id: D-0208
title: "A story that adds a sub-project orders its test-tier task first, before the code: the tier needs only the project's skeleton, and every later task's sub-agent can then run its tests with flai test"
kind: decision
sources: [S-0135, T-0559, T-0557]
topics: [planning, clients, testing, dotnet]
paths: [system-flow.yaml, scripts/test.sh]
date: 2026-12-22
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0208 A story that adds a sub-project orders its test-tier task first, before the code: the tier needs only the project's skeleton, and every later task's sub-agent can then run its tests with flai test

S-0135 built the .NET client under `clients/dotnet`. Its plan had the core package's task, T-0557, before the task that declares the test tier, T-0559. The story's agent reversed them when it pulled the story. Its narrative's Decisions: "Plan reordered: T-0559 (the tier) first, T-0557 after it, so every later task's sub-agent can run its tests with flai test; the tier needs only the solution to exist."

The reason: `flai test` runs only the tiers `system-flow.yaml` declares for the paths a change touches. Until the new sub-project's tier exists, a task sub-agent that writes code there has no tier to run its tests through, and the story's agent cannot close its task on a passing `flai test`. The tier needs only the project's skeleton, here the solution file, not the code it will test.

So a planner or story's agent that plans a new sub-project, such as a client in another language, puts the tier's task in the first layer and the code's tasks after it.

Source: S-0135 (`wip/archive/agents/S-0135.md` § Decisions), T-0559, T-0557.
