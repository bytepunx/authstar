---
id: S-0146
type: story
nature: remediation
title: Each project's test tier is a script of its own, so adding or changing one tier changes no line of scripts/test.sh
status: ready
owner: alex
created: 2026-12-23T03:28:36Z
updated: 2026-12-23T03:35:58Z
transitions:
  - to: ready
    at: 2026-12-23T03:35:58Z
    by: orchestrator
tags: [scripts, testing]
topics: [testing]
touches: [scripts/test.sh, scripts/lib-projects.sh, scripts/tiers, scripts/tier-scripts.test.sh, scripts/ensure-node-modules.test.sh, system-flow.yaml, scripts/README.md, docs/contributors/index.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: planner
      seconds: 335
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 68
          output: 32266
          cache_read: 4372457
          cache_write: 174252
          cost: 2.9141
    - kind: orchestrator
      seconds: 133
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 52
          output: 446
          cache_read: 1992261
          cache_write: 258644
          cost: 2.4803
cost_of_delay:
  inputs:
    time_lost_per_cycle: 45m
    by: orchestrator
    at: 2026-12-23T03:34:24Z
  value: 112.5
  by: planner-S-0146
  at: 2026-12-23T03:35:24Z
forecast:
  duration: 1h15m
  delivery: 2026-12-23T09:49:00Z
  basis: "flai forecast's 39m from size 15, raised to 1h15m: changing scripts/test.sh and scripts/lib-projects.sh selects every unit tier, each client's in its Docker image, at every task's test and the close-out, and each of nine tier scripts must be shown to run what its branch ran."
  by: planner-S-0146
  at: 2026-12-23T03:33:21Z
finalized:
  by: orchestrator
  at: 2026-12-23T03:35:41Z
---
# S-0146 Each project's test tier is a script of its own, so adding or changing one tier changes no line of scripts/test.sh

## Goal

Each project's test tier lives in a file of its own, so a story that adds a project or changes one project's tier changes no line that another project's story changes.

Today `scripts/test.sh` is one hand-edited list. Every new project or tier edits the same three places: the header comment that lists each language's toolchain, the `known=` line, and the `elif` chain. That makes `scripts/test.sh` the file most often behind a failed rebase here: 8 of the 36 rebase send-back threads since 2026-11-15 stopped on it (TH-0085, TH-0087, TH-0088, TH-0093, TH-0283, TH-0293, TH-0294, TH-0298). The Rust format fix S-0145 conflicted with S-0114 only on the header comment. Each conflict costs a send-back, a second close-out, and in the validate lane a second kluster deploy ([I-0125](../../../design/issues/I-0125-client-stories-that-each-add-a-language-to-ci-yml-scripts-test-sh-system-flow.md)).

## Acceptance criteria
- [ ] Each project's tier, what it runs and the comment that explains it, is a script of its own, one per project, and `scripts/test.sh` runs the one each argument names, finding them without listing them. With no argument it runs every project, `scripts` and `harness` first as today.
- [ ] `scripts/test.sh` refuses an unknown project as today, naming the known projects, which it gathers from the tier scripts that exist and `NODE_PROJECTS`.
- [ ] Adding a project's tier, as a test shows, adds one new file and changes no line of `scripts/test.sh`; two branches that each add a tier rebase onto each other with no conflict.
- [ ] Each tier in `system-flow.yaml` names its own tier script in `paths`, not `scripts/test.sh`, so a change to one project's tier runs only that tier, plus the shared helpers it uses (`scripts/lib-projects.sh`, `scripts/run-in-image.sh`).
- [ ] `scripts/integration.sh` gets the same shape if a per-project branch there is edited by more than one project's story; otherwise the Notes say why it stays.
- [ ] `make test`, every per-project tier, and CI run what they run today: no tier gains or loses a step.
- [ ] `scripts/README.md` and `docs/contributors/index.md` describe how to add a tier, and each describes the tiers in a way that a new tier adds a line or a file rather than editing a sentence that lists every language.

## Tasks
- T-0604 Each non-npm project's tier is a script under scripts/tiers, and scripts/test.sh finds and runs them without a list
- T-0605 A test shows a new tier is one new file, and two branches that each add one rebase with no conflict
- T-0606 Each tier in system-flow.yaml names its own tier script in paths, not scripts/test.sh
- T-0607 scripts/README.md, scripts/tiers/README.md, and the contributors guide say how to add a tier, one line or file per tier

## Notes

Found in the rebase analysis of 2026-12-22. Also look at the checks `scripts/test.sh` runs before any tier (`check-e2e-tiers.sh` and the others) and the `scripts` tier's list of shell tests, which every story that adds a script test edits too: give them the same shape if it costs little.

The CI split and the listings-and-merge-drivers stories change some of the same files, so S-0147 and S-0148 wait for this one (`after`) rather than running beside it.

### Planning

Drafted by planner-S-0146. The plan's thread is TH-0301.

Touches, and where each came from:

- `scripts/test.sh`: declared by the title and criteria 1 to 3.
- `scripts/tiers/`: from the layout. It is a new folder holding one tier script per non-npm project (T-0604, T-0605, T-0607). The folder touch stays on the story because files may be added there that no task can name yet: a tier for `clients/ruby`, if S-0136, now in progress, lands first and this story must move its branch too. The tasks name each file.
- `scripts/lib-projects.sh`: from the layout. It holds `NODE_PROJECTS` and `run_in`, and is where a lookup helper would go.
- `scripts/tier-scripts.test.sh`: from criterion 3, the test that a new tier is one new file and that two such branches rebase clean.
- `scripts/ensure-node-modules.test.sh`: from the layout. It runs `scripts/test.sh` in a temporary root with no tiers folder, so it may need to copy one.
- `system-flow.yaml`: from criterion 4, the tiers' `paths`.
- `scripts/README.md`, `docs/contributors/index.md`: from criterion 7.

`flai touches suggest` from those paths found no co-change above 17%. Left out:

- `integration/README.md` (17%) names no tier.
- `.github/workflows/ci.yml` (10%), and the `publish-*.yml` comments that say "as scripts/test.sh runs them", stay true, since `scripts/test.sh` still runs each tier. S-0147 rewrites the client jobs and names the tier scripts.
- `scripts/integration.sh` (6%) has no per-project branch: its projects come from `INTEGRATION_PROJECTS`. So criterion 5 is met by a line in these Notes (T-0607).
- `system-flow.lock.yaml` is flai's.
- `Makefile` calls `scripts/test.sh` with no argument, which keeps working.

Scope against the Notes' suggestions:

- The `scripts` tier's list of shell tests is left to S-0128, whose T-0539 makes that tier find every script test. This story moves whatever that tier holds when it starts into `scripts/tiers/scripts.sh`.
- The four checks run before any tier stay in `scripts/test.sh`. They are four lines that change rarely, and `scripts/check*.sh` matches scripts that are not such checks, so finding them would cost a rename of each.

No `after`: the story reads no open story's output. S-0128 and S-0136 also change `scripts/test.sh`; whichever lands second keeps the other's change, which a trial merge judges.

Figures:

- Forecast: `flai forecast` gave 39m from size 15 (7 criteria, 8 touches). Raised to 1h15m: changing `scripts/test.sh` and `scripts/lib-projects.sh` selects every unit tier, each client in its Docker image, at every task's test and at the close-out, and each of the nine tier scripts must be shown to run what its branch ran. Delivery is flai's 2026-12-23T09:13Z plus the 36m.
- Cost of delay: 112.50 USD a week, as `flai cod` computes it from `time_lost_per_cycle` 45m, which the orchestrator set on TH-0301, at 150 USD an hour over a 168h cycle. It stands as computed: 45m a week matches about 1.5 send-backs a week on `scripts/test.sh` at about 30m each.
