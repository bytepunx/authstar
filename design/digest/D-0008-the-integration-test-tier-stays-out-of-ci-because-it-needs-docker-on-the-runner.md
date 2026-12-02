---
id: D-0008
title: "The integration test tier stays out of CI because it needs Docker on the runner; make integration runs it locally"
kind: decision
sources: [S-0002, S-0061, S-0064, S-0049]
topics: [ci, testing, integration]
paths: [".github/workflows", scripts/integration.sh, Makefile, system-flow.yaml]
date: 2026-11-06
status: active
absorbed_by: ""
asked_again: []
cited: [S-0064, T-0052, T-0271, T-0273, TH-0118]
---

# D-0008 The integration test tier stays out of CI because it needs Docker on the runner; make integration runs it locally

S-0002 recorded in its narrative's Decisions: "The integration test tier stays out of CI for now, as the old workflows chose, because it needs Docker on the runner; `make integration` runs it locally."

A story that wants integration tests in CI must first give the runner Docker; until then CI runs the behaviour and end-to-end tiers only. S-0002's CI has been on `main` since the operator merged its branch on 2026-11-06 (5263a88, D-0017).

Nor do `flai test` and the close-out run any project's `spec/integration` yet: no tier the manifest declares selects them, the gap S-0064 remediates. S-0061 (accepted 2026-11-29) recorded under Decisions: "The T-0263 sub-agent ran the spec with npx vitest directly, because no test tier runs keep's integration specs yet (the gap S-0064 remediates); flai test on the paths ran only keep's behaviour and e2e tier." S-0049 (accepted 2026-12-02) did the same for tower: "Integration spec run with npx vitest in tower/, since no flai tier runs integration specs yet (S-0064)." Until S-0064 lands, a story whose evidence is an integration spec runs it by hand and says so in its narrative.

Source: S-0002, S-0061, S-0064, S-0049 (`wip/archive/agents/S-0049.md` § Decisions).
