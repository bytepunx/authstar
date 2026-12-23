---
id: I-0125
title: Client stories that each add a language to ci.yml, scripts/test.sh, system-flow.yaml, and the language-listing sentences conflict at the second acceptance's rebase, and validate sends the second back
class: efficiency
status: open
count: 2
cost: 15m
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

## Remediation
