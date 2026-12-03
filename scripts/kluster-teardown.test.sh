#!/usr/bin/env sh
# Reproduces I-0024 without a cluster: a passing teardown's own log is deleted
# by flai with the namespace's state, so what it removed must survive in the
# report scripts/kluster-teardown.sh keeps. Runs the teardown in dry run for a
# story namespace, removes the state and log folders as flai does after a
# passing teardown, and checks the report still names the namespace, each of
# the five steps, and the outcome. Checks too that the default namespace and an
# empty prefix are refused, and that the refusal writes no passing report.
# Then runs it for real against fake helm, kubectl, signet, node, and npm first
# on PATH, which log each call: a namespace with the chart's release installed
# has it uninstalled before the RabbitMQ step, one without has none, a helm
# status that fails for another reason fails the teardown, and the default
# namespace is refused before any helm call.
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
    "==> helm: uninstall release authstar in s-0099" \
    "helm: dry run: release authstar is not looked up" \
    "+ helm --kube-context k3d-test uninstall authstar --namespace s-0099 --wait --timeout 5m" \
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

# The fakes: one script under every name, logging "<name> <args>" a line to
# FAKE_LOG. helm status answers by FAKE_HELM_RELEASE: present passes, absent
# says the release is not found, broken says the cluster is unreachable.
mkdir -p "$scratch/bin"
cat >"$scratch/bin/fake" <<'FAKE'
#!/usr/bin/env sh
name="${0##*/}"
printf '%s %s\n' "$name" "$*" >>"$FAKE_LOG"
case "$name $*" in
  "helm --kube-context "*" status "*)
    case "$FAKE_HELM_RELEASE" in
      present) echo "NAME: authstar"; exit 0 ;;
      absent) echo "Error: release: not found" >&2; exit 1 ;;
      *) echo "Error: Kubernetes cluster unreachable: connection refused" >&2; exit 1 ;;
    esac ;;
  "kubectl "*"create token"*) echo fake-token ;;
esac
exit 0
FAKE
chmod +x "$scratch/bin/fake"
for name in helm kubectl signet node npm; do
  ln -s fake "$scratch/bin/$name"
done

# live <namespace> <prefix> <release> <name> runs the teardown, not in dry run,
# against the fakes, keeping its output, status, and the fakes' calls.
live() {
  _l_dir="$scratch/$4"
  mkdir -p "$_l_dir/state" "$_l_dir/reports"
  : >"$_l_dir/calls"
  _l_status=0
  PATH="$scratch/bin:$PATH" FAKE_LOG="$_l_dir/calls" FAKE_HELM_RELEASE="$3" \
    FLAI_KLUSTER_NAMESPACE="$1" FLAI_KLUSTER_PREFIX="$2" FLAI_KLUSTER_TAG=test \
    FLAI_KLUSTER_STATE="$_l_dir/state" FLAI_KLUSTER_CONTEXT=k3d-test \
    KUBECONFIG="$_l_dir/kubeconfig" KLUSTER_TEARDOWN_REPORTS="$_l_dir/reports" \
    KLUSTER_DRY_RUN= sh "$script" >"$_l_dir/out" 2>&1 </dev/null || _l_status=$?
  echo "$_l_status" >"$_l_dir/status"
}

# line_of <file> <fixed string> prints the number of the first line holding it, or nothing.
line_of() {
  grep -nF -- "$2" "$1" | head -n 1 | cut -d: -f1
}

# The release installed: uninstalled, and before the RabbitMQ step.
live s-0099 s0099_ present installed
calls="$scratch/installed/calls"
if [ "$(cat "$scratch/installed/status")" != 0 ]; then
  fail "the teardown of s-0099 with its release installed exited $(cat "$scratch/installed/status"); its output:"
  sed 's/^/  /' "$scratch/installed/out" >&2
fi
uninstall="$(line_of "$calls" "helm --kube-context k3d-test uninstall authstar --namespace s-0099 --wait --timeout 5m")"
rabbit="$(line_of "$calls" "delete_vhost")"
if [ -z "$uninstall" ]; then
  fail "with the release installed, the teardown did not run helm uninstall authstar --namespace s-0099"
elif [ -z "$rabbit" ] || [ "$uninstall" -gt "$rabbit" ]; then
  fail "helm uninstall ran at call $uninstall, not before the RabbitMQ step's (call ${rabbit:-none})"
fi
grep -qF "helm: release authstar in s-0099 was present, uninstalled" "$scratch/installed/out" \
  || fail "the teardown does not log that the release was present and uninstalled"

# No release: nothing uninstalled, logged absent, and the teardown goes on.
live s-0099 s0099_ absent none
if [ "$(cat "$scratch/none/status")" != 0 ]; then
  fail "the teardown of s-0099 with no release exited $(cat "$scratch/none/status"); its output:"
  sed 's/^/  /' "$scratch/none/out" >&2
fi
grep -qF "helm --kube-context k3d-test status authstar --namespace s-0099" "$scratch/none/calls" \
  || fail "with no release, the teardown did not look the release up with helm status"
if grep -qF "uninstall" "$scratch/none/calls"; then
  fail "with no release, the teardown ran helm uninstall"
fi
grep -qF "helm: release authstar in s-0099 absent" "$scratch/none/out" \
  || fail "with no release, the teardown does not log it absent"
grep -qF "delete_vhost" "$scratch/none/calls" \
  || fail "with no release, the teardown did not go on to the RabbitMQ step"

# helm status failing for another reason fails the teardown at its step, naming helm's error.
live s-0099 s0099_ broken broken
[ "$(cat "$scratch/broken/status")" != 0 ] \
  || fail "the teardown passed though helm status failed with the cluster unreachable"
grep -qF "Kubernetes cluster unreachable" "$scratch/broken/out" \
  || fail "the failed helm status's error is not in the teardown's output"
if grep -qF "delete_vhost" "$scratch/broken/calls"; then
  fail "the teardown went on to the RabbitMQ step after helm status failed"
fi

# The default namespace: refused before any helm call, its release left alone.
live authstar "" present default-live
[ "$(cat "$scratch/default-live/status")" != 0 ] \
  || fail "the default namespace's teardown was not refused"
if grep -q '^helm ' "$scratch/default-live/calls"; then
  fail "the default namespace's teardown called helm: $(grep '^helm ' "$scratch/default-live/calls" | head -n 1)"
fi

if [ "$failures" -gt 0 ]; then
  echo "kluster-teardown.test.sh: $failures failed" >&2
  exit 1
fi
echo "kluster-teardown.test.sh: passed" >&2
