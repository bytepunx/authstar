---
id: D-0114
title: "No test tier runs scripts/lint-md.sh, and main carries markdownlint findings: a story lints the markdown it changed and leaves the findings on lines it did not touch"
kind: decision
sources: [S-0064, S-0025, S-0098, S-0117, TH-0222]
topics: [testing, tooling, docs]
paths: [scripts/lint-md.sh, Makefile, system-flow.yaml, scripts/README.md, herald/TESTING.md, design/tech/markdownlint-cli2.md]
date: 2026-12-02
status: absorbed
absorbed_by: "design/tech/markdownlint-cli2.md#versions"
asked_again: []
cited: [S-0102, S-0117, T-0481, TH-0222]
---

# D-0114 No test tier runs scripts/lint-md.sh, and main carries markdownlint findings: a story lints the markdown it changed and leaves the findings on lines it did not touch

No longer true since S-0117, accepted 2026-12-16. `system-flow.yaml` now declares a `markdown` tier that runs `scripts/lint-md.sh` over `**/*.md`, with markdownlint-cli2 pinned to 0.18.1, the version the CI action bundles, and `design/tech/markdownlint-cli2.md` § Versions records it. S-0117 fixed the findings on main: its T-0482 run of the workflow's lint step on main with its branch merged gave "1037 files, 0 errors". Its planner said on TH-0222: "Once T-0481's tier exists, any story that changes markdown lints the whole repository. That ends the practice D-0114 records, of leaving findings on lines a story did not touch."

So `flai test` and the close-out now lint markdown, and a finding anywhere stops a story's markdown tier. D-0182 says how to fix one in an accepted ADR, and D-0183 one in an issue flai wrote.

What this entry recorded before: no tier ran `scripts/lint-md.sh`, and `main` carried findings no story made (S-0025; S-0064, accepted 2026-12-02; S-0098, accepted 2026-12-09), so a story linted the markdown it changed and left findings on lines it did not touch.

Source: S-0117 (`wip/archive/agents/S-0117.md` § Decisions), TH-0222; before it S-0025, S-0064 (`wip/archive/agents/S-0064.md` § Decisions), S-0098 (`wip/archive/agents/S-0098.md` § Decisions).
