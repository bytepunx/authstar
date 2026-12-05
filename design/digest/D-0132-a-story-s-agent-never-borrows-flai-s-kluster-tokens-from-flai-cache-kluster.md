---
id: D-0132
title: "A story's agent never borrows flai's kluster tokens from .flai-cache/kluster/state to run a documented command: a step that needs signet's admin token or the operator token is marked not run, citing the golden-path step that ran it"
kind: decision
sources: [S-0073]
topics: [kluster, documentation, signet, all]
paths: [docs/operators/install.md, ".flai-cache/kluster/state"]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0132 A story's agent never borrows flai's kluster tokens from .flai-cache/kluster/state to run a documented command: a step that needs signet's admin token or the operator token is marked not run, citing the golden-path step that ran it

S-0073 wrote `docs/operators/install.md`, an operator guide whose every command is marked as run, with what it answered, or not run, with the reason (§ How to read the commands). Several steps need signet's admin token or the operator token the chart's hook reads. The kluster deploy keeps a namespace's operator tokens in `.flai-cache/kluster/state/<namespace>/tokens.env` (`integration/README.md`), where the agent could have read them.

It did not. S-0073's narrative records under Decisions: "Commands needing signet's admin token or the operator token are marked not run and cited to the golden path's steps 1, 2, 3, 4c, which passed on s-0073; the agent did not borrow flai's tokens from .flai-cache/kluster/state." The golden path, which flai serve's `golden-path` check runs with those tokens, is the evidence that the same calls work. The operator accepted S-0073 at 2026-12-03T23:27:37Z.

This holds alongside the namespace-scoped kluster account: steps a cluster administrator runs in another namespace are marked not run for that reason too (D-0131).

Source: S-0073 (`wip/archive/agents/S-0073.md` § Decisions).
