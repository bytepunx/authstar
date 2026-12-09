---
id: D-0169
title: After a signet-coordinated restart, portcullis gives tower's POST /identities/resolve 15 s with no retry, and herald's boot retries until a 90 s deadline under a 2-minute startup probe, so a short Postgres stall no longer fails the golden path's login or herald steps (I-0084)
kind: cause
sources: [I-0084, S-0106, TH-0210]
topics: [kluster, integration, testing, herald, portcullis, postgres, boot, restart, rust, node, chart]
paths: [portcullis/crates/authstar-middleware/src/identities.rs, portcullis/crates/authstar-middleware/tests/integration_tests.rs, herald/src/lib/boot-consequent.ts, herald/spec/behavior/boot-consequent.spec.ts, chart/templates/herald/deployment.yaml, integration/scripts/lib.sh, design/tech/tech-stack.md]
date: 2026-12-09
status: absorbed
absorbed_by: "design/tech/tech-stack.md#tower-keep-herald-node--event-sourced-services"
asked_again: []
cited: []
---

# D-0169 After a signet-coordinated restart, portcullis gives tower's POST /identities/resolve 15 s with no retry, and herald's boot retries until a 90 s deadline under a 2-minute startup probe, so a short Postgres stall no longer fails the golden path's login or herald steps (I-0084)

In a fresh namespace, after their signet-coordinated restarts, portcullis's call to tower's `POST /identities/resolve` failed and herald's boot could not reach Postgres, failing the golden path's login and herald steps (I-0084).

S-0106 (accepted 2026-12-09) fixed it. I-0084's fix records:

- "Portcullis gives tower's POST /identities/resolve 15 s instead of 5 s, with no retry (RESOLVE_TIMEOUT, authstar-middleware/src/identities.rs)." The integration test `a_login_whose_identity_resolution_takes_seven_seconds_still_issues_a_session` fails on the old budget.
- "Herald's boot retries until a 90 s deadline in one container instead of 5 attempts over 15 s (herald/src/lib/boot-consequent.ts), and the chart gives herald a 2-minute startup probe as tower has." `herald/spec/behavior/boot-consequent.spec.ts` reproduces a 60 s store outage and fails on the old retry.
- "The golden path now prints the failing services' log tails and a Postgres snapshot when a restart wait or the login fails (diagnose_failure, integration/scripts/lib.sh), so a further stall is measurable."

S-0106's T-0458 made a snapshot that times out say it got no answer within its bound, rather than print an empty reason (TH-0210).

So a login that fails at portcullis's callback now waits 15 s on tower, and herald exiting at boot means Postgres stayed unreachable for 90 s. Either is a longer stall than these bounds ride out: read the Postgres snapshot the golden path prints. A stall past them is I-0093, the shared Postgres, not the branch (D-0099 has the earlier 15 s herald retry, D-0085 the earlier 5 s resolve budget).

Source: I-0084 § Remediation, S-0106 (`wip/archive/agents/S-0106.md`), TH-0210.
