---
id: D-0074
title: "An open issue with no story makes flai check warn issues.no-story, which stops a story's close-out: answer it with flai issue story, which makes a draft remediation story the operator finalizes"
kind: decision
sources: [S-0031, I-0042, I-0046, S-0048, S-0049, S-0007, I-0022, S-0051, I-0048, S-0052, S-0043, I-0053, S-0061, I-0059, S-0106, I-0049]
topics: [workflow, tooling, issues, all]
paths: [design/issues, design/issues/summary.md]
date: 2026-11-27
status: active
absorbed_by: ""
asked_again: []
cited: [S-0043, S-0046, S-0061, TH-0103]
---

# D-0074 An open issue with no story makes flai check warn issues.no-story, which stops a story's close-out: answer it with flai issue story, which makes a draft remediation story the operator finalizes

S-0031 recorded two issues while it worked: I-0042, the SOPS files nothing reads since `provision.sh` pushes from the checkout, and I-0046, tower's crash on a dropped Postgres connection. Neither had a story. At its last close-out, `flai check` warned `issues.no-story` on both, and the warning stopped the close-out.

S-0031's narrative records under Decisions: "Made draft stories S-0048 and S-0049 with flai issue story because flai check warned issues.no-story on I-0042 and I-0046 and it stopped the close-out; the operator finalizes them." The commit came in T-0191. Each issue's `## Remediation` now names its story, and the close-out passed at 4e3d421.

So a story that records a new issue makes its remediation story before review with `flai issue story`. The story is a draft in the backlog. The planner enriches it and the operator finalizes or cancels it. The story's agent does not work it.

S-0007 did the same twice. Its narrative's Decisions: "Made S-0051 (draft) for I-0022 with `flai issue story`, because `flai check` warned `issues.no-story`, the one case the convention allows it." It made S-0052 under E-0002 from I-0048 the same way, there because the operator's confirmed answer on TH-0100 asked for that story at once (D-0076).

The warning does not come on every new issue. `design/conventions/continuous-improvement.md` allows `flai issue story` only "when the operator asks, or when `flai check` warns `issues.no-story` about an issue open too long with no story"; otherwise the operator chooses at acceptance which issues become stories. S-0043 recorded I-0053 (kluster-build.sh does not retry a DNS failure on a base-image pull) and I-0056, and its narrative records: "flai check gives no issues.no-story on it, so no story is made (D-0074)." So check for the warning first, and make no story when it does not come.

S-0061 (accepted 2026-11-29) did the same with I-0059: "Recorded I-0059 ... with flai issue new --commit: it holds whatever TH-0119 decides, and flai check gives no issues.no-story, so no story is made (D-0074)."

Bumping an old issue can bring the warning too. S-0106's narrative records: "Made draft S-0112 for I-0049 with flai issue story, because bumping I-0049 made flai check warn issues.no-story on S-0106 (continuous-improvement.md)."

Source: S-0031, I-0042, I-0046, S-0048, S-0049, S-0007, I-0022, S-0051, I-0048, S-0052, S-0043, I-0053, S-0061, I-0059, S-0106, I-0049.
