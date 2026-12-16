#!/usr/bin/env sh
# Behavior test for scripts/kluster-deploy.sh under KLUSTER_DRY_RUN=1, which
# prints each cluster command and runs none, so it needs no cluster: for a
# story namespace and the default one, the deploy installs chart/ with
# helm upgrade --install over integration/values/kluster.yaml and the
# namespace's values, applies no service manifest but 18-ws-echo.yaml, makes
# no database itself, and makes Secrets authstar-database-admin and
# authstar-hook-signet-token without printing a password. And when the main
# manifest lacks a component this checkout's names, the deploy stops with
# exit 3 before any cluster command, naming it (I-0072). Then, reproducing
# S-0115, it runs the deploy for real against fake kubectl and helm first on
# PATH, which log each call: a kluster missing only ClickHouse stops at the
# up-front shared-services check, naming ClickHouse's pod and kubectl's error,
# with no apply, create, delete, exec, patch, or helm call and no state
# written; one with RabbitMQ, Postgres, ClickHouse, and signet all there goes
# past the check to its namespace step, where the fake stops it. Needs sh,
# node, openssl, and bash; no real helm, kubectl, or cluster.
#   kluster-deploy.test.sh [script]
# The script under test defaults to scripts/kluster-deploy.sh; give another
# path to run the cases against an older copy, which must sit in a checkout's
# scripts/ folder, as the deploy runs from its checkout's root.
# Prints one line per case and exits non-zero when any fails.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
script="${1:-$here/kluster-deploy.sh}"
[ -f "$script" ] || { echo "kluster-deploy.test.sh: no script at $script" >&2; exit 2; }

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
failed=0
fail() { echo "FAIL $case_name: $*"; failed=1; }

# Distinctive values, so a leak into the output or a rendered file is found.
pg_password=pg-secret-7f3a91
ch_password=ch-secret-2b8c44

# The checkout's own manifest is the main one for the chart cases, so they pass
# whatever the main checkout's manifest holds.
checkout_manifest="$(cd "$(dirname "$script")/.." && pwd)/system-flow.yaml"
main_manifest="$checkout_manifest"

# run <namespace> <prefix> runs a dry-run deploy into a fresh state, compared
# with $main_manifest, leaving its exit code in $code, its output in $out, and
# its state in $state.
run() {
  state="$work/$1"
  out="$work/$1.out"
  rm -rf "$state"
  set +e
  KLUSTER_DRY_RUN=1 KLUSTER_MAIN_MANIFEST="$main_manifest" \
    FLAI_KLUSTER_NAMESPACE="$1" FLAI_KLUSTER_PREFIX="$2" \
    FLAI_KLUSTER_TAG=t-0071 FLAI_KLUSTER_STATE="$state" \
    KLUSTER_PG_PASSWORD="$pg_password" KLUSTER_CH_PASSWORD="$ch_password" \
    sh "$script" > "$out" 2>&1
  code=$?
  set -e
}

# check_chart <namespace> <prefix> runs every chart-path case for one namespace.
check_chart() {
  ns="$1"
  run "$ns" "$2"

  case_name="$ns: the dry run passes"
  [ "$code" -eq 0 ] || fail "exit $code: $(tail -n 5 "$out")"
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="$ns: helm upgrade --install of chart/ with both values files in the namespace"
  want="+ helm --kube-context k3d-dry-run upgrade --install authstar chart --namespace $ns -f integration/values/kluster.yaml -f $state/chart-values.yaml --wait --timeout 15m"
  grep -qxF "$want" "$out" || fail "no line '$want'"
  [ -s "$state/chart-values.yaml" ] || fail "no chart values written to $state/chart-values.yaml"
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="$ns: no service manifest applied, 18-ws-echo.yaml applied, ServiceAccounts left to the chart"
  if grep -qE 'integration/manifests/(0|1[0-7])' "$out"; then
    fail "a manifest other than 18-ws-echo.yaml is named: $(grep -E 'integration/manifests/(0|1[0-7])' "$out" | head -n 1)"
  fi
  [ -s "$state/rendered/18-ws-echo.yaml" ] || fail "18-ws-echo.yaml was not rendered for apply"
  grep -q '^kind: ServiceAccount' "$out" && fail "a ServiceAccount is applied; the chart makes them"
  grep -q "create namespace $ns" "$state/rendered/namespace.yaml" || fail "the Namespace is not made from kubectl create namespace"
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="$ns: the services' objects not owned by the release are looked up, for removal"
  for kind in cronjob deployment service serviceaccount; do
    grep -q "get $kind -o jsonpath=.*meta\\\\.helm\\\\.sh/release-name" "$out" || fail "no ownership lookup of $kind"
  done
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="$ns: no database made by the deploy, the chart's Job makes them"
  if grep -qiE 'CREATE DATABASE|psql|clickhouse-client' "$out"; then
    fail "the deploy touches a database: $(grep -iE 'CREATE DATABASE|psql|clickhouse-client' "$out" | head -n 1)"
  fi
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="$ns: Secrets authstar-database-admin and authstar-hook-signet-token made, no value printed"
  grep -q "create secret generic authstar-database-admin --from-env-file=" "$state/database-admin.yaml" \
    || fail "authstar-database-admin is not made from an env file"
  grep -q "create secret generic authstar-hook-signet-token --from-file=token=" "$state/hook-signet-token.yaml" \
    || fail "authstar-hook-signet-token is not made from a token file"
  grep -qF "apply -f $state/database-admin.yaml" "$out" || fail "authstar-database-admin is not applied"
  grep -qF "apply -f $state/hook-signet-token.yaml" "$out" || fail "authstar-hook-signet-token is not applied"
  [ ! -e "$state/database-admin.env" ] || fail "the credentials' env file is left in the state"
  [ ! -e "$state/hook-signet-token" ] || fail "the token file is left in the state"
  for leak in "$pg_password" "$ch_password"; do
    if grep -rqF "$leak" "$out" "$state/database-admin.yaml" "$state/hook-signet-token.yaml" "$state/rendered"; then
      fail "a database password is printed or rendered"
    fi
  done
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="$ns: ConfigMap chronicle-tls-front made from integration/scripts/chronicle-tls-front.mjs"
  grep -q "create configmap chronicle-tls-front --from-file=front.mjs=integration/scripts/chronicle-tls-front.mjs" \
    "$state/rendered/chronicle-tls-front-configmap.yaml" || fail "chronicle-tls-front is not made from the script"
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="$ns: the signet bundles and grants are not pushed by the deploy"
  grep -qE 'SyncBundle|policy create|kluster-signet\.sh' "$out" && fail "the deploy pushes bundles or grants itself"
  [ "$failed" -eq 0 ] && echo "ok   $case_name"
  return 0
}

# check_component_on_main_only reproduces I-0072: the main manifest lacks the
# checkout's hook component, as main's did while S-0071 added it.
check_component_on_main_only() {
  main_manifest="$work/main-system-flow.yaml"
  awk '
    /^    - name: hook$/ { skip = 1; next }
    skip && /^      / { next }
    { skip = 0; print }
  ' "$checkout_manifest" > "$main_manifest"
  run s-0079 s_0079_

  case_name="I-0072: a component main's manifest lacks stops the deploy with exit 3"
  [ "$code" -eq 3 ] || fail "exit $code, want 3: $(tail -n 5 "$out")"
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="I-0072: the stop names the component, I-0072, and the land-on-main rule"
  grep -q 'names hook,' "$out" || fail "the component hook is not named: $(head -n 5 "$out")"
  grep -qF 'I-0072' "$out" || fail "I-0072 is not named"
  grep -qF 'on main first' "$out" || fail "the land-on-main rule is not given"
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="I-0072: no cluster command runs before the stop"
  grep -q '^+ ' "$out" && fail "a cluster command is printed: $(grep '^+ ' "$out" | head -n 1)"
  [ ! -e "$state" ] || fail "the deploy wrote its state $state"
  [ "$failed" -eq 0 ] && echo "ok   $case_name"
  main_manifest="$checkout_manifest"
  return 0
}

# The fakes for the real runs: one script under the names kubectl and helm,
# logging "<name> <args>" a line to FAKE_LOG. kubectl answers /readyz, and
# answers a read of a shared service's pod or Deployment, given as
# <namespace>/<name>, with NotFound when FAKE_MISSING names it. It refuses
# `create namespace`, so a deploy that gets past the check stops at its first
# cluster change with a marker rather than needing every later step faked.
fake_bin="$work/bin"
mkdir -p "$fake_bin"
cat > "$fake_bin/fake" <<'FAKE'
#!/usr/bin/env sh
name="${0##*/}"
printf '%s %s\n' "$name" "$*" >> "$FAKE_LOG"
[ "$name" = kubectl ] || exit 0
case " $* " in
  *" get --raw /readyz "*) exit 0 ;;
  *" create namespace "*) echo "fake: stop after the check" >&2; exit 1 ;;
esac
ns=""
kind=""
obj=""
prev=""
before=""
for arg in "$@"; do
  [ "$prev" = -n ] && ns="$arg"
  if [ "$before" = get ] && { [ "$prev" = pod ] || [ "$prev" = deployment ]; }; then
    kind="$prev"
    obj="$arg"
  fi
  before="$prev"
  prev="$arg"
done
if [ -n "$kind" ]; then
  case " $FAKE_MISSING " in
    *" $ns/$obj "*) echo "Error from server (NotFound): namespaces \"$ns\" not found" >&2; exit 1 ;;
  esac
  echo "$kind/$obj"
fi
exit 0
FAKE
chmod +x "$fake_bin/fake"
ln -s fake "$fake_bin/kubectl"
ln -s fake "$fake_bin/helm"

# live <namespace> <prefix> <missing> runs the deploy, not in dry run, against
# the fakes, with FAKE_MISSING set to <missing>, leaving its exit code in
# $code, its output in $out, its state in $state, and the fakes' calls in $calls.
live() {
  state="$work/live-$1"
  out="$work/live-$1.out"
  calls="$work/live-$1.calls"
  rm -rf "$state"
  : > "$calls"
  : > "$work/kubeconfig"
  set +e
  PATH="$fake_bin:$PATH" FAKE_LOG="$calls" FAKE_MISSING="$3" \
    KLUSTER_DRY_RUN= KLUSTER_MAIN_MANIFEST="$main_manifest" \
    FLAI_KLUSTER_NAMESPACE="$1" FLAI_KLUSTER_PREFIX="$2" \
    FLAI_KLUSTER_TAG=t-0491 FLAI_KLUSTER_STATE="$state" \
    FLAI_KLUSTER_CONTEXT=k3d-test KUBECONFIG="$work/kubeconfig" \
    sh "$script" > "$out" 2>&1 < /dev/null
  code=$?
  set -e
}

# check_shared_services reproduces S-0115: a kluster missing only ClickHouse
# stops at the up-front check, before any cluster change, naming ClickHouse;
# one with every shared service goes past it.
check_shared_services() {
  live s-0115 s_0115_ "clickhouse/clickhouse-shard0-0"

  case_name="S-0115: a kluster missing ClickHouse stops the deploy"
  [ "$code" -ne 0 ] || fail "exit 0; the deploy passed the check with ClickHouse missing"
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="S-0115: the stop names ClickHouse's pod and kubectl's error, and how to fix it"
  grep -qF "ClickHouse: pod clickhouse/clickhouse-shard0-0 could not be read" "$out" \
    || fail "ClickHouse's pod is not named: $(tail -n 5 "$out")"
  grep -qF 'Error from server (NotFound): namespaces "clickhouse" not found' "$out" \
    || fail "kubectl's own error is not in the output"
  grep -qF "bring the kluster up with its profile's shared services" "$out" \
    || fail "the fix is not given"
  for present in RabbitMQ: Postgres: signet:; do
    grep -qF "  $present " "$out" && fail "$present is named missing, though it is there"
  done
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="S-0115: no cluster change and no helm before the stop"
  if grep -E '^kubectl .* (apply|create|delete|exec|patch)( |$)' "$calls" > /dev/null; then
    fail "a cluster change ran: $(grep -E '^kubectl .* (apply|create|delete|exec|patch)( |$)' "$calls" | head -n 1)"
  fi
  grep -q '^helm ' "$calls" && fail "helm ran: $(grep '^helm ' "$calls" | head -n 1)"
  [ ! -e "$state" ] || fail "the deploy wrote its state $state"
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  live s-0115 s_0115_ ""

  case_name="S-0115: with every shared service there, the deploy goes past the check"
  grep -qF "kubectl --context k3d-test create namespace s-0115" "$calls" \
    || fail "the deploy did not reach its namespace step: $(tail -n 5 "$out")"
  grep -qF "lacks shared services" "$out" && fail "the check failed with every service there: $(grep -F -A 4 'lacks shared services' "$out")"
  for read in "-n rabbitmq get pod rabbitmq-0" "-n postgres get pod postgresql-0" \
    "-n clickhouse get pod clickhouse-shard0-0" "-n signet get deployment signet"; do
    grep -qF -- "$read" "$calls" || fail "no read '$read' before the namespace step"
  done
  [ "$failed" -eq 0 ] && echo "ok   $case_name"
  return 0
}

check_chart s-0071 s_0071_
check_chart authstar ""
check_component_on_main_only
check_shared_services

exit "$failed"
