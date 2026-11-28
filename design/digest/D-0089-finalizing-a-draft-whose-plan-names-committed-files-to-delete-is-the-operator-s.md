---
id: D-0089
title: "Finalizing a draft whose plan names committed files to delete is the operator's confirmation of that deletion, as safety.md needs; rotating what deleted secret files encrypted stays the operator's"
kind: decision
sources: [S-0048, TH-0098]
topics: [planning, workflow, all]
paths: [design/conventions/safety.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0089 Finalizing a draft whose plan names committed files to delete is the operator's confirmation of that deletion, as safety.md needs; rotating what deleted secret files encrypted stays the operator's

`safety.md` needs a confirmation before deleting files the agent did not create. S-0031 had left 22 committed SOPS files under `integration/` for that reason. S-0048's planner wrote the deletion into its plan on TH-0098, with the assumption: "finalizing this draft is the operator's confirmation to delete these 22 committed files."

The orchestrator recommended on TH-0098: "approve the plan as written (T-0216 to T-0219), and treat finalizing the draft as your confirmation of the deletion." It added, for the operator alone, that the files stay in git history, and that deleting them does not retire what they encrypt: any real credential among them is to be rotated, which the story does not do.

The operator finalized the draft and moved S-0048 to ready at 2026-11-28T04:10:02Z. S-0048's narrative records: "Took the operator's finalizing of the draft and move to ready (2026-11-28T04:10:02Z) as the confirmation safety.md needs for deleting the 22 committed SOPS files, as TH-0098's plan stated; resolved TH-0098 so." The operator accepted S-0048 on 2026-11-28.

So a planner whose story deletes committed files names them, and the confirmation assumption, in its plan thread. The story's agent then takes the operator's finalizing as that confirmation and needs to ask nothing more. The deletion covers only the files the plan names.

Source: S-0048, TH-0098.
