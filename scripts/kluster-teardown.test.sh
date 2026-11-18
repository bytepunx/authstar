#!/usr/bin/env sh
# Reproduces I-0024 without a cluster: a passing teardown's own log is deleted
# by flai with the namespace's state, so what it removed must survive in the
# report scripts/kluster-teardown.sh keeps. Runs the teardown in dry run for a
# story namespace, removes the state and log folders as flai does after a
# passing teardown, and checks the report still names the namespace, each of
# the five steps, and the outcome. Checks too that the default namespace and an
# empty prefix are refused, and that the refusal writes no passing report.
#   kluster-teardown.test.sh
# KLUSTER_TEARDOWN_SCRIPT runs another copy of the teardown, such as main's, to
# show the test fails without the report. Needs node and bash, not node_modules.
set -eu
cd "$(dirname "$0")/.."

script="${KLUSTER_TEARDOWN_SCRIPT:-scripts/kluster-teardown.sh}"
for cmd in node bash; do
  command -v "$cmd" >/dev/null 2>&1 \
    || { echo "kluster-teardown.test.sh: $cmd is not on PATH; install it and run again" >&2; exit 2; }
done

scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT

failures=0
fail() {
  echo "kluster-teardown.test.sh: FAIL: $*" >&2
  failures=$((failures + 1))
}

# teardown <namespace> <prefix> <name> runs the teardown in dry run with its
# own state, log, and report folders under the scratch folder, keeping its
# output in <name>.out and its exit status in <name>.status.
teardown() {
  _t_dir="$scratch/$3"
  mkdir -p "$_t_dir/state" "$_t_dir/logs" "$_t_dir/reports"
  _t_status=0
  FLAI_KLUSTER_NAMESPACE="$1" FLAI_KLUSTER_PREFIX="$2" FLAI_KLUSTER_TAG=test \
    FLAI_KLUSTER_STATE="$_t_dir/state" FLAI_KLUSTER_CONTEXT=k3d-test \
    KLUSTER_TEARDOWN_REPORTS="$_t_dir/reports" KLUSTER_DRY_RUN=1 \
    sh "$script" >"$_t_dir/out" 2>&1 </dev/null || _t_status=$?
  echo "$_t_status" >"$_t_dir/status"
}

# A story namespace: the report outlives the state and logs flai removes.
teardown s-0099 s0099_ story
if [ "$(cat "$scratch/story/status")" != 0 ]; then
  fail "the dry-run teardown of s-0099 exited $(cat "$scratch/story/status"); its output:"
  sed 's/^/  /' "$scratch/story/out" >&2
fi
# flai removes the namespace's state folder and its logs once a teardown passes.
rm -rf "$scratch/story/state" "$scratch/story/logs"
report="$(find "$scratch/story/reports" -type f -name 's-0099-*.log' | head -n 1)"
if [ -z "$report" ]; then
  fail "no report s-0099-*.log in KLUSTER_TEARDOWN_REPORTS after flai removed the state and logs: what the teardown removed cannot be read (I-0024)"
else
  for want in \
    "teardown of namespace s-0099" \
    "==> rabbitmq: delete vhost and user s-0099" \
    "==> postgres: drop s0099_tower, s0099_keep, s0099_herald" \
    "==> clickhouse: drop s0099_chronicle" \
    "==> signet: remove the policies of spiffe://authstar.cluster.local/ns/s-0099/sa/*" \
    "==> signet: delete the bundles under signet namespace s-0099" \
    "DeleteConfig s-0099/" \
    "outcome: passed"; do
    grep -qF -- "$want" "$report" || fail "the report $report does not name \"$want\""
  done
  tail -n 1 "$scratch/story/out" | grep -qF "report: $report" \
    || fail "the teardown's last line does not name its report $report"
fi

# The default namespace and an empty prefix are refused, with no passing report.
teardown authstar "" default
teardown s-0099 "" noprefix
for case in default noprefix; do
  if [ "$(cat "$scratch/$case/status")" = 0 ]; then
    fail "the $case teardown was not refused"
  fi
  if grep -rqF "outcome: passed" "$scratch/$case/reports"; then
    fail "the refused $case teardown wrote a report claiming it passed"
  fi
done
grep -qF "refusing to tear down the default namespace authstar" "$scratch/default/out" \
  || fail "the default namespace's refusal does not say why"

if [ "$failures" -gt 0 ]; then
  echo "kluster-teardown.test.sh: $failures failed" >&2
  exit 1
fi
echo "kluster-teardown.test.sh: passed" >&2
