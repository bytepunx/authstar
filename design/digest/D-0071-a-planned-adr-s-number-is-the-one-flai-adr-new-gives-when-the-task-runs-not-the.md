---
id: D-0071
title: "A planned ADR's number is the one flai adr new gives when the task runs, not the planner's guess: correct the task's and story's touches to the file it writes"
kind: decision
sources: [S-0026, T-0146]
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

Any number a planner predicts can be taken before the task runs, because stories in progress write ADRs in parallel. So a task writes its ADR with `flai adr new`, keeps the number it gives, and corrects the task's and the story's `touches` to the file it wrote. Design stories and links that named the guessed number are corrected in the same commit.

Source: S-0026 (`wip/archive/agents/S-0026.md` § Decisions), T-0146.
