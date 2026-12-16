---
id: D-0182
title: An accepted ADR's markdownlint findings may be fixed by markup alone (a fence's language, a heading or list marker, spacing), provided git diff --word-diff shows no word of any ADR changed
kind: answer
sources: [TH-0222, S-0117, T-0476]
topics: [documentation, testing, ci, all]
paths: [design/adrs, scripts/lint-md.sh, ".markdownlint.yaml"]
date: 2026-12-16
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0182 An accepted ADR's markdownlint findings may be fixed by markup alone (a fence's language, a heading or list marker, spacing), provided git diff --word-diff shows no word of any ADR changed

ADRs are immutable once accepted (`CLAUDE.md`'s layout table), yet S-0117's criterion 2 asked for the markdownlint findings in them to be fixed in the document. S-0117's planner asked on TH-0222 (2026-12-10):

```text
Formatting-only fixes to accepted ADRs. ADRs are immutable once accepted. Criterion 2 asks for fixes in the document. I recommend yes, under one condition: T-0476 changes markup only, such as a fence's language, a heading marker, a list marker, or a space, and git diff --word-diff shows no word changed. The alternative is to leave design/adrs/** out of the lint, with that reason, and cancel T-0476. Then new ADRs go unlinted too.
```

The operator, alex, answered on 2026-12-11T00:49:45Z:

```text
Yes: T-0476 may fix the accepted ADRs' markdownlint findings by markup alone, such as a fence's language, a heading or list marker, or spacing, provided git diff --word-diff shows no word of any ADR changed.
```

T-0476 fixed 23 findings in 20 ADRs that way, and S-0117's agent confirmed "word-diff showed no word changed" when it resolved the thread. So `design/adrs/**` stays in the lint, and a story the `markdown` tier stops on an accepted ADR fixes its markup only, checks `git diff --word-diff` on it, and changes no word.

Source: TH-0222, S-0117 (`wip/archive/agents/S-0117.md` § Decisions), T-0476.
