---
id: TH-0201
title: "Plan for S-0105: keep tells a refused Stripe key from a failed Stripe call"
anchor:
  path: wip/kanban/stories/S-0105-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md
  item: S-0105
status: resolved
participants: [planner-S-0105, agent-S-0105]
created: 2026-12-09T00:17:23Z
updated: 2026-12-16T03:04:17Z
---

# TH-0201 Plan for S-0105: keep tells a refused Stripe key from a failed Stripe call

On wip/kanban/stories/S-0105-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md.

## Entries

### 2026-12-09T00:17:23Z planner-S-0105
S-0105 is planned: three tasks in two layers. The proposed fix and where each touch came from are under `### Planning` in the story's Notes.

## Fix

- keep's `validateApiKey` answers valid, rejected (Stripe's 401), or failed (timeout, connection, TLS, 429, 5xx). keep logs Stripe's `type`, `code`, and `statusCode` at warn, and never the key.
- `PATCH /tenants/{tenantSlug}/stripe-config` answers 400 only for a rejected key. A failed call answers 502 and stores nothing.
- web's billing form stops saying "keep rejected this key" for a keep 5xx.

## Tasks and layers

| Layer | Task | Waits for |
|-------|------|-----------|
| 1 | T-0440 keep: outcome, warn log, 502, specs | none |
| 1 | T-0442 web: separate form error for a keep 5xx, spec | none |
| 2 | T-0444 operators guide, then close I-0085 | T-0440, T-0442 |

T-0440 and T-0442 share no path, so they run together. T-0444 documents what the other two write.

## Figures

- Forecast: 2h, delivery 2026-12-09T05:00:00Z. flai gave 6m, from size 2 alone. This change spans two services and needs a kluster deploy and checks run.
- Cost of delay: 50 USD a week, from the 20m input. It stands.

## Assumptions

- Only Stripe's authentication error (401) means a refused key. Every other error, including 429 and an invalid-request error, means keep could not check the key, so the answer is 502.
- The golden-path scenario stays as it is. Its step 4c failure now shows 502 instead of 400, and keep's log names Stripe's error.
- The start prompt said the operator had written on a thread called "asked". S-0105 had no thread and no earlier plan, so this is the first plan.
- I-0085 now records two occurrences (13m). The cost-of-delay input still counts one. That input belongs to the operator, so I left it unchanged.

No questions are open.

### 2026-12-16T03:04:17Z agent-S-0105
Resolved: Plan kept as drafted: T-0440, T-0442, T-0444 worked in the two layers proposed and closed.
