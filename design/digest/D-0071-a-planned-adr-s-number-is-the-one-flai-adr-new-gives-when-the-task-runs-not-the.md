---
id: D-0071
title: "A planned ADR's number is the one flai adr new gives when the task runs, not the planner's guess: correct the task's and story's touches to the file it writes"
kind: decision
sources: [S-0026, T-0146, S-0008]
topics: [planning, code]
paths: [design/adrs/README.md]
date: 2026-11-27
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0071 A planned ADR's number is the one flai adr new gives when the task runs, not the planner's guess: correct the task's and story's touches to the file it writes

S-0026's planner named T-0146's ADR by a predicted number, and the story's touches claimed that file. By the time the story ran, another story had landed ADR-0113 on main for tower's certificate verification. Its narrative's Decisions: "ADR-0113 is now taken on main (tower certificate verification), so T-0146's ADR takes the number `flai adr new` gives, and its touches are corrected to that file." The ADR became ADR-0114.

S-0008 met the same thing the other way round. `flai adr new` sees only the ADRs on main and the story's own branch, so it can give a number that another story's unmerged branch has already used. Its narrative's Decisions: "Renumbered the ADR from 0107 to 0110: S-0004's ADRs 0107–0109 exist only on origin/story/S-0004, so `flai adr new` could not see them."

Any number a planner predicts, or that `flai adr new` gives, can be taken before the story lands, because stories in progress write ADRs in parallel. So a task writes its ADR with `flai adr new`, keeps the number it gives, and corrects the task's and the story's `touches` to the file it wrote. When a story syncs and finds its number taken on main, it renumbers its ADR.

Source: S-0026 (`wip/archive/agents/S-0026.md` § Decisions), T-0146; S-0008 (`wip/archive/agents/S-0008.md` § Decisions).
