# shellcheck shell=sh
# Shared helpers for the kluster scripts flai runs (design/system/kluster.md):
# scripts/kluster-deploy.sh, scripts/kluster-chart-values.sh, scripts/kluster-teardown.sh.
# Source it; it sets no shell options of its own.
#
# Variables flai gives every command: FLAI_KLUSTER_NAMESPACE, FLAI_KLUSTER_PREFIX,
# FLAI_KLUSTER_TAG, FLAI_KLUSTER_STATE, FLAI_KLUSTER_CONTEXT, KUBECONFIG.
# When the kluster's API port has moved, kluster_require exports KUBECONFIG as a
# copy under FLAI_KLUSTER_STATE naming the new port; flai's own file is never written.
#
# Variables of this library, each with its default:
#   KLUSTER_DRY_RUN=1            print each cluster command instead of running it
#   KLUSTER_DEFAULT_NAMESPACE    authstar: the namespace integration/manifests names, main's
#   KLUSTER_PG_NAMESPACE/POD     postgres / postgresql-0
#   KLUSTER_PG_PASSWORD          postgres
#   KLUSTER_CH_NAMESPACE/POD     clickhouse / clickhouse-shard0-0
#   KLUSTER_CH_PASSWORD          clickhouse
#   KLUSTER_RMQ_NAMESPACE/POD    rabbitmq / rabbitmq-0
#   KLUSTER_RMQ_CONTAINER        rabbitmq
#   KLUSTER_RELEASE              authstar: the Helm release of the chart in each namespace
#   KLUSTER_HELM_TIMEOUT         5m: how long a helm command waits on the cluster
#   KLUSTER_TEARDOWN_REPORTS     <main checkout>/.flai-cache/kluster/teardowns:
#                                where kluster-teardown.sh keeps its reports

KLUSTER_DRY_RUN="${KLUSTER_DRY_RUN:-}"
KLUSTER_DEFAULT_NAMESPACE="${KLUSTER_DEFAULT_NAMESPACE:-authstar}"
KLUSTER_PG_NAMESPACE="${KLUSTER_PG_NAMESPACE:-postgres}"
KLUSTER_PG_POD="${KLUSTER_PG_POD:-postgresql-0}"
KLUSTER_PG_PASSWORD="${KLUSTER_PG_PASSWORD:-postgres}"
KLUSTER_CH_NAMESPACE="${KLUSTER_CH_NAMESPACE:-clickhouse}"
KLUSTER_CH_POD="${KLUSTER_CH_POD:-clickhouse-shard0-0}"
KLUSTER_CH_PASSWORD="${KLUSTER_CH_PASSWORD:-clickhouse}"
KLUSTER_RMQ_NAMESPACE="${KLUSTER_RMQ_NAMESPACE:-rabbitmq}"
KLUSTER_RMQ_POD="${KLUSTER_RMQ_POD:-rabbitmq-0}"
KLUSTER_RMQ_CONTAINER="${KLUSTER_RMQ_CONTAINER:-rabbitmq}"
KLUSTER_RELEASE="${KLUSTER_RELEASE:-authstar}"
KLUSTER_HELM_TIMEOUT="${KLUSTER_HELM_TIMEOUT:-5m}"

# The eight services, in the order the chart and the kluster deploy list them.
# shellcheck disable=SC2034 # read by the scripts that source this file
KLUSTER_SERVICES="tower keep herald lookout chronicle steward web portcullis"

# kluster_log prints its arguments as one line to stderr.
kluster_log() {
  printf '%s\n' "$*" >&2
}

# kluster_die prints what failed and what to do to stderr, then exits 1.
kluster_die() {
  printf '%s: %s\n' "${0##*/}" "$*" >&2
  exit 1
}

# kluster_step prints a dated "==> <name>" line to stderr as a step starts,
# and keeps its name in KLUSTER_STEP for kluster_report_close.
kluster_step() {
  KLUSTER_STEP="$*"
  printf '%s ==> %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*" >&2
}

# kluster_main_checkout prints the root of the main checkout, the same from any
# of its worktrees, as the parent of git's common directory.
kluster_main_checkout() {
  _kmc_common="$(git rev-parse --git-common-dir 2>/dev/null)" \
    || kluster_die "$(pwd) is not in a git checkout, so the main checkout cannot be found; run from the checkout, or set the report folder"
  (cd "$_kmc_common/.." && pwd -P)
}

# kluster_report_open <folder> <name> copies everything the script prints from
# here on, its stdout and stderr together, to stderr and to a new report
# <folder>/<name>-<UTC timestamp>.log, whose path it keeps in KLUSTER_REPORT.
# It saves the original stderr on descriptor 3. Call kluster_report_close from
# an EXIT trap.
kluster_report_open() {
  mkdir -p "$1" || kluster_die "could not make the report folder $1; check it is writable"
  KLUSTER_REPORT="$1/$2-$(date -u +%Y%m%dT%H%M%SZ).log"
  KLUSTER_REPORT_FIFO_DIR="$(mktemp -d)"
  mkfifo "$KLUSTER_REPORT_FIFO_DIR/report"
  exec 3>&2
  tee -a "$KLUSTER_REPORT" <"$KLUSTER_REPORT_FIFO_DIR/report" >&3 &
  KLUSTER_REPORT_TEE_PID=$!
  exec >"$KLUSTER_REPORT_FIFO_DIR/report" 2>&1
}

# kluster_report_close <exit status> ends the report with the outcome, passed
# or failed at the step KLUSTER_STEP names, waits for the report's copy to
# finish, and prints the report's path to stderr as the last line.
kluster_report_close() {
  [ -n "${KLUSTER_REPORT_TEE_PID:-}" ] || return 0
  if [ "$1" = 0 ]; then
    printf '%s outcome: passed\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" >&2
  else
    printf '%s outcome: failed at step "%s" with exit %s\n' \
      "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "${KLUSTER_STEP:-before the first step}" "$1" >&2
  fi
  exec 1>&3 2>&3
  wait "$KLUSTER_REPORT_TEE_PID" || true
  KLUSTER_REPORT_TEE_PID=""
  rm -rf "$KLUSTER_REPORT_FIFO_DIR"
  printf 'report: %s\n' "$KLUSTER_REPORT" >&2
}

# kluster_dry_run is true when KLUSTER_DRY_RUN=1.
kluster_dry_run() {
  [ "$KLUSTER_DRY_RUN" = 1 ]
}

# kluster_need fails naming each command missing from PATH.
kluster_need() {
  _kn_missing=""
  for _kn_cmd in "$@"; do
    command -v "$_kn_cmd" >/dev/null 2>&1 || _kn_missing="$_kn_missing $_kn_cmd"
  done
  [ -z "$_kn_missing" ] || kluster_die "missing on PATH:$_kn_missing; install them and run again"
}

# kluster_is_default is true when FLAI_KLUSTER_NAMESPACE is the default namespace.
kluster_is_default() {
  [ "${FLAI_KLUSTER_NAMESPACE:-}" = "$KLUSTER_DEFAULT_NAMESPACE" ]
}

# kluster_require checks flai's variables and kubectl; a dry run needs no cluster.
kluster_require() {
  for _kr_var in FLAI_KLUSTER_NAMESPACE FLAI_KLUSTER_TAG FLAI_KLUSTER_STATE; do
    eval "_kr_val=\${$_kr_var:-}"
    [ -n "$_kr_val" ] || kluster_die "$_kr_var is not set; flai sets it, or set it to run this by hand"
  done
  # The prefix must be set, and may be empty only in the default namespace.
  [ "${FLAI_KLUSTER_PREFIX+set}" = set ] \
    || kluster_die "FLAI_KLUSTER_PREFIX is not set; flai sets it, empty for the default namespace"
  if [ -z "$FLAI_KLUSTER_PREFIX" ] && ! kluster_is_default; then
    kluster_die "FLAI_KLUSTER_PREFIX is empty for namespace $FLAI_KLUSTER_NAMESPACE; only $KLUSTER_DEFAULT_NAMESPACE has no prefix"
  fi
  kluster_dry_run && return 0
  [ -n "${FLAI_KLUSTER_CONTEXT:-}" ] \
    || kluster_die "FLAI_KLUSTER_CONTEXT is not set; the scripts never use the host's current context"
  [ -n "${KUBECONFIG:-}" ] || kluster_die "KUBECONFIG is not set; point it at the kluster's kubeconfig"
  kluster_need kubectl
  # A k3d cluster's API port moves when its containers restart, and a kept
  # kubeconfig then names a port nothing listens on (I-0023): follow the port
  # k3d publishes now, or fail here, saying so, rather than on the first step
  # that reads the cluster.
  _kr_err="$(kubectl --context "$FLAI_KLUSTER_CONTEXT" get --raw /readyz 2>&1 >/dev/null)" && return 0
  _kr_kept="$KUBECONFIG"
  _kh_why=""
  if kluster_heal_port; then
    _kr_healed="$(kubectl --context "$FLAI_KLUSTER_CONTEXT" get --raw /readyz 2>&1 >/dev/null)" && return 0
    _kh_why="it does not answer on k3d's port in $KUBECONFIG either: ${_kr_healed:-kubectl failed with no message}"
  fi
  kluster_die "the cluster on context $FLAI_KLUSTER_CONTEXT in $_kr_kept does not answer: ${_kr_err:-kubectl failed with no message}; ${_kh_why:+$_kh_why; }if the kluster's containers restarted, its API port moved: write the kubeconfig again with flai kluster up"
}

# kluster_heal_port points KUBECONFIG at a copy under FLAI_KLUSTER_STATE naming
# the API port k3d's server load balancer publishes now, leaving the kept
# kubeconfig as it is, and warns that flai's own later steps still read the
# kept one (I-0074); it fails, with why in _kh_why, when it cannot.
kluster_heal_port() {
  _kh_kept="$KUBECONFIG"
  case "$FLAI_KLUSTER_CONTEXT" in
    k3d-?*) ;;
    *) _kh_why="context $FLAI_KLUSTER_CONTEXT is not a k3d one, so its load balancer cannot be found"; return 1 ;;
  esac
  command -v docker >/dev/null 2>&1 \
    || { _kh_why="docker is not on PATH, so the port k3d publishes now cannot be read"; return 1; }
  _kh_lb="$FLAI_KLUSTER_CONTEXT-serverlb"
  _kh_out="$(docker port "$_kh_lb" 6443 2>&1)" \
    || { _kh_why="docker port $_kh_lb 6443 failed: ${_kh_out:-no message}"; return 1; }
  _kh_port="$(printf '%s\n' "$_kh_out" | sed -n '1s/^.*:\([0-9][0-9]*\)[[:space:]]*$/\1/p')"
  [ -n "$_kh_port" ] \
    || { _kh_why="docker port $_kh_lb 6443 named no port: ${_kh_out:-no output}"; return 1; }
  _kh_cluster="$(kubectl config view --kubeconfig "$KUBECONFIG" \
    -o "jsonpath={.contexts[?(@.name==\"$FLAI_KLUSTER_CONTEXT\")].context.cluster}" 2>&1)" \
    || { _kh_why="could not read $KUBECONFIG: ${_kh_cluster:-no message}"; return 1; }
  [ -n "$_kh_cluster" ] \
    || { _kh_why="$KUBECONFIG names no cluster for context $FLAI_KLUSTER_CONTEXT"; return 1; }
  _kh_server="$(kubectl config view --kubeconfig "$KUBECONFIG" \
    -o "jsonpath={.clusters[?(@.name==\"$_kh_cluster\")].cluster.server}" 2>&1)" \
    || { _kh_why="could not read $KUBECONFIG: ${_kh_server:-no message}"; return 1; }
  [ -n "$_kh_server" ] \
    || { _kh_why="$KUBECONFIG names no server for cluster $_kh_cluster"; return 1; }
  _kh_old="${_kh_server##*:}"
  case "$_kh_old" in
    '' | *[!0-9]*) _kh_why="server $_kh_server in $KUBECONFIG names no port to replace"; return 1 ;;
  esac
  [ "$_kh_old" != "$_kh_port" ] \
    || { _kh_why="$KUBECONFIG already names port $_kh_port, the one $_kh_lb publishes"; return 1; }
  _kh_new="${_kh_server%:*}:$_kh_port"
  _kh_copy="$FLAI_KLUSTER_STATE/kubeconfig"
  if [ "$KUBECONFIG" != "$_kh_copy" ]; then
    _kh_err="$(mkdir -p "$FLAI_KLUSTER_STATE" 2>&1 && (umask 077 && rm -f "$_kh_copy" && cp "$KUBECONFIG" "$_kh_copy") 2>&1)" \
      || { _kh_why="could not copy $KUBECONFIG to $_kh_copy: ${_kh_err:-no message}"; return 1; }
  fi
  _kh_err="$(kubectl config set-cluster "$_kh_cluster" --server "$_kh_new" --kubeconfig "$_kh_copy" 2>&1 >/dev/null)" \
    || { _kh_why="could not set server $_kh_new in $_kh_copy: ${_kh_err:-no message}"; return 1; }
  export KUBECONFIG="$_kh_copy"
  kluster_log "the kluster's API moved from $_kh_server to $_kh_new; using $_kh_copy, not the kept kubeconfig"
  # flai's own steps after the deploy read the kept file, not this copy, so
  # they still fail until flai heals it (I-0074, transferred to system-flow).
  kluster_log "warning: the kept kubeconfig $_kh_kept still names $_kh_server; flai's own steps after this script, such as making the ServiceAccount flai-agent, read it and may fail a deploy that passed (I-0074); the operator's flai kluster up writes it again"
}

# kc runs kubectl on FLAI_KLUSTER_CONTEXT; a dry run prints it, and its stdin when an argument is "-".
kc() {
  if kluster_dry_run; then
    printf '+ kubectl --context %s %s\n' "${FLAI_KLUSTER_CONTEXT:-k3d-dry-run}" "$*"
    for _kc_arg in "$@"; do
      if [ "$_kc_arg" = - ]; then
        cat
        break
      fi
    done
    return 0
  fi
  kubectl --context "$FLAI_KLUSTER_CONTEXT" "$@"
}

# hc runs helm on FLAI_KLUSTER_CONTEXT, with KUBECONFIG; a dry run prints it and runs nothing.
hc() {
  if kluster_dry_run; then
    printf '+ helm --kube-context %s %s\n' "${FLAI_KLUSTER_CONTEXT:-k3d-dry-run}" "$*"
    return 0
  fi
  helm --kube-context "$FLAI_KLUSTER_CONTEXT" "$@"
}

# kluster_render prints a manifest renamed into FLAI_KLUSTER_NAMESPACE with FLAI_KLUSTER_TAG's images.
kluster_render() {
  [ -f "$1" ] || kluster_die "manifest $1 not found; run from the checkout's root"
  _kr_from="$KLUSTER_DEFAULT_NAMESPACE"
  _kr_ns="$FLAI_KLUSTER_NAMESPACE"
  sed \
    -e "s/^\([[:space:]]*namespace:\)[[:space:]]*${_kr_from}[[:space:]]*\$/\1 ${_kr_ns}/" \
    -e "s/^\([[:space:]]*name:\)[[:space:]]*${_kr_from}[[:space:]]*\$/\1 ${_kr_ns}/" \
    -e "s/^\([[:space:]]*value:\)[[:space:]]*${_kr_from}[[:space:]]*\$/\1 ${_kr_ns}/" \
    -e "s/\.${_kr_from}\.svc\.cluster\.local/.${_kr_ns}.svc.cluster.local/g" \
    -e "s#image:[[:space:]]*bytepunx/authstar-\([a-z]*\):latest#image: docker.io/bytepunx/authstar-\1:${FLAI_KLUSTER_TAG}#" \
    -e 's/imagePullPolicy:[[:space:]]*Always/imagePullPolicy: IfNotPresent/' \
    -e 's/signet\.signet\.svc\.cluster\.local:8444/signet.signet.svc.cluster.local:8443/' \
    -e '/^[[:space:]]*imagePullSecrets:[[:space:]]*$/{
N
/\n[[:space:]]*-[[:space:]]*name:[[:space:]]*dockerhub-pull[[:space:]]*$/d
}' \
    -e '/^[[:space:]]*-[[:space:]]*name:[[:space:]]*dockerhub-pull[[:space:]]*$/d' \
    "$1"
}

# kluster_need_pod fails when the pod $2 in namespace $1 of the shared service
# $3 cannot be read, with kubectl's own error, so a missing pod, a missing
# namespace, and an unreachable cluster are told apart.
kluster_need_pod() {
  _knp_err="$(kc -n "$1" get pod "$2" -o name 2>&1 >/dev/null)" \
    || kluster_die "$3's pod $1/$2 could not be read on context ${FLAI_KLUSTER_CONTEXT:-}: ${_knp_err:-kubectl failed with no message}; bring the kluster up with its profile's shared services, or set the KLUSTER_* pod variables"
}

# kluster_need_shared_services fails when any shared service the chart needs
# cannot be read: RabbitMQ's, Postgres's, and ClickHouse's pods, from the
# KLUSTER_* namespace and pod variables, and signet's Deployment signet/signet.
# It reads all four before it fails, and names each one missing, with its
# namespace/object and kubectl's own error, in one message (S-0115).
kluster_need_shared_services() {
  _knss_missing=""
  _knss_read RabbitMQ "$KLUSTER_RMQ_NAMESPACE" pod "$KLUSTER_RMQ_POD"
  _knss_read Postgres "$KLUSTER_PG_NAMESPACE" pod "$KLUSTER_PG_POD"
  _knss_read ClickHouse "$KLUSTER_CH_NAMESPACE" pod "$KLUSTER_CH_POD"
  _knss_read signet signet deployment signet
  [ -n "$_knss_missing" ] || return 0
  kluster_die "the kluster on context ${FLAI_KLUSTER_CONTEXT:-} lacks shared services this needs:$_knss_missing
bring the kluster up with its profile's shared services (RabbitMQ, Postgres, ClickHouse, and signet), or set the KLUSTER_* namespace and pod variables to where they run"
}

# _knss_read <service> <namespace> <kind> <name> adds a line naming the service
# and kubectl's error to _knss_missing when the object cannot be read.
_knss_read() {
  _knss_err="$(kc -n "$2" get "$3" "$4" -o name 2>&1 >/dev/null)" && return 0
  _knss_missing="$_knss_missing
  $1: $3 $2/$4 could not be read: ${_knss_err:-kubectl failed with no message}"
}

# pg_exec runs SQL as postgres on database $1 in the shared Postgres pod.
pg_exec() {
  kc -n "$KLUSTER_PG_NAMESPACE" exec "$KLUSTER_PG_POD" -- \
    env PGPASSWORD="$KLUSTER_PG_PASSWORD" psql -U postgres -tAq -d "$1" -c "$2"
}

# ch_exec runs a query in the shared ClickHouse pod.
ch_exec() {
  kc -n "$KLUSTER_CH_NAMESPACE" exec "$KLUSTER_CH_POD" -- \
    clickhouse-client --password "$KLUSTER_CH_PASSWORD" -q "$1"
}

# rmq_exec runs a shell script, such as rabbitmqctl calls, in the shared RabbitMQ pod.
rmq_exec() {
  kc -n "$KLUSTER_RMQ_NAMESPACE" exec "$KLUSTER_RMQ_POD" -c "$KLUSTER_RMQ_CONTAINER" -- sh -c "$1"
}

# signet_connect port-forwards signet's admin port and writes an admin token
# file under FLAI_KLUSTER_STATE; call signet_disconnect when done (an EXIT trap).
signet_connect() {
  KLUSTER_SIGNET_SERVER="localhost:${KLUSTER_SIGNET_LOCAL_PORT:-18444}"
  KLUSTER_SIGNET_TOKEN_FILE="$FLAI_KLUSTER_STATE/signet-admin.token"
  if kluster_dry_run; then
    kc -n signet port-forward deploy/signet "${KLUSTER_SIGNET_LOCAL_PORT:-18444}:8444"
    kc -n signet create token signet-admin --audience signet --duration=1h
    return 0
  fi
  kluster_need signet
  mkdir -p "$FLAI_KLUSTER_STATE"
  (umask 077 && kc -n signet create token signet-admin --audience signet --duration=1h > "$KLUSTER_SIGNET_TOKEN_FILE") \
    || kluster_die "could not make a signet-admin token in namespace signet; is the kluster up with signet?"
  # Background kubectl itself, not kc: a backgrounded function runs in a forked
  # subshell, so $! would be the subshell's PID and killing it would leave
  # kubectl's port-forward running (I-0043).
  kubectl --context "$FLAI_KLUSTER_CONTEXT" -n signet port-forward deploy/signet "${KLUSTER_SIGNET_LOCAL_PORT:-18444}:8444" >/dev/null 2>&1 &
  KLUSTER_SIGNET_PF_PID=$!
  _sc_try=0
  until signet --server "$KLUSTER_SIGNET_SERVER" --token-file "$KLUSTER_SIGNET_TOKEN_FILE" status >/dev/null 2>&1; do
    _sc_try=$((_sc_try + 1))
    [ "$_sc_try" -lt 30 ] || kluster_die "signet's admin port did not answer on $KLUSTER_SIGNET_SERVER within 30s; is ${KLUSTER_SIGNET_LOCAL_PORT:-18444} free?"
    sleep 1
  done
}

# signet_disconnect stops signet_connect's kubectl port-forward, by kubectl's own
# PID, waits for it to exit so none outlives the script, and removes the token file.
signet_disconnect() {
  if [ -n "${KLUSTER_SIGNET_PF_PID:-}" ]; then
    kill "$KLUSTER_SIGNET_PF_PID" 2>/dev/null || true
    wait "$KLUSTER_SIGNET_PF_PID" 2>/dev/null || true
    KLUSTER_SIGNET_PF_PID=""
  fi
  [ -z "${KLUSTER_SIGNET_TOKEN_FILE:-}" ] || rm -f "$KLUSTER_SIGNET_TOKEN_FILE"
}

# signet_cli runs the signet CLI against signet_connect's port-forward; a dry run prints it.
signet_cli() {
  if kluster_dry_run; then
    printf '+ signet --server %s --token-file <token> %s\n' "${KLUSTER_SIGNET_SERVER:-localhost:18444}" "$*"
    return 0
  fi
  signet --server "$KLUSTER_SIGNET_SERVER" --token-file "$KLUSTER_SIGNET_TOKEN_FILE" "$@"
}
