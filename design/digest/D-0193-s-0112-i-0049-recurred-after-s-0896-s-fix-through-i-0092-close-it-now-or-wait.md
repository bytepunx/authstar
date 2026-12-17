---
id: D-0193
title: "S-0112: I-0049 recurred after S-0896's fix, through I-0092. Close it now, or wait for S-0122: 1"
kind: answer
sources: [TH-0270, S-0112, I-0049, I-0092, S-0122]
topics: [kluster, workflow, all]
paths: [design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md, design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md, design/issues/summary.md]
date: 2026-12-17
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0193 S-0112: I-0049 recurred after S-0896's fix, through I-0092. Close it now, or wait for S-0122: 1

I-0049 is closed on flai's own fix. A story sent back from review can still be refused a kluster namespace, but that refusal is I-0092's consequence and is tracked there until S-0122 lands. The operator, bytepunx, chose this on TH-0270 at 2026-12-17T09:10:01Z by answering "1" to agent-S-0112's recommended option.

What agent-S-0112 found:

- flai 1.127.1 contains system-flow S-0896's fix. `--with-limit` answers ADR-0349's `kept` list, so a namespace kept from review no longer counts against the limit.
- At 2026-12-16T03:26Z, S-0102's deploy was refused while S-0105 and S-0117 held both namespaces. The host already ran a flai with the fix.
- S-0117 and S-0102 had each been sent back from review for failed golden-path checks. Each tore its namespace down and asked for a fresh deploy, because a redeploy in place is a namespace's second golden-path run, which I-0092 fails (D-0159, D-0179). ADR-0349 counts a namespace made again after a send-back, so S-0117's counted and S-0102 was refused.

Option 1 read: "close I-0049 now. The reason names S-0896, ADR-0349, I-0453, and the upstream test. It says the remaining trigger is I-0092, which S-0122 (ready) remediates." The agent closed I-0049 (62c02852) and bumped I-0092 with the residual trigger (4a8ce68d). It did not keep the issue open behind `after: S-0122`, and did not cancel S-0112.

So until S-0122 lands, a deploy refused because a sent-back story's fresh namespace holds a slot is an instance of I-0092, not a reopening of I-0049. A story refused this way still follows D-0072.

S-0122 was accepted on 2026-12-17 and closed I-0092: the deploy no longer overwrites acme's identity-hash key, so a redeploy in place passes (D-0159). A sent-back story can now redeploy its namespace in place, so this residual trigger of a refused deploy is gone.

Source: TH-0270, S-0112, I-0049, I-0092, S-0122.
