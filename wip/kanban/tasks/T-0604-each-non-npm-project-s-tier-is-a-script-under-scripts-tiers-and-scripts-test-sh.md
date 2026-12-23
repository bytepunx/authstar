---
id: T-0604
type: task
nature: remediation
title: Each non-npm project's tier is a script under scripts/tiers, and scripts/test.sh finds and runs them without a list
status: backlog
parent: S-0146
owner: bytepunx
created: 2026-12-23T03:31:51Z
updated: 2026-12-23T03:31:51Z
transitions: []
stream: S-0146
tags: [scripts, testing]
touches: [scripts/test.sh, scripts/lib-projects.sh, scripts/tiers/harness.sh, scripts/tiers/scripts.sh, scripts/tiers/portcullis.sh, scripts/tiers/clients-rust.sh, scripts/tiers/clients-go.sh, scripts/tiers/clients-elixir.sh, scripts/tiers/clients-python.sh, scripts/tiers/clients-java.sh, scripts/tiers/clients-dotnet.sh, scripts/ensure-node-modules.test.sh]
---
# T-0604 Each non-npm project's tier is a script under scripts/tiers, and scripts/test.sh finds and runs them without a list

## Work

Waits for nothing: it is the first layer.

- Move each per-project branch of `scripts/test.sh`'s `elif` chain into a POSIX `sh` script of its own under `scripts/tiers/`, named after the project's path with `/` as `-`: `harness.sh`, `scripts.sh`, `portcullis.sh`, `clients-rust.sh`, `clients-go.sh`, `clients-elixir.sh`, `clients-python.sh`, `clients-java.sh`, and `clients-dotnet.sh`. Each carries the commands its branch runs, word for word, and the comment that explains them, including its part of today's header comment. Each runs from the repository root under `set -eu` and sources `scripts/lib-projects.sh` when it uses `run_in`.
- If another story has added a branch by the time this one starts, such as `clients/ruby` from S-0136, move it the same way. If S-0128 has landed, `scripts.sh` carries its discovery of the script tests; if not, it carries today's fixed list.
- Rewrite `scripts/test.sh` so it lists no project but through `NODE_PROJECTS`: the known projects are `harness`, `scripts`, then `NODE_PROJECTS`, then each other script under `scripts/tiers/` in sorted order. With no argument it runs them all in that order; with arguments, only those. An unknown name exits 2 naming the known projects, as today. A name in `NODE_PROJECTS` runs `ensure_node_modules` and `npm test`, as today. A missing `scripts/tiers/` folder is no error, so `scripts/ensure-node-modules.test.sh`'s temporary root still works; change that test only if it must copy the folder.
- Keep the four checks `scripts/test.sh` runs before any tier as they are. Its header comment says how a tier is found and points at `scripts/tiers/`, naming no language.
- Put any helper the lookup needs, such as mapping a project to its tier script, in `scripts/lib-projects.sh`.

## Done when

- `scripts/test.sh <project>` runs the same commands as before for every project, and `scripts/test.sh` with no argument runs every project, `harness` and `scripts` first: no tier gains or loses a step.
- `scripts/test.sh nosuch` exits 2 and names every known project.
- `scripts/test.sh` names no project outside `NODE_PROJECTS`, and holds no per-project comment.
- `sh -n` and `shellcheck` pass on every changed script, and `scripts/ensure-node-modules.test.sh` passes.

## Notes

Drafted by planner-S-0146. The folder and the file names are the plan's assumption; the story's agent may choose others and say why in `## Decisions`.
