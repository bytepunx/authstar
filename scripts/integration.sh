#!/usr/bin/env sh
# Integration tests: one service against real adapters. Run after behavior tests pass (`make integration`).
# These use testcontainers (Postgres, RabbitMQ, ClickHouse) and need a running Docker daemon.
# A project with no node_modules, or whose lockfile changed since its install, is installed
# first by lib-projects.sh's ensure_node_modules (I-0099).
# Usage: scripts/integration.sh [project...]
#   With no argument, every project in INTEGRATION_PROJECTS (scripts/lib-projects.sh), as
#   `make integration` runs it. With arguments, only those, as the manifest's
#   `<project>-integration` tiers call it; a name not in INTEGRATION_PROJECTS exits 2.
set -eu
cd "$(dirname "$0")/.."
. scripts/lib-projects.sh

known="$INTEGRATION_PROJECTS"
# The project list is space-separated paths with no spaces or globs, so splitting it is intended.
# shellcheck disable=SC2086
[ "$#" -gt 0 ] || set -- $known
for p in "$@"; do
  case " $known " in
    *" $p "*) ;;
    *) echo "integration.sh: unknown project \"$p\"; known projects: $known" >&2; exit 2 ;;
  esac
done

docker info >/dev/null 2>&1 || { echo "integration.sh: Docker is not running; the integration tier needs it" >&2; exit 2; }
for p in "$@"; do
  ensure_node_modules "$p"
  run_in "$p" npm run test:integration
done
