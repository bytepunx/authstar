---
id: I-0125
title: Client stories that each add a language to ci.yml, scripts/test.sh, system-flow.yaml, and the language-listing sentences conflict at the second acceptance's rebase, and validate sends the second back
class: efficiency
status: open
count: 3
cost: 28m
first_reported: 2026-12-22T09:53:02Z
last_reported: 2026-12-23T03:28:02Z
updated: 2026-12-23T03:28:02Z
---

# I-0125 Client stories that each add a language to ci.yml, scripts/test.sh, system-flow.yaml, and the language-listing sentences conflict at the second acceptance's rebase, and validate sends the second back

## Description
Client stories that each add a language to ci.yml, scripts/test.sh, system-flow.yaml, and the language-listing sentences conflict at the second acceptance's rebase, and validate sends the second back

## Instances

### 2026-12-22T09:53:02Z
Story: S-0134.
S-0134 was sent back from validate (TH-0293) after S-0133 was accepted. The rebase stopped on .github/workflows/ci.yml, scripts/test.sh, and system-flow.yaml, which no merge driver covers (I-0113's drivers cover the release-please JSON and seven markdown files), and on docs/contributors/index.md, scripts/README.md, clients/README.md, and design/system/overview.md, where both stories extended the same sentence or table row listing the languages, which authstar-sibling leaves to a person. Resolved by taking main's files and re-adding the Java lines beside Python's. S-0135 and S-0136 will hit the same.

### 2026-12-23T03:28:02Z
Story: S-0136.
S-0136 (Ruby) started after S-0134 (Java) was accepted, and its first sync stopped on system-flow.yaml, scripts/test.sh, scripts/README.md, .github/workflows/ci.yml, and docs/contributors/index.md, where both stories add a language at the same place. Its agent resolved it in progress by keeping Java's lines and adding Ruby's after them (MS-0215's split).

S-0136 entered validate at 11:16, the moment S-0135 (.NET) landed, and the lane's entry rebase stopped on .github/workflows/ci.yml, docs/contributors/index.md, scripts/README.md, scripts/test.sh, and system-flow.yaml (TH-0294). flai aborted and sent it back. flai had already reported the overlap (wip.overlap at S-0135's close-out, and 'S-0135 conflicts with story/S-0136 (in review)', MS-0214), but per ADR-0394 choice 8 it does not rebase a story waiting in review before the lane takes it, and rebase-merge is off for authstar, so the merger did not take the conflicts. The agent resolved it (.NET's lines first, then Ruby's) and the close-out passed again at 20e68b1. A stale 'Failed rebase' send-back at 11:33 was resolved by hand at 12:12. This is the third occurrence across the E-0008 cohort (S-0134, then S-0136 twice), and the cost is a full close-out and a kluster deploy each time.

## Remediation
