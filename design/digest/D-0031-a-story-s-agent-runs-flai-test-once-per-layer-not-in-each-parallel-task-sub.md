---
id: D-0031
title: "A story's agent runs flai test once per layer, not in each parallel task sub-agent: the one tier runs every suite for about 8 minutes and steward's e2e binds fixed ports"
kind: decision
sources: [S-0011, I-0010, S-0020, S-0019, S-0015, S-0018, S-0022, S-0007, S-0054, S-0096, S-0143]
topics: [testing, tooling, delegation, steward, node, rust, web]
paths: [scripts/test.sh, steward/tests/e2e, steward/playwright.config.ts, system-flow.yaml, design/issues/I-0010-the-test-tier-runs-every-project-s-suite-whatever-the-paths-and-steward-s-e2e.md]
date: 2026-11-09
status: active
absorbed_by: ""
asked_again: []
cited: [S-0013, S-0018, S-0019, S-0022, S-0054, S-0096, S-0143, TH-0038]
---

# D-0031 A story's agent runs flai test once per layer, not in each parallel task sub-agent: the one tier runs every suite for about 8 minutes and steward's e2e binds fixed ports

S-0011 recorded this in its narrative's Decisions: "Task sub-agents do not run `flai test`; I run it once per layer." The one test tier runs every project's suite whatever the paths, which takes about 8 minutes. Steward's e2e binds fixed ports and reuses a running server (I-0010). Parallel sub-agents that run the tier at the same time would collide.

S-0020 did the same, and recorded in its narrative's Decisions: "Task sub-agents ran each project's own npm scripts rather than `flai test`, because the test tier runs every project's suite whatever the paths (I-0010) while sibling tasks were mid-edit." S-0019's task sub-agents checked their shell scripts with `shellcheck` and dry runs, and its agent ran `flai test` once per layer. S-0015, with five service tasks in one layer, did the same: "Task sub-agents do not run `flai test`: the tier runs every project's suite (I-0010, 8m a run here) and steward's e2e uses fixed ports, so five parallel runs would collide. I run it once per layer on the layer's paths." So a task sub-agent checks its own work with that project's own tools, and the story's agent runs `flai test` once the layer's tasks are done.

The narrative notes that this departs from `delegation.md`, which has each task sub-agent run its own tests. The departure holds until I-0010 is fixed, meaning until the tier selects suites by path and steward's e2e stops binding fixed ports (S-0018). D-0011 and D-0017 say what the tier runs.

That condition is met. S-0018 was accepted on 2026-11-15 and I-0010 closed: `system-flow.yaml` declares one tier per project, selected by its folder (D-0051), and steward's e2e picks free ports per run (D-0053). S-0018 itself still ran the rule while I-0010 stood: "Per D-0031, the sub-agent checks steward's e2e with steward's own npm scripts while I-0010 stands; I run flai test once the layer is done."

S-0022 ran it too, for a reason of its own: one layer-1 task made the tier fail on web until a layer-2 task put `test:e2e` in web's `npm test`. Its narrative's Decisions: "Layer 1's task sub-agents check their work with the project's own tools (shellcheck, node, a YAML parse), not flai test ... I run flai test once after layer 2." So a layer whose tasks leave the tier failing until a later layer lands keeps this rule even with I-0010 closed. Web's e2e has run in the tier since S-0022 (D-0065), and picks free ports as steward's does (D-0066).

S-0007 ran it before I-0010 closed, for the fixed ports. Its narrative's Decisions: "`flai test` ran the whole suite and failed in steward's e2e, because S-0013 ran steward's Playwright at the same time on the same fixed ports (I-0010, bumped). So the task sub-agents ran cargo, vitest, `npm run check`, and Playwright by hand in their own projects." A later `flai test` at its last task passed the whole tier.

S-0054 ran it for a third reason: the crate's test tier did not exist yet. `clients/rust` had no tier until the story's own T-0256 added one, and layer 2's two sub-agents ran side by side. Its narrative's Decisions: "Task sub-agents ran cargo by hand in `clients/rust` and I ran `flai test` once per task: the tier did not exist until T-0256, and layer 2's sub-agents ran beside each other (D-0031)." So a story that adds a project's tier checks that project with its own tools until the tier lands.

S-0096 (accepted 2026-12-08) ran it for S-0022's reason: its layer-2 guard, `scripts/check-type-tiers.sh`, would fail every tier until layer 1 gave web and steward their `pretest` (D-0166). Its narrative's Decisions: "Layer 1's sub-agents check their work with their own project's tools (svelte-check, shellcheck, sh), not flai test, and I run flai test once the layer is back (D-0031): they run side by side, and the guard is not wired until layer 2."

S-0143 (accepted 2026-12-18) kept the rule for a reason of its own, with I-0010 long closed: two layer-2 tasks with no path in common both ran the steward tier. Its narrative's Decisions: "Ran layer 2's tasks one after another rather than side by side: both run the steward tier, which builds into one build/ folder in the shared worktree (D-0031)." So two tasks that run one project's tier in one worktree do not run side by side, even when their paths do not overlap, since the tier's build output is shared.

Source: S-0011, I-0010, S-0020, S-0019, S-0015, S-0018, S-0022, S-0007, S-0054, S-0096 (`wip/archive/agents/S-0096.md` § Decisions), S-0143 (`wip/archive/agents/S-0143.md` § Decisions).
