#!/usr/bin/env sh
# Behavior test for check-integration-tiers.sh against manifests written to a temporary directory.
# A manifest without tower-integration is I-0055 as it stood: tower's integration specs ran in no tier.
# Needs node and awk only; no node_modules, no Docker.
set -eu
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT INT TERM
failed=0

# Writes the repository's manifest without the tiers named in $2 (space-separated) to $1.
without_tiers() {
  out="$1"; names="$2"
  awk -v names=" $names " '
    /^  - name: / { skip = index(names, " " $3 " ") > 0 }
    /^[^ ]/ { skip = 0 }
    !skip { print }
  ' system-flow.yaml > "$out"
}

# case <description> <manifest> <expected exit> [name that stderr must hold]...
case_() {
  desc="$1"; manifest="$2"; want="$3"; shift 3
  set +e
  sh scripts/check-integration-tiers.sh "$manifest" >"$tmp/out" 2>"$tmp/err"
  got=$?
  set -e
  ok=1
  [ "$got" -eq "$want" ] || ok=0
  for name in "$@"; do
    grep -q "check-integration-tiers.sh: $name has a test:integration script" "$tmp/err" || ok=0
  done
  if [ "$ok" -eq 1 ]; then
    echo "ok: $desc"
  else
    echo "FAIL: $desc (exit $got, want $want)" >&2
    sed 's/^/  /' "$tmp/err" >&2
    failed=1
  fi
}

without_tiers "$tmp/no-tower.yaml" "tower-integration"
case_ "a manifest without tower-integration fails naming tower (I-0055)" "$tmp/no-tower.yaml" 1 tower
if grep -q "check-integration-tiers.sh: keep has" "$tmp/err"; then
  echo "FAIL: a manifest without tower-integration names keep, whose tier it keeps" >&2
  failed=1
fi

without_tiers "$tmp/none.yaml" "chronicle-integration herald-integration keep-integration lookout-integration tower-integration"
case_ "a manifest with no integration tier names all five testcontainers services" "$tmp/none.yaml" 1 chronicle herald keep lookout tower

case_ "the repository's manifest passes" system-flow.yaml 0

exit "$failed"
