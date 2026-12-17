---
id: S-0122
type: story
nature: remediation
title: After the golden path's step 6b rotates acme's identity-hash key, the next run's login makes a second admin account with no grants, so a namespace's second golden-path run fails billing and analytics
status: done
owner: alex
created: 2026-12-16T00:03:26Z
updated: 2026-12-17T12:54:37Z
transitions:
  - to: ready
    at: 2026-12-16T03:06:12Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-17T10:33:46Z
    by: agent-S-0122
  - to: review
    at: 2026-12-17T12:43:59Z
    by: agent-S-0122
  - to: done
    at: 2026-12-17T12:54:37Z
    by: bytepunx
tags: [integration, kluster, golden-path]
topics: [identity-hash, golden-path, kluster]
touches: [integration/scripts/lib-secrets.sh, scripts/harness-config.test.mjs, integration/README.md, integration/scripts/lib-admin-grants.sh, scripts/golden-path-admin-grants.test.sh, design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md, design/issues/summary.md, integration/config/authstar/portcullis.yaml, scripts/kluster-signet-remove.mjs, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md, design/issues/I-0112-flai-check-finds-manifest-roles-outside-the-story-at-close-out.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 7826
  priced_by: harness
  empty_wakes: 1
  turns:
    - day: 2026-12-17
      ceremony: 3
      empty_wakes: 1
      work: 55
  subagents:
    - type: fork
      runs: 2
      calls: 25
      cost: 1.5909
      last: 2026-12-17T10:36:03Z
  models:
    - model: claude-opus-5-5
      input: 188
      output: 39501
      cache_read: 13970438
      cache_write: 232783
      cost: 5.3148
  strategic:
    - kind: planner
      seconds: 339
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 50
          output: 30174
          cache_read: 2131835
          cache_write: 129489
          cost: 0.1555
        - model: claude-opus-5-5
          input: 40
          output: 15596
          cache_read: 1773859
          cache_write: 100017
          cost: 1.467
    - kind: orchestrator
      seconds: 135
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 52
          output: 346
          cache_read: 1608587
          cache_write: 291976
          cost: 2.0371
cost_of_delay:
  inputs:
    time_lost_per_cycle: 1h
    by: flai
    at: 2026-12-16T00:03:26Z
  value: 150
  by: planner-S-0122
  at: 2026-12-16T03:03:14Z
forecast:
  duration: 2h
  delivery: 2026-12-17T20:11:00Z
  basis: "Its own forecast of 2h; 2nd in the pull order with an in-progress limit of 2, behind S-0112, S-0118 and S-0121."
  by: flai
  at: 2026-12-17T10:33:34Z
finalized:
  by: orchestrator
  at: 2026-12-16T03:04:41Z
---
# S-0122 After the golden path's step 6b rotates acme's identity-hash key, the next run's login makes a second admin account with no grants, so a namespace's second golden-path run fails billing and analytics

## Goal

This story remediates [I-0092](../../../design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md), "After the golden path's step 6b rotates acme's identity-hash key, the next run's login makes a second admin account with no grants, so a namespace's second golden-path run fails billing and analytics". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0092 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0092 is closed with `flai issue close I-0092 --reason` saying what fixed it

## Tasks
- T-0503 Confirm in a kluster namespace that an in-place redeploy, not step 6b, makes the second admin account
- T-0504 Stop the kluster deploy writing back acme's identity-hash key that tower's provisioning owns
- T-0505 Make the golden path's admin-grant top-up fail by name when the login's email has more than one account
- T-0506 Run the golden path twice in one namespace across an in-place redeploy, and close I-0092

## Notes

Cost of delay inputs set by flai from I-0092. time_lost_per_cycle 1h: 30m per occurrence × 2 occurrences ÷ 1 cycle of 168h (first reported 2026-12-08T23:37:38Z, 7 days before this story).

### Planning

Proposed cause, from the code, to be confirmed live by T-0503:

- The kluster deploy's chart hook writes `portcullis/tenant-acme-identity-hash-key-1` on every deploy, with the namespace's kept value (`integration/scripts/lib-secrets.sh`, `scripts/kluster-signet-push.mjs`).
- tower's provisioning pushes a random key over it once, on the first golden-path run (`tower/src/routes/provisioning.ts`), and the admin's identity is hashed with that key.
- An in-place redeploy writes the kept value back. portcullis then hashes the next login under a key no identity was hashed with, and tower's reconciliation (`tower/src/routes/identities.ts`, ADR-0028) finds no match and makes a new account.
- Step 6b's rotation only appends a generation. Every instance in I-0092 had a redeploy in front of its second run.

Proposed fix: stop the deploy writing that key (T-0504), with a regression case in `scripts/harness-config.test.mjs`, and make a second account fail the run by name (T-0505).

Touches, and where each came from:

| Touch | Source | Task |
|-------|--------|------|
| `integration/scripts/lib-secrets.sh` | layout: the hook's secret list | T-0504 |
| `scripts/harness-config.test.mjs` | layout: the push dry-run test, the regression case | T-0504 |
| `integration/README.md` | layout: documents the provisioned secrets and kept values | T-0504 |
| `integration/scripts/lib-admin-grants.sh` | design: I-0092 names `login_account_id` | T-0505 |
| `scripts/golden-path-admin-grants.test.sh` | layout: that library's test | T-0505 |
| I-0092's file and `design/issues/summary.md` | declared by the criteria: the instance and the close | T-0503, T-0506 |

`flai touches suggest` listed `integration/scripts/scenario-golden-path.sh` and `integration/scripts/lib.sh` as co-changes at 5% and 3%. They are left out: the plan needs no change to the scenario. `tower/src/routes/provisioning.ts` is left out too: the fix is the harness's, and tower's one-time push is right. No folder touch. No `after`: the story reads no other open story's output.

Figures:

- Forecast: `flai forecast` gave 29m. Raised to 2h, because T-0503 and T-0506 each need two kluster deploys and golden-path runs in one namespace. In I-0092's instances, a deploy and run took 15 to 50 minutes.
- Cost of delay: `flai cod` gave 150.00 USD a week from the input `time_lost_per_cycle` 1h, at 150 USD an hour. It stands as computed. I-0092 now records 5 instances, not the 2 the input was set from. Raising the input is the operator's call.
