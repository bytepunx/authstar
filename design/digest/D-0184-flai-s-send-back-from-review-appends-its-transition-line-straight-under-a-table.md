---
id: D-0184
title: "flai's send-back from review appends its transition line straight under a table that ends a story's Notes, so MD058 fails every story's markdown tier once it reaches main: add the blank line with flai edit <story> --body-stdin --autocommit (I-0107)"
kind: cause
sources: [I-0107, S-0102, TH-0246, S-0126]
topics: [tooling, workflow, review, docs, all]
paths: [scripts/lint-md.sh, design/issues/I-0107-flai-s-send-back-from-review-appends-its-transition-line-straight-after-a-table.md]
date: 2026-12-16
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0184 flai's send-back from review appends its transition line straight under a table that ends a story's Notes, so MD058 fails every story's markdown tier once it reaches main: add the blank line with flai edit <story> --body-stdin --autocommit (I-0107)

On 2026-12-16 flai serve sent S-0102 back from review on TH-0246. It appended the line `- 2026-12-16T03:20:09Z: moved to in-progress: ...` to the story's Notes directly under the Figures table, with no blank line between them. S-0117's acceptance committed the story file on main (`cfd0a123`). S-0117's new `markdown` tier lints every markdown file (D-0114), so it then stopped S-0102's close-out at `72e3a5e` with MD058 (blanks-around-tables) on the story file.

S-0102's agent fixed it on main, not on its branch, because main carried the finding. Its narrative's Decisions: "Fixed the MD058 finding on main through flai edit S-0102 --body-stdin --autocommit, since main carried it (S-0117's accept commit) and the markdown tier lints every file; recorded the flai defect as I-0107." The fix commit is `accea9d6`. It adds the blank line and nothing else.

I-0107 says: "Any story whose Notes end in a table and that is sent back from review gets the same finding, and it fails every story's close-out while it stays on main." So when a close-out stops at the markdown tier with MD058 on a story file you did not change, look for a transition line directly under a table. Fix it through `flai edit` with `--autocommit`, never by hand, since the file is a work item. D-0183 is the same kind of fault for issue files that flai writes. S-0126 remediates I-0107.

Source: I-0107, TH-0246, S-0102 (`wip/archive/agents/S-0102.md` § Decisions), S-0126.
