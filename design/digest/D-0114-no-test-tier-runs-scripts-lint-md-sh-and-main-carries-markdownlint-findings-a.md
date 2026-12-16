---
id: D-0114
title: "No test tier runs scripts/lint-md.sh, and main carries markdownlint findings: a story lints the markdown it changed and leaves the findings on lines it did not touch"
kind: decision
sources: [S-0064, S-0025, S-0098]
topics: [testing, tooling, docs]
paths: [scripts/lint-md.sh, Makefile, system-flow.yaml, scripts/README.md, herald/TESTING.md]
date: 2026-12-02
status: active
absorbed_by: ""
asked_again: []
cited: [S-0102, S-0117, T-0481, TH-0222]
---

# D-0114 No test tier runs scripts/lint-md.sh, and main carries markdownlint findings: a story lints the markdown it changed and leaves the findings on lines it did not touch

`system-flow.yaml` declares no tier that runs `scripts/lint-md.sh` (`make lint-md`), so `flai test` and the close-out never lint markdown, although `scripts/README.md`'s row for `lint-md.sh` calls it "the `markdown` tier" (as of 2026-12-02). flai lints only what it writes in `wip/` (`tooling.md`).

`main` carries markdownlint findings that no story made. S-0025 recorded: "The changed files pass make lint-md. Its other findings (portcullis/TESTING.md, web/TESTING.md, S-0006.md) … are outside this work." S-0064 (accepted 2026-12-02) recorded under Decisions: "markdownlint finds 7 errors in herald/TESTING.md and keep/TESTING.md on lines this story did not touch; they are on main too, as are others across the repo (portcullis, wip/archive), and no tier runs scripts/lint-md.sh. Left as they are: outside the story's scope." S-0098 (accepted 2026-12-09) met them again, for T-0425: "herald/TESTING.md's three markdownlint findings (lines 474, 663) are on main too, and no tier lints markdown; left alone."

So a story runs `make lint-md` on its own, checks that the markdown it changed passes, and leaves the findings on lines it did not touch rather than widen its scope.

Source: S-0025, S-0064 (`wip/archive/agents/S-0064.md` § Decisions), S-0098 (`wip/archive/agents/S-0098.md` § Decisions).
