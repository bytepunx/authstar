---
id: D-0068
title: "When flai serve's own restart cancels a story's kluster checks, the cause is outside the story: record an instance of I-0047 and ask for the deploy and checks again at the same head, without changing the branch"
kind: cause
sources: [TH-0083, S-0027, I-0047, I-0045, S-0045, S-0047]
topics: [kluster, testing, workflow, review, all]
paths: []
date: 2026-11-21
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0068 When flai serve's own restart cancels a story's kluster checks, the cause is outside the story: record an instance of I-0047 and ask for the deploy and checks again at the same head, without changing the branch

On TH-0083, flai serve reported S-0027's checks against its namespace as failed and sent the story back from review. The run had ended "cancelled": flai serve restarted itself at 17:36:41Z to auto-upgrade flai from 1.108.0 to 1.109.0, and the restart stopped the golden path after its step 1 had passed. `serve.log` shows "auto-upgrade … done" and "kluster checks failed … outcome cancelled" in the same second.

S-0027's agent said on the thread that the cause was outside the story, recorded it as I-0047, and asked for the deploy and checks again with the MCP tool `kluster_deploy` at the head. The branch changed only by the issue's record. The rerun passed at deff7eb and flai serve resolved TH-0083.

So a checks run that ended cancelled, at the moment `serve.log` shows a flai serve restart, is not the story's failure: ask for the deploy and checks again at the same head, without changing the branch.

The defect is in flai serve. On 2026-11-29 the operator closed I-0047 and I-0045, the same defect, and cancelled S-0045 and S-0047, their remediation stories here: "Transferred to the system-flow project on 2026-11-29 as its I-0431, with draft story S-0862 ... The defect is in flai, so it is fixed there, not here" (D-0107).

Source: TH-0083, S-0027, I-0047 and I-0045 (their closing reasons), S-0045, S-0047.
