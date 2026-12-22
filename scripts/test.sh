#!/usr/bin/env sh
# Behavior tests: fast, no external dependencies. Run on every iteration (`make test`).
# Each npm project's own `npm test` is its behavior and e2e tiers, run after
# lib-projects.sh's ensure_node_modules installs the project when it has no node_modules
# or its lockfile changed since its install (I-0099); portcullis and clients/rust
# run cargo test and clippy, and clients/rust cargo fmt --check first, as CI's rust-client
# job does; clients/go runs gofmt, go vet, and go test -race in a pinned
# Go image, clients/elixir runs mix format, compile, and test in a pinned Elixir image, and
# clients/python runs pytest, mypy --strict, and ruff in a pinned uv and Python image,
# clients/java runs mvn verify in a pinned Maven image, and clients/dotnet runs dotnet format
# and dotnet test in a pinned .NET SDK image, each through scripts/run-in-image.sh, so they
# need Docker and no Go, Elixir, Python, JDK, or .NET on the host;
# `scripts` runs the shell scripts' own tests, which need no node_modules and no Docker.
# `harness` runs the integration harness's own tests, which need neither either.
# clients/ruby runs bundle exec rake, its minitest tests and rubocop, in a pinned Ruby image
# through scripts/run-in-image.sh, so it needs Docker and no Ruby on the host.
# Usage: scripts/test.sh [project...]
#   With no argument, every project, `scripts` first. With arguments, only those: each
#   a path in NODE_PROJECTS (scripts/lib-projects.sh), `portcullis`, `clients/rust`,
#   `clients/go`, `clients/elixir`, `clients/python`, `clients/java`, `clients/dotnet`, or
#   `scripts`, as the manifest's per-project test tiers call it.
#   `clients/ruby` is a known name too.
#   `harness` is a known name too, and runs first. Each of its tests runs under
#   scripts/test-bounded.sh, so one that never ends fails named instead of holding the
#   caller (I-0058). Limits in seconds: HARNESS_CONFIG_TEST_LIMIT (default 60),
#   PORT_FORWARD_TEST_LIMIT (default 120), ADMIN_GRANTS_TEST_LIMIT (default 60),
#   POSTGRES_SNAPSHOT_TEST_LIMIT (default 60).
set -eu
cd "$(dirname "$0")/.."
. scripts/lib-projects.sh
sh scripts/check-e2e-tiers.sh
sh scripts/check-type-tiers.sh
sh scripts/check-integration-tiers.sh
sh scripts/check-accepted-landed.sh

known="scripts $NODE_PROJECTS portcullis clients/rust clients/go clients/elixir clients/python clients/java clients/dotnet"
known="harness $known"
known="$known clients/ruby"
# The project list is space-separated paths with no spaces or globs, so splitting it is intended.
# shellcheck disable=SC2086
[ "$#" -gt 0 ] || set -- $known
for p in "$@"; do
  case " $known " in
    *" $p "*) ;;
    *) echo "test.sh: unknown project \"$p\"; known projects: $known" >&2; exit 2 ;;
  esac
done

for p in "$@"; do
  if [ "$p" = scripts ]; then
    echo "test.sh: scripts/test-kluster-kubeconfig.sh" >&2
    scripts/test-kluster-kubeconfig.sh
    echo "test.sh: scripts/kluster-teardown.test.sh" >&2
    scripts/kluster-teardown.test.sh
    echo "test.sh: scripts/kluster-signet-forward.test.sh" >&2
    scripts/kluster-signet-forward.test.sh
    echo "test.sh: scripts/test-kluster-build.sh" >&2
    scripts/test-kluster-build.sh
    echo "test.sh: scripts/kluster-chart-values.test.sh" >&2
    sh scripts/kluster-chart-values.test.sh
    echo "test.sh: scripts/kluster-deploy.test.sh" >&2
    sh scripts/kluster-deploy.test.sh
    echo "test.sh: scripts/check-harness-tower-urls.test.sh" >&2
    sh scripts/check-harness-tower-urls.test.sh
    echo "test.sh: scripts/check-type-tiers.test.sh" >&2
    sh scripts/check-type-tiers.test.sh
    echo "test.sh: scripts/check-integration-tiers.test.sh" >&2
    sh scripts/check-integration-tiers.test.sh
    echo "test.sh: scripts/check-accepted-landed.test.sh" >&2
    sh scripts/check-accepted-landed.test.sh
    echo "test.sh: scripts/release-image.test.sh" >&2
    sh scripts/release-image.test.sh
    echo "test.sh: scripts/chart-package.test.sh" >&2
    sh scripts/chart-package.test.sh
    echo "test.sh: scripts/aggregate-manifest.test.sh" >&2
    sh scripts/aggregate-manifest.test.sh
    echo "test.sh: scripts/test-bounded.test.sh" >&2
    sh scripts/test-bounded.test.sh
    echo "test.sh: scripts/run-in-image.test.sh" >&2
    sh scripts/run-in-image.test.sh
    echo "test.sh: scripts/merge-json.test.sh" >&2
    sh scripts/merge-json.test.sh
    echo "test.sh: scripts/merge-sibling-additions.test.sh" >&2
    sh scripts/merge-sibling-additions.test.sh
    echo "test.sh: scripts/merge-drivers.test.sh" >&2
    sh scripts/merge-drivers.test.sh
    echo "test.sh: scripts/ensure-node-modules.test.sh" >&2
    sh scripts/ensure-node-modules.test.sh
  elif [ "$p" = harness ]; then
    echo "test.sh: scripts/harness-config.test.mjs" >&2
    sh scripts/test-bounded.sh "${HARNESS_CONFIG_TEST_LIMIT:-60}" node --test scripts/harness-config.test.mjs
    echo "test.sh: scripts/golden-path-port-forward.test.sh" >&2
    sh scripts/test-bounded.sh "${PORT_FORWARD_TEST_LIMIT:-120}" bash scripts/golden-path-port-forward.test.sh
    echo "test.sh: scripts/golden-path-admin-grants.test.sh" >&2
    sh scripts/test-bounded.sh "${ADMIN_GRANTS_TEST_LIMIT:-60}" bash scripts/golden-path-admin-grants.test.sh
    echo "test.sh: scripts/golden-path-postgres-snapshot.test.sh" >&2
    sh scripts/test-bounded.sh "${POSTGRES_SNAPSHOT_TEST_LIMIT:-60}" bash scripts/golden-path-postgres-snapshot.test.sh
  elif [ "$p" = portcullis ]; then
    run_in portcullis cargo test --workspace
    run_in portcullis cargo clippy --workspace --all-targets -- -D warnings
  elif [ "$p" = clients/rust ]; then
    # CARGO_RESOLVER_INCOMPATIBLE_RUST_VERSIONS=fallback asks cargo for MSRV-aware
    # resolution: it prefers dependency versions whose rust-version meets the crate's
    # floor, 1.78, so resolving keeps most of Cargo.lock buildable on it. It cannot hold
    # simple_asn1 at 0.6.3, which declares no rust-version but needs a time that wants
    # Rust 1.88. Cargo older than 1.84 ignores it. It is set where cargo runs, not in a
    # .cargo folder, which an agent cannot edit (I-0063). install.sh and CI's rust-client
    # job set it too. The format check comes first, as the cheapest gate: CI's rust-client
    # job runs it, and without it here an unformatted crate passed the tier and failed CI.
    run_in clients/rust cargo fmt --check
    run_in clients/rust env CARGO_RESOLVER_INCOMPATIBLE_RUST_VERSIONS=fallback cargo test --all-features
    run_in clients/rust env CARGO_RESOLVER_INCOMPATIBLE_RUST_VERSIONS=fallback cargo clippy --all-targets --all-features -- -D warnings
  elif [ "$p" = clients/go ]; then
    # The image is the module's minimum Go (go.mod's go line), so the tier proves the floor;
    # CI's go-client job adds the latest. The image's GOPATH, /go, is root's, so the module
    # cache goes to the cache volume; GOCACHE is already under XDG_CACHE_HOME there.
    # -race needs cgo, which the Debian-based golang image has.
    echo "==> clients/go: gofmt, go vet, go test -race (golang:1.26.10)"
    sh scripts/run-in-image.sh -e GOPATH=/cache/go golang:1.26.10 clients/go sh -c '
      set -e
      unformatted="$(gofmt -l .)"
      if [ -n "$unformatted" ]; then echo "gofmt: not formatted, run gofmt -w:" >&2; echo "$unformatted" >&2; exit 1; fi
      go vet ./...
      go test -race ./...'
  elif [ "$p" = clients/elixir ]; then
    # The image is the library's minimum Elixir and OTP (mix.exs's elixir requirement), so
    # the tier proves the floor; CI's elixir-client job adds the latest. MIX_HOME and
    # HEX_HOME go to the cache volume, so hex, rebar, and the package cache last between
    # runs; deps and _build stay in clients/elixir, which git ignores. MIX_ENV=test for every
    # step, so the dependencies compile once.
    echo "==> clients/elixir: mix format, compile --warnings-as-errors, test (elixir:1.15.8-otp-25-alpine)"
    sh scripts/run-in-image.sh -e MIX_HOME=/cache/mix -e HEX_HOME=/cache/hex -e MIX_ENV=test \
      elixir:1.15.8-otp-25-alpine clients/elixir sh -c '
      set -e
      mix local.hex --force --if-missing
      mix local.rebar --force --if-missing
      mix deps.get
      mix format --check-formatted
      mix compile --warnings-as-errors
      mix test'
  elif [ "$p" = clients/python ]; then
    # The image is the package's minimum Python (pyproject.toml's requires-python, 3.11), so
    # the tier proves the floor; CI's python-client job adds the latest, 3.15. uv.lock pins
    # every dependency and --locked refuses a lock that pyproject.toml has outgrown. uv's
    # cache lands under XDG_CACHE_HOME (/cache/.cache) in the image's volume, so a second run
    # downloads nothing; the venv is clients/python/.venv, which git ignores. The image's own
    # Python is used, never a downloaded one.
    echo "==> clients/python: uv sync, pytest, mypy --strict, ruff (ghcr.io/astral-sh/uv:0.14.0-python3.11-trixie-slim)"
    sh scripts/run-in-image.sh -e UV_PYTHON_DOWNLOADS=never -e UV_LINK_MODE=copy \
      ghcr.io/astral-sh/uv:0.14.0-python3.11-trixie-slim clients/python sh -c '
      set -e
      uv sync --locked --all-extras
      uv run pytest -q
      uv run mypy --strict src tests
      uv run ruff check .
      uv run ruff format --check .'
  elif [ "$p" = clients/java ]; then
    # The image is the build's minimum Java (the parent pom.xml's maven.compiler.release),
    # so the tier proves the floor; CI's java-client job adds the latest LTS. HOME is the
    # cache volume, so Maven's local repository, ~/.m2, lasts between runs; each module's
    # target stays in clients/java, which git ignores.
    echo "==> clients/java: mvn verify (maven:3.9.16-eclipse-temurin-17)"
    sh scripts/run-in-image.sh maven:3.9.16-eclipse-temurin-17 clients/java \
      mvn --batch-mode --no-transfer-progress verify
  elif [ "$p" = clients/dotnet ]; then
    # The image is the newest .NET SDK, which builds every target framework in
    # Directory.Build.props; the older frameworks' tests run on its runtime by rolling
    # forward (DOTNET_ROLL_FORWARD=Major). CI's dotnet-client job adds each framework on
    # its own SDK and runtime. HOME is the cache volume, so the NuGet package cache lasts
    # between runs; bin and obj stay in clients/dotnet, which git ignores.
    echo "==> clients/dotnet: dotnet format --verify-no-changes, dotnet test (mcr.microsoft.com/dotnet/sdk:11.0.101)"
    sh scripts/run-in-image.sh -e DOTNET_CLI_TELEMETRY_OPTOUT=1 -e DOTNET_NOLOGO=1 \
      -e DOTNET_ROLL_FORWARD=Major mcr.microsoft.com/dotnet/sdk:11.0.101 clients/dotnet sh -c '
      set -e
      dotnet restore
      dotnet format --verify-no-changes --no-restore
      dotnet test --no-restore'
  elif [ "$p" = clients/ruby ]; then
    # The image is the gem's minimum Ruby (the gemspec's required_ruby_version, 3.3), so the
    # tier proves the floor; CI's ruby-client job adds the latest, 4.0. It is the full image,
    # not -slim: rubocop's dependencies build native extensions, which need a compiler.
    # Gems install under GEM_HOME and BUNDLE_PATH in the image's /cache volume, so a second
    # run downloads nothing. BUNDLE_FROZEN refuses a Gemfile.lock the Gemfile has outgrown
    # rather than rewriting it.
    echo "==> clients/ruby: bundle install, rake (minitest, rubocop) (ruby:3.3.14)"
    sh scripts/run-in-image.sh -e GEM_HOME=/cache/gem -e BUNDLE_PATH=/cache/gem -e BUNDLE_FROZEN=true \
      ruby:3.3.14 clients/ruby sh -c '
      set -e
      bundle install --quiet
      bundle exec rake'
  else
    ensure_node_modules "$p"
    run_in "$p" npm test
  fi
done
