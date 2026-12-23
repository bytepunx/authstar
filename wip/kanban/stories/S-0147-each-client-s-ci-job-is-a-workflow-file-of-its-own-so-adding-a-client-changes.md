---
id: S-0147
type: story
nature: remediation
title: Each client's CI job is a workflow file of its own, so adding a client changes no line of ci.yml
status: backlog
owner: alex
created: 2026-12-23T03:28:53Z
updated: 2026-12-23T03:40:50Z
transitions: []
tags: [ci, clients]
topics: [ci, documentation]
touches: [".github/workflows/ci.yml", ".github/workflows/ci-rust.yml", ".github/workflows/ci-go.yml", ".github/workflows/ci-elixir.yml", ".github/workflows/ci-python.yml", ".github/workflows/ci-java.yml", ".github/workflows/ci-dotnet.yml", ".github/workflows/ci-ruby.yml", docs/contributors/index.md, design/tech/tech-stack.md, ".github/workflows/publish-rust.yml"]
after: [S-0146]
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
      seconds: 266
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 58
          output: 24814
          cache_read: 3144945
          cache_write: 124651
          cost: 2.1227
    - kind: orchestrator
      seconds: 129
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 45
          output: 317
          cache_read: 1639790
          cache_write: 245372
          cost: 2.0759
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: orchestrator
    at: 2026-12-23T03:39:02Z
  value: 37.5
  by: planner-S-0147
  at: 2026-12-23T03:39:56Z
forecast:
  duration: 41m
  delivery: 2026-12-23T18:54:00Z
  basis: "flai forecast's 41m from size 16 (5 criteria, 11 touches) at 153 s a unit over 36 done remediation stories, kept: the jobs move verbatim and no test tier selects .github/workflows, so the time is the move, the docs, actionlint in a scratch install, and the close-out."
  by: planner-S-0147
  at: 2026-12-23T03:38:12Z
finalized:
  by: orchestrator
  at: 2026-12-23T03:40:50Z
---
# S-0147 Each client's CI job is a workflow file of its own, so adding a client changes no line of ci.yml

## Goal

Each client's CI job lives in a workflow file of its own, as each client's publish job already does, so a story that adds or changes one client's CI changes no line that another client's story changes.

`.github/workflows/ci.yml` holds the `changes` job's paths filters and one job per client (`rust-client`, `go-client`, `elixir-client`, `python-client`, `java-client`, `dotnet-client`). Every client story added its filter and its job at the same place, so S-0134 and S-0136 were each sent back from validate on it (TH-0293, TH-0294, [I-0125](../../../design/issues/I-0125-client-stories-that-each-add-a-language-to-ci-yml-scripts-test-sh-system-flow.md)). The thirteen `publish-*.yml` files, one per client, never conflicted.

## Acceptance criteria
- [ ] Each client's test job is a workflow file of its own, `ci-<client>.yml`, triggered on its own `paths` (the client's folder, the conformance vectors, and its tier script), and running what its job in `ci.yml` runs today on the same versions.
- [ ] `ci.yml` keeps the jobs that are not one client's (`node`, `rust`, and what they share) and has no per-client filter or job left. A new client adds a file and changes no line of `ci.yml`.
- [ ] Every job that runs on main today still runs on the same changes; the story's Notes list each job before and after. If branch protection names a job as a required check, the Notes say which and the operator is told of any name that changes before acceptance.
- [ ] The `publish` job, or whatever gates a release on CI, still waits for every client's tests.
- [ ] `docs/contributors/index.md` says how to add a client's CI, and `design/tech/` records the change if it names the CI layout.

## Tasks
- T-0608 Each client's CI job moves from ci.yml to a workflow of its own, ci-<client>.yml, triggered on its own paths
- T-0609 The contributors guide says how to add a client's CI as one new workflow file, and the docs that name a client's CI job name its file

## Notes

Found in the rebase analysis of 2026-12-22. Waits for S-0146 (after): each new workflow's `paths` names the per-project tier script S-0146 makes, and both change `docs/contributors/index.md`.

### Planning

Drafted by planner-S-0147. The plan's thread is TH-0303, where the orchestrator approved it.

`after`: S-0146 stays. This story reads its output: each `ci-<client>.yml` names in `paths` the tier script S-0146 writes, `scripts/tiers/clients-<client>.sh`, and T-0609 follows the shape S-0146 gives the contributors guide's tier section.

Touches, and where each came from:

- `.github/workflows/ci.yml`: declared by the title and criteria 1, 2, and 4.
- `.github/workflows/ci-rust.yml`, `ci-go.yml`, `ci-elixir.yml`, `ci-python.yml`, `ci-java.yml`, `ci-dotnet.yml`: from criterion 1 and the layout, one new file per client job in `ci.yml` today, named after the client folder as the `publish-<client>.yml` files are.
- `.github/workflows/ci-ruby.yml`: from the layout. S-0136, in progress, adds a `ruby-client` job to `ci.yml`; if it lands before this story starts, T-0608 moves it too.
- `docs/contributors/index.md`: declared by criterion 5. Its CI paragraph lists each client's job in one sentence.
- `design/tech/tech-stack.md`: from criterion 5. Its client sections name "CI's `<client>-client` job".
- `.github/workflows/publish-rust.yml`: from a search of the workflows. Its comment names "ci.yml's rust-client job".

`flai touches suggest` from `ci.yml` and the contributors guide found `system-flow.yaml`, `scripts/README.md`, and `scripts/test.sh` at about 50%, from the client stories that changed all of them together. Left out:

- `system-flow.yaml`: no tier's `paths` names `.github/workflows`, and the tiers' `paths` are S-0146's.
- `scripts/test.sh`, `scripts/README.md`, `scripts/tiers/`: S-0146's. Their comments saying "CI's `<client>-client` job adds the latest" stay true, since each job keeps its id.
- The other `publish-*.yml` files: they say "CI's `<client>-client` job", which stays true. The npm ones' "ci.yml's own `npm run build`" is about the `node` matrix, which stays in `ci.yml`.
- `.gitattributes` and the merge drivers: S-0148's.

Assumptions:

- Each job keeps its id, so its check keeps its name. `main` has no branch protection and no ruleset (read with `gh api` on 2026-12-23), so no required check is renamed either way.
- `publish` keeps `needs: [changes, node, rust]`. It builds service images and has never waited for a client's tests. Each client releases from its own tag-triggered `publish-<client>.yml`, which does not read `ci.yml`, so criterion 4 holds with nothing to add.
- `clients/typescript` stays in the `node` matrix, which criterion 2 keeps: it is an npm workspace tested by `npm test` like the services.

Figures:

- Forecast: `flai forecast` gave 41m from size 16 (5 criteria, 11 touches). Kept: the jobs move verbatim, no test tier selects `.github/workflows`, so the work is the move, the docs, actionlint in a scratch install, and the close-out.
- Cost of delay: 37.50 USD a week, as `flai cod` computes it from `time_lost_per_cycle` 15m, which the orchestrator set on TH-0303, at 150 USD an hour over a 168h cycle. It stands as computed: `ci.yml` was in about 0.5 rebase conflicts a week over 5 weeks, at about 30m each.
