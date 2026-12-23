---
id: T-0609
type: task
nature: remediation
title: The contributors guide says how to add a client's CI as one new workflow file, and the docs that name a client's CI job name its file
status: backlog
parent: S-0147
owner: bytepunx
created: 2026-12-23T03:37:38Z
updated: 2026-12-23T03:37:38Z
transitions: []
stream: S-0147
tags: [ci, documentation]
touches: [docs/contributors/index.md, design/tech/tech-stack.md, ".github/workflows/publish-rust.yml"]
after: [T-0608]
---
# T-0609 The contributors guide says how to add a client's CI as one new workflow file, and the docs that name a client's CI job name its file

## Work

Describe the CI layout T-0608 makes, so that a new client adds a file and a line rather than editing a sentence that lists every client. It waits for T-0608 because it names the files, check names, and triggers that task settles.

- `docs/contributors/index.md`: rewrite the CI paragraph, which today lists each client's job and trigger in one sentence per language. Say that `ci.yml` runs the `node` matrix, portcullis's `rust` job, and the service image `publish` on `main`, and that each client's tests are `.github/workflows/ci-<client>.yml`, started by its own `paths`. Give the per-client details, when they stay, one line or table row per client, so the next client adds a row. Add how to add a client's CI: copy a `ci-<client>.yml`, set its `paths` to the client's folder, `clients/conformance/**`, its tier script under `scripts/tiers/`, and the workflow file, and change no line of `ci.yml`. Keep the note that both Rust jobs lint with the latest stable clippy. Keep to the shape S-0146 gives this guide's tier section.
- `design/tech/tech-stack.md`: where a client's section says "CI's `<client>-client` job", name its workflow, `ci-<client>.yml`, so a reader can open it.
- `.github/workflows/publish-rust.yml`: its comment says the resolver variable is set "as ci.yml's rust-client job sets it"; make it name `ci-rust.yml`.

When S-0136 has landed, do the same for the Ruby lines it added to these files and to `.github/workflows/publish-ruby.yml`, if they name `ci.yml`, and add those files to this task's touches with `flai touches`.

Run the markdown lint on the changed docs with `flai test` on their paths.

## Done when

- `docs/contributors/index.md` says how to add a client's CI as one new `ci-<client>.yml` and lists the clients' CI one line or row each, with no sentence that lists every client.
- No file in `docs/`, `design/tech/`, or `.github/workflows/` says a client's job is in `ci.yml`.
- The markdown lint passes on the changed docs.

## Notes

Drafted by planner-S-0147.
