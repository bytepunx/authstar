---
id: S-0146
type: story
nature: remediation
title: Each project's test tier is a script of its own, so adding or changing one tier changes no line of scripts/test.sh
status: backlog
owner: alex
created: 2026-12-23T03:28:36Z
updated: 2026-12-23T03:29:51Z
transitions: []
tags: []
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
---
# S-0146 Each project's test tier is a script of its own, so adding or changing one tier changes no line of scripts/test.sh

## Goal

Each project's test tier lives in a file of its own, so a story that adds a project or changes one project's tier changes no line that another project's story changes.

Today `scripts/test.sh` is one hand-edited list. Every new project or tier edits the same three places: the header comment that lists each language's toolchain, the `known=` line, and the `elif` chain. That makes `scripts/test.sh` the file most often behind a failed rebase here: 8 of the 36 rebase send-back threads since 2026-11-15 stopped on it (TH-0085, TH-0087, TH-0088, TH-0093, TH-0283, TH-0293, TH-0294, TH-0298). The Rust format fix S-0145 conflicted with S-0114 only on the header comment. Each conflict costs a send-back, a second close-out, and in the validate lane a second kluster deploy ([I-0125](../../../design/issues/I-0125-client-stories-that-each-add-a-language-to-ci-yml-scripts-test-sh-system-flow.md)).

## Acceptance criteria
- [ ] Each project's tier, what it runs and the comment that explains it, is a script of its own, one per project, and `scripts/test.sh` runs the one each argument names, finding them without listing them. With no argument it runs every project, `scripts` and `harness` first as today.
- [ ] `scripts/test.sh` refuses an unknown project as today, naming the known projects, which it gathers from the tier scripts that exist and `NODE_PROJECTS`.
- [ ] Adding a project's tier, as a test shows, adds one new file and changes no line of `scripts/test.sh`; two branches that each add a tier rebase onto each other with no conflict.
- [ ] Each tier in `system-flow.yaml` names its own tier script in `paths`, not `scripts/test.sh`, so a change to one project's tier runs only that tier, plus the shared helpers it uses (`scripts/lib-projects.sh`, `scripts/run-in-image.sh`).
- [ ] `scripts/integration.sh` gets the same shape if a per-project branch there is edited by more than one project's story; otherwise the Notes say why it stays.
- [ ] `make test`, every per-project tier, and CI run what they run today: no tier gains or loses a step.
- [ ] `scripts/README.md` and `docs/contributors/index.md` describe how to add a tier, and each describes the tiers in a way that a new tier adds a line or a file rather than editing a sentence that lists every language.

## Tasks

## Notes

Found in the rebase analysis of 2026-12-22. Also look at the checks `scripts/test.sh` runs before any tier (`check-e2e-tiers.sh` and the others) and the `scripts` tier's list of shell tests, which every story that adds a script test edits too: give them the same shape if it costs little.

The CI split and the listings-and-merge-drivers stories change some of the same files, so S-0147 and S-0148 wait for this one (`after`) rather than running beside it.
