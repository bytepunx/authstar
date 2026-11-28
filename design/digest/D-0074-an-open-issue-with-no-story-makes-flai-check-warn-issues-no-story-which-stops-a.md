---
id: D-0074
title: "An open issue with no story makes flai check warn issues.no-story, which stops a story's close-out: answer it with flai issue story, which makes a draft remediation story the operator finalizes"
kind: decision
sources: [S-0031, I-0042, I-0046, S-0048, S-0049]
topics: [workflow, tooling, issues, all]
paths: [design/issues, design/issues/summary.md]
date: 2026-11-27
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0074 An open issue with no story makes flai check warn issues.no-story, which stops a story's close-out: answer it with flai issue story, which makes a draft remediation story the operator finalizes

S-0031 recorded two issues while it worked: I-0042, the SOPS files nothing reads since `provision.sh` pushes from the checkout, and I-0046, tower's crash on a dropped Postgres connection. Neither had a story. At its last close-out, `flai check` warned `issues.no-story` on both, and the warning stopped the close-out.

S-0031's narrative records under Decisions: "Made draft stories S-0048 and S-0049 with flai issue story because flai check warned issues.no-story on I-0042 and I-0046 and it stopped the close-out; the operator finalizes them." The commit came in T-0191. Each issue's `## Remediation` now names its story, and the close-out passed at 4e3d421.

So a story that records a new issue makes its remediation story before review with `flai issue story`. The story is a draft in the backlog. The planner enriches it and the operator finalizes or cancels it. The story's agent does not work it.

Source: S-0031, I-0042, I-0046, S-0048, S-0049.
