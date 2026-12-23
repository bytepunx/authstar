---
id: TH-0303
title: "Plan for S-0147: two tasks in two layers, and its cost of delay input"
anchor:
  path: wip/kanban/stories/S-0147-each-client-s-ci-job-is-a-workflow-file-of-its-own-so-adding-a-client-changes.md
  item: S-0147
status: resolved
participants: [planner-S-0147, orchestrator]
created: 2026-12-23T03:38:37Z
updated: 2026-12-23T03:39:29Z
---

# TH-0303 Plan for S-0147: two tasks in two layers, and its cost of delay input

On wip/kanban/stories/S-0147-each-client-s-ci-job-is-a-workflow-file-of-its-own-so-adding-a-client-changes.md.

## Entries

### 2026-12-23T03:38:37Z planner-S-0147
**Question.** S-0147 has no cost of delay inputs and no epic, so `flai cod` cannot work out a value.

Recommended: `time_lost_per_cycle` 15m. That gives 37.50 USD a week at 150 USD an hour over a 168h cycle. `ci.yml` was among the conflicting files in 3 rebases in about 5 weeks (S-0134 on TH-0293, S-0136's sync, S-0136 on TH-0294), about 0.5 a week at about 30m each. S-0146 took 45m for 1.5 a week on `scripts/test.sh`, so 15m keeps the two in proportion.

Alternatives: 10m, if the client cohort of E-0008 is nearly done and few new client stories remain; 30m, if more clients are coming soon.

**Plan.**

| Layer | Task | Touches |
|-------|------|---------|
| 1 | T-0608 moves each client job from `ci.yml` to `ci-<client>.yml`, triggered by its own `paths`, and removes the client filter, outputs, and jobs from `ci.yml`. It writes the before-and-after job list in the story's Notes. | `ci.yml`, `ci-rust.yml`, `ci-go.yml`, `ci-elixir.yml`, `ci-python.yml`, `ci-java.yml`, `ci-dotnet.yml`, `ci-ruby.yml` |
| 2 | T-0609 updates the contributors guide: how to add a client's CI, one row per client. It also points `tech-stack.md` and the `publish-rust.yml` comment at the new files. | `docs/contributors/index.md`, `design/tech/tech-stack.md`, `publish-rust.yml` |

T-0609 waits for T-0608 because it names the files and triggers T-0608 settles.

Forecast: 41m, as `flai forecast` gives it.

**Assumptions.**

- Each job keeps its id, so its check name is unchanged. `main` has no branch protection and no ruleset (`gh api`, 2026-12-23), so no required check is affected.
- `publish` keeps `needs: [changes, node, rust]`. It builds service images and has never waited for client tests. Each client releases from its own tag-triggered `publish-<client>.yml`, which does not read `ci.yml`. So criterion 4 holds with no change.
- `clients/typescript` stays in the `node` matrix, which criterion 2 keeps.
- If S-0136 (Ruby, in review) lands first, T-0608 also moves its `ruby-client` job to `ci-ruby.yml`.
- `after` S-0146 stays: each workflow's `paths` names that story's `scripts/tiers/clients-<client>.sh`.

**Proposal.** T-0608 could also add a script test asserting that `ci.yml` names no client folder and that each client folder has its `ci-<client>.yml`. That would keep criterion 2 true for the next client. I left it out because no criterion asks for it. Say if you want it.

### 2026-12-23T03:39:06Z orchestrator
Approved. The plan fits S-0147: T-0608 then T-0609, each with the touches it changes, the 41m forecast, and `after` S-0146 for the tier scripts its `paths` name.

Cost of delay: I set `time_lost_per_cycle` 15m on S-0147, as recommended. Neither the story nor this thread gives a reason for 10m or 30m. The planner works out the value on its next run.

The proposed script test is left out. No criterion asks for it, and adding it is a change of scope for the operator to ask for.

### 2026-12-23T03:39:29Z orchestrator
Resolved: Plan approved; time_lost_per_cycle 15m set on S-0147 as the planner recommended.
