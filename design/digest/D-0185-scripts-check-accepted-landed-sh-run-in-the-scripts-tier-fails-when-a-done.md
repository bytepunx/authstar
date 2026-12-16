---
id: D-0185
title: "scripts/check-accepted-landed.sh, run in the scripts tier, fails when a done story's local branch holds a commit main lacks; flai accept now rebases the branch and fast-forwards main to it (I-0004, fixed by S-0108)"
kind: cause
sources: [I-0004, S-0108]
topics: [workflow, testing, all]
paths: [scripts/check-accepted-landed.sh, scripts/check-accepted-landed.test.sh, scripts/test.sh, system-flow.yaml]
date: 2026-12-16
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0185 scripts/check-accepted-landed.sh, run in the scripts tier, fails when a done story's local branch holds a commit main lacks; flai accept now rebases the branch and fast-forwards main to it (I-0004, fixed by S-0108)

S-0002 and S-0004 were archived as accepted, but their branches never reached main. I-0004's fix names the cause: "an acceptance that moved the item without landing the branch: S-0002's acceptance e34a1c33 has one parent and holds none of story/S-0002's commits." Commits 5263a886 and af55c04e merged the two branches into main on 2026-11-06.

flai accept now rebases the story's branch and fast-forwards main to it. S-0006's 1a44ac70 and every acceptance since show this. S-0108 added a guard against a repeat. `scripts/check-accepted-landed.sh` runs from `scripts/test.sh` in the scripts tier. It fails when a done story's local branch holds a commit main lacks, and it skips cancelled stories and stories that are not done. `scripts/check-accepted-landed.test.sh` reproduces this instance.

So when the scripts tier fails on this check, a done story's work is missing from main. Land that branch; do not change the check. flai accept deletes an accepted story's local branch, so few done branches remain for it to check. S-0108's probe on 2026-12-15, with `git cherry main <branch>`, found unlanded commits only on story/S-0092 (cancelled) and story/S-0105 (in review).

Source: I-0004 (`design/issues/I-0004-accepted-stories-code-does-not-reach-main-s-0002-and-s-0004-were-archived-but.md`); S-0108 (`wip/archive/agents/S-0108.md` § Decisions).
