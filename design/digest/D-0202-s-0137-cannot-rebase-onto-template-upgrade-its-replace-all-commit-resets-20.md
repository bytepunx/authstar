---
id: D-0202
title: "S-0137 cannot rebase onto template-upgrade: its replace-all commit resets 20 project files to the template's stubs, scripts/test.sh among them: template upgrade complete, attempt to resolve issues…"
kind: answer
sources: [TH-0287, S-0137, TH-0284, S-0114]
topics: [tooling, documentation, git]
paths: [system-flow.lock.yaml, system-flow.yaml, scripts/test.sh, scripts/README.md, docs/contributors/index.md, docs/operators/index.md, design/system/overview.md, scripts/integration.sh]
date: 2026-12-22
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0202 S-0137 cannot rebase onto template-upgrade: its replace-all commit resets 20 project files to the template's stubs, scripts/test.sh among them: template upgrade complete, attempt to resolve issues…

When a story's rebase conflicts with a template upgrade the operator has completed, the story's agent rebases and resolves the conflicts itself. It does not ask the operator to undo the upgrade or to redo it with `--keep-all`.

S-0137's agent asked on TH-0287, on 2026-12-19, while the main checkout had the `template-upgrade` branch checked out. That branch's commit 46dade80, "chore: upgrade template (replace-all, to be reviewed)", had reset 20 project files to the template's stubs, among them `scripts/test.sh`, `scripts/README.md`, and `docs/contributors/index.md`. S-0137's rebase stopped on those files. The agent recommended putting the main checkout back on `main`, or redoing the upgrade with `--keep-all` as D-0012 records. Its narrative records why it aborted the rebase rather than resolve it while the upgrade was unfinished: "either side of each conflict is wrong inside an Elixir story (S-0137's side undoes part of the operator's upgrade; the template's side drops every tier's commands from scripts/test.sh)".

The operator, bytepunx, answered at 2026-12-22T08:23:12Z:

```text
template upgrade complete, attempt to resolve issues with rebase and resolution of conflicts
```

How the upgrade landed: the upgrade from v1.1.86 to v1.1.90 is on main as merge commit 2f806d24. It was not the `--keep-all` run D-0012 records. Commit e53bc1a6 applied the template "as flai upgrade --replace-all applies it". Commit 170a75a7 then put the project's changes back over 19 of the 23 replaced files, `scripts/test.sh`, `scripts/README.md`, `docs/contributors/index.md`, `docs/operators/index.md`, and `design/system/overview.md` among them. The merge commit lists those 19 as "Settled by hand". The upgrade also added `design/workflows/roles/merger.md` and merged `design/conventions/work-management.md`. So a story branch rebased onto main meets the project's text in those files again, not the template's stubs. S-0137's narrative confirms it: after the answer, the story rebased onto main cleanly and its close-out passed at 1cb1d17.

S-0114 met the same branch first. Its agent asked on TH-0284, on 2026-12-19, after flai sent it back (TH-0283) because its rebase onto `template-upgrade` stopped on `scripts/test.sh` and `scripts/integration.sh`. It recommended the same: put the main checkout back on `main` and redo the upgrade with `--keep-all` (D-0012). The operator did not write on TH-0284; the upgrade's landing on main settled it. S-0114's narrative records under Decisions: "TH-0284 is taken as settled by the operator's own act: the main checkout is back on main at template 1.1.90, with the project's test.sh and integration.sh intact, and template-upgrade is deleted. S-0114 is rebased onto main unchanged." Its close-out then passed at 5a5353a, and it was accepted on 2026-12-22. So once the operator has landed an upgrade on main, a story sent back on the old upgrade branch syncs onto main and goes on, with no answer needed.

Source: TH-0287; S-0137 (`wip/archive/agents/S-0137.md` § Decisions); main commits e53bc1a6, 170a75a7, 2f806d24; TH-0284, S-0114 (`wip/archive/agents/S-0114.md` § Decisions).
