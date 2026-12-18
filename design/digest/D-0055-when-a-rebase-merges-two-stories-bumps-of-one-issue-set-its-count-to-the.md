---
id: D-0055
title: "When a rebase merges two stories' bumps of one issue, set its count to the instances the file holds; flai stream sync then flags the replaced count line, which acceptance keeps with --keep-removal (I-0037)"
kind: cause
sources: [S-0023, I-0037, I-0010, S-0028, S-0008, S-0030, S-0046, S-0036, S-0093, S-0112]
topics: [workflow, tooling, all]
paths: [design/issues, system-flow.yaml]
date: 2026-11-15
status: active
absorbed_by: ""
asked_again: []
cited: [S-0028, S-0037, S-0046, S-0064, S-0065, S-0088, S-0093, S-0108, S-0112]
---

# D-0055 When a rebase merges two stories' bumps of one issue, set its count to the instances the file holds; flai stream sync then flags the replaced count line, which acceptance keeps with --keep-removal (I-0037)

Several stories in flight bump the same issue, such as I-0010, and flai's issue merge at a rebase keeps both sides' instances but not a true `count`. S-0023 met it twice (I-0037):

- At its first rebase (TH-0069), I-0010 came out with the branch's `count: 9` while main had 8 and the file held ten instances.
- At its second (TH-0072), I-0019 took main's `count: 10` and dropped the branch's bump, though the file held 11.

Each time S-0023 recounted the instances and set `count` by hand. `flai stream sync` then warns that the story "removes 1 line main added" to the issue, because main's count line is replaced. No count avoids that warning, so the acceptance keeps the removal: `flai accept <S-nnnn> --keep-removal <path> --reason "<why>"`, as S-0023's narrative records.

The defect is in flai. On 2026-11-29 the operator closed I-0037 and cancelled its remediation story here, S-0036: "Transferred to the system-flow project on 2026-11-29 as its I-0428, with draft story S-0860 ... until it is, accept a rebased issue bump with flai accept --keep-removal <issue file> --reason" (D-0107). So this holds until system-flow's fix lands in flai.

S-0008 met it again on I-0019, with `first_reported` as well as `count`. Its narrative's Decisions: "The sync flags I-0019 as removing two lines main added. Those are `count: 14` and `first_reported`, replaced by 15 and S-0008's earlier instance, which S-0008 folded in from I-0012. Acceptance should keep the change (--keep-removal). This is the false flag I-0037 describes."

The same warning comes with any one line that a rebase replaces with the union of both sides. S-0028 met it on `system-flow.yaml`, merging its paths with S-0027's into the `scripts` tier's one `paths` line (D-0067). Its narrative's Decisions: "flai stream sync flags the replaced paths line as a removal of main's line, though each of its entries is kept, so acceptance needs --keep-removal system-flow.yaml".

S-0030 (accepted 2026-11-28) met it on the same line (TH-0084): "`flai stream sync` flags that S-0030 removes the line main added to `system-flow.yaml`: that is the `scripts` tier's `paths` line, replaced by one line holding the union of both stories' paths. No edit avoids the warning, since a YAML key cannot appear twice, so acceptance needs `--keep-removal system-flow.yaml`."

S-0046 (accepted 2026-11-28) met it once more, merging its one test path with S-0037's: "The sync flags `system-flow.yaml`'s replaced `paths` line as a removal, so acceptance needs `--keep-removal system-flow.yaml`."

S-0093 (accepted 2026-12-08) met it on the same line at its rebase after S-0088's acceptance, and could not use `flai manifest set` there (D-0139). Its narrative's Decisions: "resolved system-flow.yaml's `scripts` tier paths line by hand as the union of main's (aggregate-manifest test paths) and S-0093's (test-bounded paths), and scripts/test.sh by keeping both added test lines. flai manifest set could not run mid-rebase, so acceptance may need --keep-removal system-flow.yaml". So in the middle of a rebase the union line is written by hand, as an exception to D-0139.

S-0112 (accepted 2026-12-18) met it at its sync after TH-0273. Its narrative's Decisions: "The rebase kept main's count on I-0102 beside S-0112's added instance, so the count was set to its 19 instances (D-0055)."

Source: S-0023, I-0037 (its closing reason), I-0010, S-0028, S-0008 (`wip/archive/agents/S-0008.md` § Decisions), S-0030 (`wip/archive/agents/S-0030.md` § Decisions), S-0046 (`wip/archive/agents/S-0046.md` § Decisions), S-0036, S-0093 (`wip/archive/agents/S-0093.md` § Decisions), S-0112 (`wip/archive/agents/S-0112.md` § Decisions).
