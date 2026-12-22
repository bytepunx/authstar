---
id: D-0012
title: System-flow template upgrades run with --keep-all, which never overwrites the project's edits and needs no terminal
kind: decision
sources: [S-0003, S-0024, S-0121]
topics: [tooling, documentation]
paths: [system-flow.lock.yaml, system-flow.yaml, design/system/README.md, wip/README.md, design/workflows/roles/assistant.md, design/workflows/formulas/publish.md]
date: 2026-11-06
status: compacted
absorbed_by: ""
asked_again: []
cited: [S-0024, S-0114, S-0121, S-0137, T-0121, T-0501, TH-0037, TH-0241, TH-0284, TH-0287]
---

# D-0012 System-flow template upgrades run with --keep-all, which never overwrites the project's edits and needs no terminal

S-0003 upgraded the system-flow template from 1.0.16 to 1.1.22 and recorded in its narrative's Decisions: "`--keep-all`: there is no terminal, and it never overwrites the project's edits."

An agent runs without an interactive terminal, so it cannot answer the upgrade's per-file prompts; `--keep-all` keeps every file the project edited, and the agent then merges the template's text into the conflicted files by hand, as S-0003 did for `design/README.md` and `design/adrs/README.md`.

S-0024 upgraded from 1.1.22 to 1.1.24 the same way, keeping its 15 conflicts with `--keep-all`. The upgrade also rewrote template files the project never changed, such as `design/system/README.md` and `wip/README.md`, and merged the conventions' baselines. Its narrative's Decisions keep those rewrites: "reverting would make their hashes differ from the lock and turn them into conflicts at the next upgrade." So an upgrade's own rewrites of untouched template files stay in the commit, even when only their `updated` date moves.

S-0121 (accepted 2026-12-17) upgraded from 1.1.24 to 1.1.86 with `flai upgrade --keep-all`, which added `design/workflows/roles/assistant.md` and so cleared `roles.baseline` (I-0102) and, on its branch, `manifest.roles` (I-0112, S-0140). The upgrade deleted `design/workflows/formulas/publish.md`, which the template no longer ships and the project had not changed. It kept 20 project files that conflict with the template as they are, and `flai upgrade` says they will conflict again at the next upgrade. Its narrative's Decisions list them: "`.github/workflows/system-flow-check.yml`, `Makefile`, `README.md`, `design/README.md`, `design/adrs/README.md`, `design/issues/summary.md`, `design/system/README.md`, `design/system/overview.md`, `design/tech/README.md`, `docs/README.md`, `docs/contributors/index.md`, `docs/operators/index.md`, `docs/users/index.md`, `scripts/README.md`, `scripts/integration.sh`, `scripts/lint-md.sh`, `scripts/smoke.sh`, `scripts/test.sh`, `wip/agents/index.md`, and `wip/kanban/board.md`." So the next upgrade should expect those conflicts, not take them for new ones.

Source: S-0003, S-0024, S-0121 (`wip/archive/agents/S-0121.md` § Decisions).
