---
id: D-0008
title: "The integration test tier stays out of CI because it needs Docker on the runner; make integration runs it locally"
kind: decision
sources: [S-0002, S-0061, S-0064, S-0049]
topics: [ci, testing, integration]
paths: [".github/workflows", scripts/integration.sh, Makefile, system-flow.yaml]
date: 2026-11-06
status: absorbed
absorbed_by: "design/tech/testcontainers.md#testcontainers"
asked_again: []
cited: [S-0064, T-0052, T-0271, T-0273, TH-0118]
---

# D-0008 The integration test tier stays out of CI because it needs Docker on the runner; make integration runs it locally

S-0002 recorded in its narrative's Decisions: "The integration test tier stays out of CI for now, as the old workflows chose, because it needs Docker on the runner; `make integration` runs it locally."

A story that wants integration tests in CI must first give the runner Docker; until then CI runs the behaviour and end-to-end tiers only. S-0002's CI has been on `main` since the operator merged its branch on 2026-11-06 (5263a88, D-0017).

Before S-0064, `flai test` and the close-out ran no project's `spec/integration`, so S-0061 and S-0049 ran their integration specs by hand with `npx vitest` (I-0055). S-0064 (accepted 2026-12-02) closed that gap: `system-flow.yaml` now declares `chronicle-integration`, `herald-integration`, `keep-integration`, `lookout-integration`, and `tower-integration`, each running `scripts/integration.sh <project>` after every cheaper tier, and `scripts/check-integration-tiers.sh` fails the test tier when a project's `test:integration` runs in no tier. Each tier's paths are the project's `src/**`, `spec/integration/**`, `spec/lib/**`, `package.json`, `package-lock.json`, `vitest.config.ts`, and `tsconfig.json`, with `scripts/integration.sh` and `scripts/lib-projects.sh`, so a docs-only change does not start Docker. A story no longer runs an integration spec by hand. CI still does not run them.

Source: S-0002, S-0061, S-0049, S-0064 (`wip/archive/agents/S-0064.md` § Decisions).
