#!/usr/bin/env sh
# Shared by the test scripts: the components and how each is tested.
# Sourced, not run. Paths are relative to the repository root.

# npm projects whose `npm test` is the behavior and e2e tiers.
NODE_PROJECTS="chart/hook chronicle clients/typescript herald keep lookout steward tower web"

# npm projects whose `npm test` runs Playwright, so `make install` installs chromium for them.
PLAYWRIGHT_PROJECTS="steward web"

# npm projects with a `test:integration` script (real adapters via testcontainers; needs Docker).
INTEGRATION_PROJECTS="chronicle herald keep lookout steward tower web"

# Runs a command in a project directory, printing what it does; exits non-zero on failure.
run_in() {
  dir="$1"; shift
  echo "==> $dir: $*"
  (cd "$dir" && "$@")
}

# The file under a project's node_modules that records the lockfile it was installed from.
LOCKFILE_RECORD=.authstar-lockfile

# Prints a checksum of a project's package-lock.json, as install_project records it.
lockfile_sum() {
  cksum < "$1/package-lock.json"
}

# Installs an npm project's dependencies from its lockfile, as `make install` does: npm ci,
# check-install-scripts.sh, and Playwright's chromium for a project in PLAYWRIGHT_PROJECTS.
# Once they pass, records the lockfile's checksum in node_modules, for ensure_node_modules.
install_project() {
  p="$1"
  run_in "$p" npm ci --no-audit --no-fund
  scripts/check-install-scripts.sh "$p"
  case " $PLAYWRIGHT_PROJECTS " in
    *" $p "*) run_in "$p" npx playwright install chromium ;;
  esac
  lockfile_sum "$p" > "$p/node_modules/$LOCKFILE_RECORD"
}

# Installs an npm project before its tier runs when it has no node_modules, as a story's
# fresh worktree has none (I-0099), or when its package-lock.json changed since
# install_project recorded it, as after a sync that brought a dependency bump (D-0044).
# A node_modules with no record, such as CI's own npm ci, is trusted as it is.
ensure_node_modules() {
  p="$1"
  if [ ! -d "$p/node_modules" ]; then
    echo "==> $p: no node_modules; installing from its lockfile" >&2
    install_project "$p"
  elif [ -f "$p/node_modules/$LOCKFILE_RECORD" ] &&
    [ "$(cat "$p/node_modules/$LOCKFILE_RECORD")" != "$(lockfile_sum "$p")" ]; then
    echo "==> $p: package-lock.json changed since its install; installing again" >&2
    install_project "$p"
  fi
}
