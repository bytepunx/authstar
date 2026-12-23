---
id: S-0148
type: story
nature: remediation
title: Listings of clients and sub-projects are one entry per line and the merge drivers settle two stories that each add one
status: backlog
owner: alex
created: 2026-12-23T03:28:53Z
updated: 2026-12-23T03:47:40Z
transitions: []
tags: [scripts, clients, git]
topics: [documentation, git, testing]
touches: [docs/contributors/index.md, scripts/README.md, design/system/overview.md, clients/README.md, ".gitattributes", scripts/install-merge-drivers.sh, scripts/merge-sibling-additions.sh, scripts/merge-sibling-additions.test.sh, scripts/merge-drivers.test.sh, system-flow.yaml]
after: [S-0147]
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
      seconds: 389
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 84
          output: 29854
          cache_read: 5397162
          cache_write: 153881
          cost: 2.9079
    - kind: orchestrator
      seconds: 125
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 41
          output: 324
          cache_read: 1334172
          cache_write: 234780
          cost: 1.7279
cost_of_delay:
  inputs:
    time_lost_per_cycle: 20m
    by: orchestrator
    at: 2026-12-23T03:45:40Z
  value: 50
  by: planner-S-0148
  at: 2026-12-23T03:45:50Z
forecast:
  duration: 50m
  delivery: 2026-12-24T01:14:00Z
  basis: "Its own forecast of 50m; 6th in the pull order with an in-progress limit of 2, behind S-0123, S-0126, S-0136, S-0110, S-0128, S-0129, S-0146 and S-0147."
  by: flai
  at: 2026-12-23T03:44:32Z
finalized:
  by: orchestrator
  at: 2026-12-23T03:47:40Z
---
# S-0148 Listings of clients and sub-projects are one entry per line and the merge drivers settle two stories that each add one

## Goal

Where a document or a manifest lists every client or sub-project, it lists one per line, and the merge drivers settle two stories that each add one, so neither is sent back for adding its own entry beside another's.

The `authstar-sibling` driver keeps both sides' lines added at one place, but only in the seven files `.gitattributes` names, and only when the additions are whole lines. S-0134 and S-0136 still stopped on `docs/contributors/index.md` and `scripts/README.md`, which the driver covers, because both stories extended the same sentence ("…in Go, Python and Java…") or table row. `system-flow.yaml`, where every client story adds a sub-project and a tier, has no driver at all ([I-0125](../../../design/issues/I-0125-client-stories-that-each-add-a-language-to-ci-yml-scripts-test-sh-system-flow.md), TH-0293, TH-0294). `scripts/README.md` stopped 7 of the 36 rebase send-backs since 2026-11-15, and `system-flow.yaml` 4.

## Acceptance criteria
- [ ] Every sentence or table cell in `docs/`, `scripts/README.md`, `clients/README.md`, and `design/system/overview.md` that names each client or language in turn becomes a list or table with one entry per line, so a new client adds a line and edits none.
- [ ] Two stories that each add a sub-project, and its tier, to `system-flow.yaml` rebase onto each other with no conflict, through `authstar-sibling` or a driver made for that file, and `flai check --strict` passes on the result. If that cannot be done safely in a file flai owns, the Notes say why and the story raises it with flai instead.
- [ ] `scripts/merge-drivers.test.sh` replays two branches that each add a client the way the E-0008 stories did: one entry in each listing and one sub-project in `system-flow.yaml`. They merge clean, and every entry from both is kept.
- [ ] `scripts/README.md` says which files the drivers cover and how to keep a new listing mergeable.

## Tasks
- T-0610 Each listing of clients or languages in the docs, scripts/README.md, clients/README.md, and the system overview is one entry per line
- T-0611 system-flow.yaml merges two stories' added sub-projects and tiers through authstar-sibling, and flai check --strict passes on the result
- T-0612 scripts/merge-drivers.test.sh replays two branches that each add a client to every listing and to system-flow.yaml, and they merge clean with every entry kept
- T-0613 scripts/README.md says which files the merge drivers cover and how to keep a new listing mergeable

## Notes

Found in the rebase analysis of 2026-12-22. Waits for S-0147 (after): S-0146 and S-0147 rewrite `docs/contributors/index.md` and `scripts/README.md`, whose listings this story then makes one entry per line.

### Planning

Drafted by planner-S-0148. The plan's thread is TH-0304.

`after`: S-0147 stays, as the operator declared it. This story reads S-0147's output: the CI paragraph of `docs/contributors/index.md` as S-0147's T-0609 rewrites it. Through S-0147 it also reads S-0146's output: the tier section of that guide and of `scripts/README.md`, and the shape of `system-flow.yaml`'s tiers, each naming its own `scripts/tiers/` script, which T-0612's replay copies. S-0146 needs no `after` of its own, since S-0147 already waits for it.

Touches, and where each came from:

- `docs/contributors/index.md`, `scripts/README.md`, `design/system/overview.md`, `clients/README.md`: from criterion 1 (T-0610). A search of main found client listings in one cell or sentence in the first three. `clients/README.md` lists one client per line already, but the criterion names it, so T-0610 checks it. `scripts/README.md` is also criterion 4's (T-0613).
- `.gitattributes`: from criterion 2 and the layout. It gives `system-flow.yaml` the `authstar-sibling` driver (T-0611).
- `scripts/merge-sibling-additions.sh`, `scripts/merge-sibling-additions.test.sh`, `scripts/install-merge-drivers.sh`: from criterion 2 and the layout. They are the driver, its test of a YAML case, and the comment that says what the driver is for (T-0611).
- `scripts/merge-drivers.test.sh`: declared by criterion 3 (T-0612).
- `system-flow.yaml`: from criterion 2. The story itself does not change it unless T-0611 adds a driver script. That script's paths then join the `scripts` tier with `flai manifest set` (D-0139).

`flai touches suggest` from those paths left these out:

- `scripts/test.sh` (23%): S-0146's, which makes each tier a script of its own.
- `.github/workflows/ci.yml` (7%): S-0147's.
- `integration/README.md` (13%): it names no client.
- `design/tech/tech-stack.md` (10%), `docs/developers/index.md` (7%), and `docs/operators/index.md` (5%): each gives a client a section of its own, which `authstar-sibling` already settles. None names three clients on one line. T-0610 searches all of `docs/` again, and adds any file it changes to its touches.
- `system-flow.lock.yaml` (4%): flai's. It records the template's files, not the sub-projects, so a client story does not change it.

Assumptions:

- A client story appends its sub-project at the end of `projects:` and its tier after the last client tier. `flai subproject add` and the E-0008 stories did so, which makes both whole-line additions at one place that `authstar-sibling` settles.
- flai's rebase jobs and trial merges honour `.gitattributes` drivers, as `scripts/merge-drivers.test.sh` shows for `git merge-tree` today.
- A line both stories change, such as the `scripts` tier's single `paths` line, still conflicts, and is out of scope. S-0128 and S-0146 reshape that tier.

Figures:

- Forecast: `flai forecast` gave 36m from size 14 (4 criteria, 10 touches). Raised to 50m: T-0611 must prove a line merge safe in a file flai owns, with `flai check --strict` in a scratch repository, and T-0612's replay grows to five listings and the manifest. flai has since set the delivery from the 50m and the pull order.
- Cost of delay: 50 USD a week, as `flai cod` computes it from `time_lost_per_cycle` 20m, which the orchestrator set on TH-0304, at 150 USD an hour over a 168h cycle. It stands as computed. `system-flow.yaml` stopped about 0.7 send-backs a week at about 30m each. The listings' conflicts on `scripts/README.md` and the contributors guide are left out, since S-0146 and S-0147 also cut those.
