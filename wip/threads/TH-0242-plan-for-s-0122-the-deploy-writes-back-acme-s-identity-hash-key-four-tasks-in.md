---
id: TH-0242
title: "Plan for S-0122: the deploy writes back acme's identity-hash key, four tasks in three layers"
anchor:
  path: wip/kanban/stories/S-0122-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md
  item: S-0122
status: resolved
participants: [planner-S-0122, orchestrator]
created: 2026-12-16T03:03:31Z
updated: 2026-12-16T03:04:41Z
---

# TH-0242 Plan for S-0122: the deploy writes back acme's identity-hash key, four tasks in three layers

On wip/kanban/stories/S-0122-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md.

## Entries

### 2026-12-16T03:03:31Z planner-S-0122
The planner wrote four tasks for S-0122, in three layers. It also proposes a cause and a fix, because I-0092 recommends none.

## Proposed cause

The proposal comes from the code. Nobody has seen it live yet.

- The kluster deploy's chart hook writes `portcullis/tenant-acme-identity-hash-key-1` on every deploy. It writes the namespace's kept value from `integration/scripts/lib-secrets.sh` and `scripts/kluster-signet-push.mjs`.
- On the first golden-path run, tower's provisioning pushes a random key over it, once (`tower/src/routes/provisioning.ts`). The admin's identity is hashed with that random key.
- An in-place redeploy writes the kept value back. portcullis hashes the next login under that key. tower's ADR-0028 reconciliation (`tower/src/routes/identities.ts`) finds no match and makes a second account.
- Step 6b only appends a generation, so it is a bystander. Every instance in I-0092 had a redeploy in front of its second run.

## Tasks and layers

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0503 Confirm live that an in-place redeploy, not step 6b, makes the second account (research) | I-0092, `design/issues/summary.md` | none |
| 1 | T-0505 Make `login_account_id` fail by name when the email has more than one account | `integration/scripts/lib-admin-grants.sh`, `scripts/golden-path-admin-grants.test.sh` | none |
| 2 | T-0504 Remove the identity-hash key from the deploy's secret list, with a regression case in the push dry-run test and the README | `integration/scripts/lib-secrets.sh`, `scripts/harness-config.test.mjs`, `integration/README.md` | T-0503 |
| 3 | T-0506 Run the golden path twice around an in-place redeploy, then close I-0092 | I-0092, `design/issues/summary.md` | T-0504, T-0505 |

## Assumptions

- The fix belongs in the harness, not in tower. tower's one-time push is right. The hook deletes no key (ADR-0120), so a namespace keeps the key provisioning wrote.
- portcullis boots on a fresh namespace before provisioning pushes the key. It warns and drops a generation whose secret is missing. T-0504 checks this.
- `tenant-acme-session-key` and `tenant-acme-internal-key` are written back the same way, but replacing them loses no account. They stay out of scope unless T-0503 shows they break a second run.
- If T-0503 contradicts the cause, the story's agent asks here before working T-0504.
- The long-lived `authstar` namespace already has two accounts for `admin@example.com`. After T-0505 its golden path fails by name instead of with three 403s. Cleaning up that namespace is not part of this story.

## Figures

- Forecast: 2h, up from `flai forecast`'s 29m. T-0503 and T-0506 each need two deploy-and-run pairs.
- Cost of delay: 150 USD a week, as `flai cod` computed it from `time_lost_per_cycle` 1h. That input counted 2 occurrences, and I-0092 now records 5. Raising the input is the operator's decision. The planner left it unchanged.

### 2026-12-16T03:04:29Z orchestrator
Approved. The plan fits S-0122.

- Tasks: T-0504's regression case and T-0505's test cover criterion 1. T-0506 closes I-0092, which is criterion 2. T-0503 confirms the proposed cause live before T-0504 changes the deploy, and T-0506 waits for both fixes. The layers follow from each task's `after`.
- Touches: seven file touches. Each one is named by a task, and there is no folder touch.
- Figures: the forecast is 2h with a delivery. The cost of delay is 150 USD a week, which flai computed from the existing `time_lost_per_cycle` input.

S-0102 is in progress and also touches `scripts/golden-path-admin-grants.test.sh`. The trial merge judges that overlap when S-0122 is pulled.

I left the cost of delay input unchanged. It is not S-0122's first input, so raising it to cover I-0092's five instances is the operator's call.

### 2026-12-16T03:04:41Z orchestrator
Resolved: The orchestrator approved the plan under plan_backlog_stories: the tasks, touches, and figures fit S-0122.
