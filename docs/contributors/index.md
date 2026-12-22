---
title: Contributors guide
updated: 2026-12-22
status: active
---

# authstar for contributors

authstar is one repository holding every component. Start with [`design/system/overview.md`](../../design/system/overview.md), which maps the components and links each to the decisions and specifications that govern it.

## Where things are

| You want | Look in |
|----------|---------|
| Why a thing is the way it is | [`design/adrs/`](../../design/adrs/README.md), one decision per file, indexed in its README. Never edit an accepted one; write a new one that supersedes it. |
| What a component was specified to do | [`design/stories/<component>/`](../../design/stories/), the behaviour contracts the code was built against. |
| How the system is now | [`design/system/`](../../design/system/README.md) |
| What it is built with | [`design/tech/`](../../design/tech/README.md) |
| How agents and contributors work here | [`design/conventions/`](../../design/conventions/README.md) and the root `CLAUDE.md` |
| Open work | [`wip/kanban/board.md`](../../wip/kanban/board.md); items are created and moved with `flai` |
| A component's code | Its folder at the root: `portcullis/`, `tower/`, `keep/`, `herald/`, `lookout/`, `chronicle/`, `steward/`, `web/`, `clients/`, `chart/` |
| The full stack on a disposable cluster | [`integration/`](../../integration/README.md): the kluster deploy (`flai kluster deploy S-nnnn`), which installs the chart with `values/kluster.yaml`, placeholder secrets in `scripts/lib-secrets.sh`, and the scripted golden-path scenario |

## Running the tests

Three tiers, each run only after the cheaper one passes. The Make targets call the scripts in `scripts/`, and CI runs the same scripts.

| Command | Runs | Needs |
|---------|------|-------|
| `make install` | `npm ci` in every npm project, Playwright's chromium for steward and web, and `cargo fetch` for portcullis and `clients/rust` | Node 22 or newer, npm, cargo |
| `make test` | Every npm project's `npm test` (behavior and e2e tiers), then `cargo test` and clippy for portcullis, then `cargo fmt --check`, `cargo test`, and clippy for `clients/rust`, the Rust client crate, then `gofmt`, `go vet`, and `go test -race` for `clients/go`, the Go module, in a pinned Go image, then `mix format --check-formatted`, `mix compile --warnings-as-errors`, and `mix test` for `clients/elixir`, the Elixir library, in a pinned Elixir image, then `pytest`, `mypy --strict`, and `ruff` for `clients/python`, the Python package, in a pinned uv and Python image, then `mvn verify` for `clients/java`, the Java libraries, in a pinned Maven image, then `dotnet format --verify-no-changes` and `dotnet test` for `clients/dotnet`, the .NET packages, in a pinned .NET SDK image, then `bundle exec rake`, minitest and rubocop, for `clients/ruby`, the Ruby gem, in a pinned Ruby image | a running Docker daemon, for `clients/go`, `clients/elixir`, `clients/python`, `clients/java`, `clients/dotnet`, and `clients/ruby` only; no Go, Elixir, Python, JDK, .NET, or Ruby on the host |
| `make integration` | `npm run test:integration` in every service that has one; testcontainers start Postgres, RabbitMQ, and ClickHouse | a running Docker daemon |
| `make smoke` | The golden-path scenario in `integration/` against a disposable k3d cluster | the cluster `integration/README.md` describes |

To run one project's tests alone, give `scripts/test.sh` its folder: `scripts/test.sh chronicle`, or `scripts/test.sh portcullis` for `cargo test` and clippy, `scripts/test.sh clients/rust` for the same on the Rust client crate after `cargo fmt --check`, as CI's `rust-client` job checks it, `scripts/test.sh clients/go` for the Go module, which runs in `golang:1.26.10` through `scripts/run-in-image.sh`, `scripts/test.sh clients/elixir` for the Elixir library, which runs in `elixir:1.15.8-otp-25-alpine` the same way, `scripts/test.sh clients/python` for the Python package, which runs `uv sync --locked --all-extras`, `pytest`, `mypy --strict`, `ruff check`, and `ruff format --check` in `ghcr.io/astral-sh/uv:0.14.0-python3.11-trixie-slim` the same way, `scripts/test.sh clients/java` for the Java libraries, which run `mvn verify` in `maven:3.9.16-eclipse-temurin-17` the same way, `scripts/test.sh clients/dotnet` for the .NET packages, which run in `mcr.microsoft.com/dotnet/sdk:11.0.101` the same way, every target framework's tests on that SDK's runtime, and `scripts/test.sh clients/ruby` for the Ruby gem, which runs `bundle install` and `bundle exec rake`, its minitest tests and rubocop, in `ruby:3.3.14` the same way. It takes several, and with none it runs every project, as `make test` does. Each project's `TESTING.md` says what its tiers cover.

`flai test` and a story's close-out run only the projects whose files changed. `system-flow.yaml` declares one test tier per project, selected by its folder and running `scripts/test.sh <project>`. A change to `scripts/test.sh` or `scripts/lib-projects.sh` selects every tier, and a change outside every project's folder selects none. A project's tier installs its `node_modules` itself, as `make install` does, when it has none, as in a story's fresh worktree, or when its `package-lock.json` changed since that install, as after a sync that brought a dependency bump; `make install` beforehand is not needed. A `node_modules` the tier did not install, such as CI's own `npm ci`, is used as it is.

### Merge drivers

Client stories add a package, a section, a row, or a line at the same place in the same files, so two of them in flight conflict at a rebase on additions alone ([I-0113](../../design/issues/I-0113-acceptance-s-rebase-job-does-not-settle-two-stories-sibling-entries-added-at.md)). `make install` runs `scripts/install-merge-drivers.sh`, which sets two merge drivers in the repository's git config, shared by every worktree and by flai's rebase jobs and trial merges. `.gitattributes` names the files each settles:

| Driver | Files | Settles | Leaves to a person |
|--------|-------|---------|--------------------|
| `authstar-json` | `clients/release-please-config.json`, `clients/.release-please-manifest.json` | Keys either side added, changed, or removed, in any object, keeping main's key order and adding the other side's new keys after | A key both sides changed to different values, and a file that does not parse |
| `authstar-sibling` | `docs/operators/index.md`, `docs/developers/index.md`, `docs/contributors/index.md`, `clients/README.md`, `design/tech/tech-stack.md`, `design/system/overview.md`, `scripts/README.md` | A conflict where both sides only added lines at one place: main's lines first, then the story's, with one blank line between markdown blocks | Any conflict where a side changed or removed a line |

What a driver leaves to a person keeps git's usual conflict markers. A clone that has not run `make install` merges these files as plain text, as before; run `scripts/install-merge-drivers.sh` alone to set the drivers without installing dependencies. `scripts/merge-drivers.test.sh` replays I-0113 through a rebase.

Steward's Playwright e2e picks two free loopback ports on every run and never reuses a server it did not start, so runs in several worktrees at once do not reach each other's servers ([`steward/TESTING.md`](../../steward/TESTING.md)).

CI (`.github/workflows/ci.yml`) runs `make test`'s content as a matrix on every push and pull request, and on `main` builds and pushes the image of each service whose folder changed. Its `rust-client` job runs only when `clients/rust/` or portcullis's signing code (`jwt/internal.rs`, `keys.rs`) changed: it tests, lints, and format-checks the crate on stable, and checks the library on its `rust-version`, 1.78. Its `go-client` job runs only when `clients/go/` or `clients/conformance/` changed: it format-checks, vets, and tests the module with the race detector on its minimum Go, 1.26, and on the latest stable Go. Its `elixir-client` job runs only when `clients/elixir/` or `clients/conformance/` changed: it format-checks, compiles with warnings as errors, and tests the library in the official Elixir image on its minimum, Elixir 1.15 on OTP 25, and on the latest, Elixir 1.20 on OTP 29. Its `python-client` job runs only when `clients/python/` or `clients/conformance/` changed: it tests, type-checks in strict mode, lints, and format-checks the package on its minimum Python, 3.11, and on the latest, 3.15. Its `java-client` job runs only when `clients/java/` or `clients/conformance/` changed: it runs `mvn verify` in the official Maven image on the build's minimum, Java 17, and on the latest LTS, Java 25. Its `dotnet-client` job runs only when `clients/dotnet/` or `clients/conformance/` changed: it format-checks and tests both .NET packages once per target framework, .NET 10 and .NET 11, each in the official .NET SDK image of that version. Its `ruby-client` job runs only when `clients/ruby/` or `clients/conformance/` changed: it runs the gem's tests and rubocop on its minimum Ruby, 3.3, and on the latest, 4.0. Both Rust jobs, portcullis's `rust` and `rust-client`, lint with the latest stable clippy, so run `rustup update stable` before you lint locally ([portcullis/TESTING.md](../../portcullis/TESTING.md) says why).

## Making a change

Every change belongs to a story on the board. Pull the top ready story, work on its `story/S-nnnn` branch in the worktree `flai stream open` prints, keep the narrative in `wip/agents/` true, and move the story to review with `flai check --strict` passing. The conventions in `design/conventions/` are the rules; read them first.
