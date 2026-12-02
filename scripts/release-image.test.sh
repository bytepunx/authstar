#!/usr/bin/env sh
# Behavior test for release-image.sh: every service's tag and the hook's map to
# their Dockerfile, context, image, version, and platforms; tags of components
# that publish no image (integration, typescript, core-v*) print nothing and exit
# 0; a malformed version or a missing tag exits 2. Each mapped Dockerfile exists.
#   release-image.test.sh
# RELEASE_IMAGE_SCRIPT runs another copy of the script. Needs no node_modules,
# no Docker, and no registry.
set -eu
cd "$(dirname "$0")/.."

script="${RELEASE_IMAGE_SCRIPT:-scripts/release-image.sh}"

scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT

failures=0
fail() {
  echo "release-image.test.sh: FAIL: $*" >&2
  failures=$((failures + 1))
}

# run <tag>... runs the script, keeping its stdout in out, its stderr in err,
# and its exit status in status under the scratch folder.
run() {
  _r_status=0
  sh "$script" "$@" >"$scratch/out" 2>"$scratch/err" </dev/null || _r_status=$?
  echo "$_r_status" >"$scratch/status"
}

# expect_map <tag> <context> <image> <version> <platforms> fails unless the
# script maps the tag to exactly those lines.
expect_map() {
  run "$1"
  printf 'component=%s\ndockerfile=%s/Dockerfile\ncontext=%s\nimage=%s\nversion=%s\nplatforms=%s\n' \
    "${1%%/*}" "$2" "$2" "$3" "$4" "$5" >"$scratch/want"
  if [ "$(cat "$scratch/status")" != 0 ] || ! cmp -s "$scratch/want" "$scratch/out"; then
    fail "$1: exited $(cat "$scratch/status"); got:"
    sed 's/^/  /' "$scratch/out" "$scratch/err" >&2
    echo "  want:" >&2
    sed 's/^/  /' "$scratch/want" >&2
  fi
  [ -f "$2/Dockerfile" ] || fail "$1: $2/Dockerfile does not exist"
}

# expect_ignored <tag> fails unless the script prints nothing and exits 0.
expect_ignored() {
  run "$1"
  if [ "$(cat "$scratch/status")" != 0 ] || [ -s "$scratch/out" ]; then
    fail "$1: want no output and exit 0, got exit $(cat "$scratch/status") and:"
    sed 's/^/  /' "$scratch/out" "$scratch/err" >&2
  fi
}

# expect_refused <want-in-stderr> <arg>... fails unless the script exits 2 with
# nothing on stdout and the text on stderr.
expect_refused() {
  _e_want="$1"
  shift
  run "$@"
  if [ "$(cat "$scratch/status")" != 2 ] || [ -s "$scratch/out" ] || ! grep -qF -- "$_e_want" "$scratch/err"; then
    fail "$*: want exit 2 naming \"$_e_want\", got exit $(cat "$scratch/status") and:"
    sed 's/^/  /' "$scratch/out" "$scratch/err" >&2
  fi
}

multi=linux/amd64,linux/arm64
for svc in chronicle herald keep lookout steward tower web; do
  expect_map "$svc/v0.2.0" "$svc" "docker.io/bytepunx/authstar-$svc" v0.2.0 "$multi"
done
expect_map portcullis/v1.4.10 portcullis docker.io/bytepunx/authstar-portcullis v1.4.10 linux/amd64
expect_map hook/v0.1.0 chart/hook docker.io/bytepunx/authstar-chart-hook v0.1.0 "$multi"
expect_map tower/v1.0.0-rc.1 tower docker.io/bytepunx/authstar-tower v1.0.0-rc.1 "$multi"

expect_ignored integration/v0.1.0
expect_ignored typescript/v0.0.2
expect_ignored core-v1.2.3
expect_ignored chart/v0.1.0

expect_refused '"tower/0.2.0"' tower/0.2.0
expect_refused '"tower/v0.2"' tower/v0.2
expect_refused '"hook/v01.0.0"' hook/v01.0.0
expect_refused '"web/v1.2.3/x"' web/v1.2.3/x
expect_refused usage
expect_refused usage ''

if [ "$failures" -gt 0 ]; then
  echo "release-image.test.sh: $failures failure(s)" >&2
  exit 1
fi
echo "release-image.test.sh: ok" >&2
