---
id: D-0181
title: "When keep's boot-warm-pg-loss integration spec fails under host load, at line 165, 186, or 199, boot took more attempts than the spec expects (I-0095), outside the story: record an instance and rerun the tier"
kind: cause
sources: [I-0095, S-0100, S-0124, S-0111]
topics: [testing, integration, keep, postgres, node, dependencies]
paths: [keep/spec/integration/boot-warm-pg-loss.integration.spec.ts, design/issues/I-0095-keep-s-boot-warm-pg-loss-integration-spec-fails-under-host-load-boot-takes-more.md, keep/TESTING.md, keep/package.json]
date: 2026-12-16
status: active
absorbed_by: ""
asked_again: []
cited: [S-0124]
---

# D-0181 When keep's boot-warm-pg-loss integration spec fails under host load, at line 165, 186, or 199, boot took more attempts than the spec expects (I-0095), outside the story: record an instance and rerun the tier

I-0095 recorded `keep/spec/integration/boot-warm-pg-loss.integration.spec.ts` (added by S-0101) failing under host load. The shape matched herald's boot-seed-pg-loss flake, I-0080 (D-0153).

S-0100's T-0416 ran the keep-integration tier 9 times at host load average 44–91. Four runs failed, each in that file, which S-0100 did not touch:

| Line | What failed |
|------|-------------|
| 199 | boot took 3 attempts |
| 186 | 2 attempts where 1 was expected (twice) |
| 165 | `warmStores` threw a search-adapter error ("Failed to initialize search adapter"), not `StoreUnavailableError` |

Two of S-0100's close-outs stopped on it (jobs S-0100-20261209T001942Z and S-0100-20261216T015100Z). Each time its agent recorded an instance on I-0095 and reran the close-out, as D-0141 advises for a setup flake, and the next run passed.

S-0124 (accepted 2026-12-17) confirmed the cause, and I-0095 is closed. Its narrative's Decisions: "I-0095's cause is I-0089's race, confirmed: all three instances (2026-12-09 to 2026-12-16) ran on consequent-postgres 2.1.0, which pooled the client a dropped connection failed". The spec's waits gave the close event no guaranteed turn, so the next boot attempt could take that dead client and fail at another type's store: one extra attempt (lines 186, 199) or a search-adapter error (line 165).

S-0111 (accepted 2026-12-17, commit 9f39cf34) fixed it at the root with consequent-postgres 2.1.1, which releases the failed client with its error so pg-pool destroys it (D-0150). S-0124: "deterministic removal leaves nothing to wait for, and the spec needs no change." It cancelled its planned `pool.totalCount` wait (T-0509) and ran keep's integration tier 10 times on 2.1.1, nine at host load averages 22 to 69, with no failure. `keep/TESTING.md` names the cause.

So on a branch based on main after S-0111, a failure of this spec's recovery or give-up cases is not the known flake: do not just record an instance and rerun. Check first that keep resolves consequent-postgres 2.1.1 or later, and that the sixth case (a query that ends its own backend leaves `pool.totalCount` 0) passes. S-0111 changed the file, so the line numbers above are from before it; match a failure by its assertion, not its line.

Source: I-0095 (§ Remediation), S-0100 (`wip/archive/agents/S-0100.md` § Decisions), S-0111 (`wip/archive/agents/S-0111.md` § Decisions), S-0124 (`wip/archive/agents/S-0124.md` § Decisions).
