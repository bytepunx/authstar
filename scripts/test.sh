#!/usr/bin/env sh
# Behavior tests: fast, no external dependencies. Run on every iteration (`make test`).
# Each npm project's own `npm test` is its behavior and e2e tiers; portcullis runs cargo test;
# `scripts` runs the shell scripts' own tests, which need no node_modules and no Docker.
# Usage: scripts/test.sh [project...]
#   With no argument, every project, `scripts` first. With arguments, only those: each
#   a path in NODE_PROJECTS (scripts/lib-projects.sh), `portcullis`, or `scripts`, as
#   the manifest's per-project test tiers call it.
set -eu
cd "$(dirname "$0")/.."
. scripts/lib-projects.sh
sh scripts/check-e2e-tiers.sh

known="scripts $NODE_PROJECTS portcullis"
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
  elif [ "$p" = portcullis ]; then
    run_in portcullis cargo test --workspace
    run_in portcullis cargo clippy --workspace --all-targets -- -D warnings
  else
    [ -d "$p/node_modules" ] || { echo "test.sh: $p has no node_modules; run make install" >&2; exit 2; }
    run_in "$p" npm test
  fi
done
