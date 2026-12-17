---
id: D-0181
title: "When keep's boot-warm-pg-loss integration spec fails under host load, at line 165, 186, or 199, boot took more attempts than the spec expects (I-0095), outside the story: record an instance and rerun the tier"
kind: cause
sources: [I-0095, S-0100, S-0124, S-0111]
topics: [testing, integration, keep, postgres, node]
paths: [keep/spec/integration/boot-warm-pg-loss.integration.spec.ts, design/issues/I-0095-keep-s-boot-warm-pg-loss-integration-spec-fails-under-host-load-boot-takes-more.md]
date: 2026-12-16
status: active
absorbed_by: ""
asked_again: []
cited: [S-0124]
---

# D-0181 When keep's boot-warm-pg-loss integration spec fails under host load, at line 165, 186, or 199, boot took more attempts than the spec expects (I-0095), outside the story: record an instance and rerun the tier

I-0095 records `keep/spec/integration/boot-warm-pg-loss.integration.spec.ts` (added by S-0101) failing under host load. The shape matches herald's boot-seed-pg-loss flake, I-0080 (D-0153).

S-0100's T-0416 ran the keep-integration tier 9 times at host load average 44–91. Four runs failed, each in that file, which S-0100 did not touch:

| Line | What failed |
|------|-------------|
| 199 | boot took 3 attempts |
| 186 | 2 attempts where 1 was expected (twice) |
| 165 | `warmStores` threw a search-adapter error ("Failed to initialize search adapter"), not `StoreUnavailableError` |

Two of S-0100's close-outs stopped on it: job S-0100-20261209T001942Z at line 165, and job S-0100-20261216T015100Z at line 186. Each time its agent recorded an instance on I-0095 and asked for the close-out again, as D-0141 advises for a setup flake, and the next run passed. Its narrative's Decisions: "I count Done when's 5-run bullet as met for the file this task changes, not for the tier as a whole, and leave both flakes to their issues rather than widen S-0100's scope."

S-0111 (accepted 2026-12-17) changed the file after these runs: it removed the spec's `SELECT 1` wait between boot attempts and added a case where a query ends its own backend (I-0089, D-0150). So the line numbers above are from before S-0111; match a failure by its assertion on boot's attempts or on `warmStores`, not by its line.

So until S-0124, made from I-0095 on 2026-12-16, lands, a story whose keep-integration tier fails only in this file, and that changes nothing the file tests, records an instance on I-0095 and reruns the tier, without changing its branch.

Source: I-0095, S-0100 (`wip/archive/agents/S-0100.md` § Decisions), S-0124, S-0111 (`wip/archive/agents/S-0111.md` § Decisions).
