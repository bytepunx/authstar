#!/usr/bin/env sh
# Reproduces I-0006 without a cluster: builds fixture folders of harness config
# and chart values in a scratch folder, and checks that
# check-harness-tower-urls.sh fails on an http:// tower URL, naming the file and
# line, in a bundle value and in a values file's extraEnv value, given as a
# folder or as a file; passes over https, a comment, a trailing comment, the
# browser's localhost URL, and another service's http URL; refuses a path that
# does not exist; and passes on the real tree.
#   check-harness-tower-urls.test.sh
# CHECK_HARNESS_TOWER_URLS_SCRIPT runs another copy of the check. Needs no
# node_modules, no Docker, and no cluster.
set -eu
cd "$(dirname "$0")/.."

script="${CHECK_HARNESS_TOWER_URLS_SCRIPT:-scripts/check-harness-tower-urls.sh}"

scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT

failures=0
fail() {
  echo "check-harness-tower-urls.test.sh: FAIL: $*" >&2
  failures=$((failures + 1))
}

# check <name> <folder>... runs the check on the folders, keeping its output in
# <name>.out and its exit status in <name>.status under the scratch folder.
check() {
  _c_name="$1"
  shift
  _c_status=0
  sh "$script" "$@" >"$scratch/$_c_name.out" 2>&1 </dev/null || _c_status=$?
  echo "$_c_status" >"$scratch/$_c_name.status"
}

# expect_status <name> <status> fails unless the run exited with that status.
expect_status() {
  if [ "$(cat "$scratch/$1.status")" != "$2" ]; then
    fail "$1: the check exited $(cat "$scratch/$1.status"), want $2; its output:"
    sed 's/^/  /' "$scratch/$1.out" >&2
  fi
}

# expect_output <name> <text> fails unless the run's output holds the text.
expect_output() {
  grep -qF -- "$2" "$scratch/$1.out" || {
    fail "$1: the output does not name \"$2\"; it was:"
    sed 's/^/  /' "$scratch/$1.out" >&2
  }
}

# The cause I-0006 names: herald's bundle and web's environment call tower over http.
bad="$scratch/bad"
mkdir -p "$bad/config" "$bad/values"
cat >"$bad/config/herald.yaml" <<'EOF'
# herald's bundle
towerBaseUrl: http://tower.authstar.svc.cluster.local:8080
EOF
cat >"$bad/values/kluster.yaml" <<'EOF'
web:
  extraEnv:
    - name: TOWER_BASE_URL
      value: http://tower.s-0099.svc.cluster.local:8080
    - name: PUBLIC_TOWER_BASE_URL
      value: http://localhost:8080
EOF
check bad "$bad/config" "$bad/values"
expect_status bad 1
expect_output bad "$bad/config/herald.yaml:2: http://tower.authstar.svc.cluster.local:8080"
expect_output bad "$bad/values/kluster.yaml:4: http://tower.s-0099.svc.cluster.local:8080"
if grep -qF localhost "$scratch/bad.out"; then
  fail "bad: the check named the browser's localhost URL, which is not in-cluster"
fi

# A values file given as a file, as chart/values.yaml is by default.
check bad-file "$bad/values/kluster.yaml"
expect_status bad-file 1
expect_output bad-file "$bad/values/kluster.yaml:4: http://tower.s-0099.svc.cluster.local:8080"

# What the fix leaves: https for tower, and nothing else the check should name.
good="$scratch/good"
mkdir -p "$good/config" "$good/values"
cat >"$good/config/herald.yaml" <<'EOF'
# This used to say http://tower.authstar.svc.cluster.local:8080 (I-0006).
towerBaseUrl: https://tower.authstar.svc.cluster.local:8080
EOF
cat >"$good/config/steward.yaml" <<'EOF'
towerUrl: https://tower.authstar.svc.cluster.local:8080 # was http://tower.authstar.svc.cluster.local:8080
heraldUrl: http://herald.authstar.svc.cluster.local:8080
EOF
cat >"$good/values/kluster.yaml" <<'EOF'
web:
  extraEnv:
    - name: TOWER_BASE_URL
      value: https://tower.s-0099.svc.cluster.local:8080
    - name: PUBLIC_TOWER_BASE_URL
      value: http://localhost:8080
EOF
check good "$good/config" "$good/values"
expect_status good 0

# A path that does not exist is refused, not passed.
check missing "$scratch/no-such-folder"
expect_status missing 2
expect_output missing "no-such-folder is not a folder or a file"

# The real tree: every in-cluster tower URL of the harness is https.
check tree
expect_status tree 0

if [ "$failures" -gt 0 ]; then
  echo "check-harness-tower-urls.test.sh: $failures failed" >&2
  exit 1
fi
echo "check-harness-tower-urls.test.sh: passed" >&2
