---
id: I-0113
title: Acceptance's rebase job does not settle two stories' sibling entries added at the end of a JSON object or a markdown section, so a story is sent back for an additive conflict
class: efficiency
status: open
count: 1
cost: 15m
first_reported: 2026-12-18T00:29:44Z
last_reported: 2026-12-18T00:29:44Z
updated: 2026-12-18T17:23:28Z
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
