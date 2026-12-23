---
id: S-0148
type: story
nature: remediation
title: Listings of clients and sub-projects are one entry per line and the merge drivers settle two stories that each add one
status: backlog
owner: alex
created: 2026-12-23T03:28:53Z
updated: 2026-12-23T03:29:51Z
transitions: []
tags: []
after: [S-0147]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
---
# S-0148 Listings of clients and sub-projects are one entry per line and the merge drivers settle two stories that each add one

## Goal

Where a document or a manifest lists every client or sub-project, it lists one per line, and the merge drivers settle two stories that each add one, so neither is sent back for adding its own entry beside another's.

The `authstar-sibling` driver keeps both sides' lines added at one place, but only in the seven files `.gitattributes` names, and only when the additions are whole lines. S-0134 and S-0136 still stopped on `docs/contributors/index.md` and `scripts/README.md`, which the driver covers, because both stories extended the same sentence ("…in Go, Python and Java…") or table row. `system-flow.yaml`, where every client story adds a sub-project and a tier, has no driver at all ([I-0125](../../../design/issues/I-0125-client-stories-that-each-add-a-language-to-ci-yml-scripts-test-sh-system-flow.md), TH-0293, TH-0294). `scripts/README.md` stopped 7 of the 36 rebase send-backs since 2026-11-15, and `system-flow.yaml` 4.

## Acceptance criteria
- [ ] Every sentence or table cell in `docs/`, `scripts/README.md`, `clients/README.md`, and `design/system/overview.md` that names each client or language in turn becomes a list or table with one entry per line, so a new client adds a line and edits none.
- [ ] Two stories that each add a sub-project, and its tier, to `system-flow.yaml` rebase onto each other with no conflict, through `authstar-sibling` or a driver made for that file, and `flai check --strict` passes on the result. If that cannot be done safely in a file flai owns, the Notes say why and the story raises it with flai instead.
- [ ] `scripts/merge-drivers.test.sh` replays two branches that each add a client the way the E-0008 stories did: one entry in each listing and one sub-project in `system-flow.yaml`. They merge clean, and every entry from both is kept.
- [ ] `scripts/README.md` says which files the drivers cover and how to keep a new listing mergeable.

## Tasks

## Notes

Found in the rebase analysis of 2026-12-22. Waits for S-0147 (after): S-0146 and S-0147 rewrite `docs/contributors/index.md` and `scripts/README.md`, whose listings this story then makes one entry per line.
