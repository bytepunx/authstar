---
id: I-0113
title: Acceptance's rebase job does not settle two stories' sibling entries added at the end of a JSON object or a markdown section, so a story is sent back for an additive conflict
class: efficiency
status: closed
count: 1
cost: 15m
first_reported: 2026-12-18T00:29:44Z
last_reported: 2026-12-18T00:29:44Z
updated: 2026-12-18T19:47:29Z
---

# I-0113 Acceptance's rebase job does not settle two stories' sibling entries added at the end of a JSON object or a markdown section, so a story is sent back for an additive conflict

## Description
Acceptance's rebase job does not settle two stories' sibling entries added at the end of a JSON object or a markdown section, so a story is sent back for an additive conflict

## Instances

### 2026-12-18T00:29:44Z
Story: S-0132.
S-0132 was sent back on TH-0275. S-0131 had added a `rust` package to clients/release-please-config.json and .release-please-manifest.json, and a crates.io section to docs/operators/index.md. S-0132 added a `go` package and a Go-module section at the same places. Every conflict was two additions side by side: keeping both sides, plus a comma in the JSON, settled each one. clients/README.md's layout line conflicted the same way once the sync continued. The two stories had agreed on MS-0200 that S-0132 would resolve these at its rebase, but acceptance has no way to hand that resolution to the story's agent before it sends the story back.

## Remediation

Story S-0141 remediates this issue, created from it at 2026-12-18T17:23:28Z.
Closed 2026-12-18T19:47:29Z: S-0141 fixed it with two git merge drivers. `.gitattributes` gives the release-please files (`clients/release-please-config.json`, `clients/.release-please-manifest.json`) the `authstar-json` driver, `scripts/merge-json.mjs`, a three-way JSON merge. It gives the documents client stories add to (`docs/operators/index.md`, `docs/developers/index.md`, `docs/contributors/index.md`, `clients/README.md`, `design/tech/tech-stack.md`, `design/system/overview.md`, `scripts/README.md`) the `authstar-sibling` driver, `scripts/merge-sibling-additions.sh`, which keeps both sides of a conflict where each only added lines at one place. Any other conflict still gets git's markers. `make install` runs `scripts/install-merge-drivers.sh`, which sets both drivers in the repository's git config, shared by every worktree and by flai's rebase jobs and trial merges on the host. `scripts/merge-drivers.test.sh` replays S-0131's and S-0132's additions through a rebase and `git merge-tree --write-tree`: both end clean with the drivers set and conflict without them. For acceptance to use the drivers, the operator runs `make install`, or `scripts/install-merge-drivers.sh` alone, once in the main checkout after S-0141 is accepted.
