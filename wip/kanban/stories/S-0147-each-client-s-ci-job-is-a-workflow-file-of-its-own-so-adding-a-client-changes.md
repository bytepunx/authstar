---
id: S-0147
type: story
nature: remediation
title: Each client's CI job is a workflow file of its own, so adding a client changes no line of ci.yml
status: backlog
owner: alex
created: 2026-12-23T03:28:53Z
updated: 2026-12-23T03:29:51Z
transitions: []
tags: []
after: [S-0146]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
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

## Notes

Found in the rebase analysis of 2026-12-22. Waits for S-0146 (after): each new workflow's `paths` names the per-project tier script S-0146 makes, and both change `docs/contributors/index.md`.
