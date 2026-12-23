---
id: T-0608
type: task
nature: remediation
title: "Each client's CI job moves from ci.yml to a workflow of its own, ci-<client>.yml, triggered on its own paths"
status: backlog
parent: S-0147
owner: bytepunx
created: 2026-12-23T03:37:25Z
updated: 2026-12-23T03:37:25Z
transitions: []
stream: S-0147
tags: [ci, clients]
touches: [".github/workflows/ci.yml", ".github/workflows/ci-rust.yml", ".github/workflows/ci-go.yml", ".github/workflows/ci-elixir.yml", ".github/workflows/ci-python.yml", ".github/workflows/ci-java.yml", ".github/workflows/ci-dotnet.yml", ".github/workflows/ci-ruby.yml"]
---
# T-0608 Each client's CI job moves from ci.yml to a workflow of its own, ci-<client>.yml, triggered on its own paths

## Work

Move each per-client job out of `.github/workflows/ci.yml` into a workflow file of its own, `.github/workflows/ci-<client>.yml`: `rust-client` to `ci-rust.yml`, `go-client` to `ci-go.yml`, `elixir-client` to `ci-elixir.yml`, `python-client` to `ci-python.yml`, `java-client` to `ci-java.yml`, `dotnet-client` to `ci-dotnet.yml`, and, when S-0136 has landed by the time this story starts, `ruby-client` to `ci-ruby.yml`. Name the files after the client folder, as the `publish-<client>.yml` files are.

Each new workflow:

- keeps the job's id, so its check is still named `rust-client` and the like, and its steps, matrix, container, env, and versions as they are in `ci.yml` today, comments included;
- runs on `push` to `main` and on `pull_request`, each with `paths` naming what the job's filter in the `changes` job names today (the client's folder and `clients/conformance/**`; for Rust also portcullis's `jwt/internal.rs` and `keys.rs`), plus the client's tier script that S-0146 makes, `scripts/tiers/clients-<client>.sh`, and the workflow file itself;
- has no `needs: changes` and no `if:` on the filter's output, since its own `paths` gate it.

Then remove from `ci.yml` the `clients` paths-filter step, the six `*_client` outputs of the `changes` job, and the six client jobs, keeping `changes` with its `filter` step and `services` output, `node`, `rust`, and `publish` as they are. `publish` keeps `needs: [changes, node, rust]`: it builds service images and has never waited for a client's tests, and each client's release is its tag-triggered `publish-<client>.yml`.

In the story's `## Notes`, under a heading of their own, list each CI job before and after: its workflow file, its check name, and the paths that start it; and say that `main` has no branch protection and no ruleset, so no required check is renamed (the planner read `gh api` on 2026-12-23: branch not protected, rulesets empty).

Parse each changed workflow as YAML, and lint them with actionlint if it can be run, in a scratch install or its Docker image, as `tooling.md` says.

This task waits for no other: it is the story's first layer.

## Done when

- `.github/workflows/ci.yml` names no client folder but `clients/typescript` in the `node` matrix, and has no per-client filter, output, or job.
- Each client folder with a test job today has its `ci-<client>.yml`, with the same steps and versions as before and `paths` as above.
- Every changed workflow parses, and actionlint passes on it or the Notes say why it could not run.
- The story's Notes hold the before and after list of jobs, and the line on branch protection.

## Notes

Drafted by planner-S-0147.
