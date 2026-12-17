#!/usr/bin/env bash
# Shared helpers for the golden path (scenario-golden-path.sh), which sources
# this file, and for scripts/kluster-deploy.sh, which sources it for
# restart_mark and wait_for_signet_restart. scripts/harness-config.test.mjs
# tests its step and trap_step_failure, and
# scripts/golden-path-port-forward.test.sh its port-forward helpers.
# shellcheck disable=SC2034 # its constants are read by the scripts that source it
set -euo pipefail

# The namespace the golden path runs in when its caller names none: main's
# kluster deploy (scripts/lib-kluster.sh's KLUSTER_DEFAULT_NAMESPACE).
AUTHSTAR_NAMESPACE="authstar"

log() { echo "[$(date +%H:%M:%S)] $*" >&2; }
die() { echo "[$(date +%H:%M:%S)] ERROR: $*" >&2; exit 1; }

# step <name> logs a scenario step's heading, "step <name>", and records it as
# the step _step_failed names.
CURRENT_STEP=""
step() {
  CURRENT_STEP="$1"
  log "step $1"
}

# trap_step_failure makes any command a script does not guard log the step,
# the command, and its exit code before the script exits (I-0032). Nothing in
# this file calls it, so the other scripts that source it are unchanged.
# set -E carries the trap into functions, command substitutions, and
# subshells; a command guarded by if, while, ||, or && never fires it.
STEP_TRAP_SUBSHELL=""
trap_step_failure() {
  set -E
  STEP_TRAP_SUBSHELL="$BASH_SUBSHELL"
  trap '_step_failed "$?" "$LINENO" "$BASH_COMMAND"' ERR
}

# _step_failed <code> <line> <command> logs "FAIL: <step>: <command> exited
# <code> (line <n>)" and exits with <code>. It acts only in the shell the trap
# was installed in. In a subshell, such as $(...), it does nothing, so the
# subshell goes on or stops as bash's own errexit has it, and the outer command
# that its failure fails is the one reported: each failure logs once.
# <command> is $BASH_COMMAND, the command as written, before expansion, so a
# token held in a variable is never printed; it is cut to its first line. For
# a pipeline, bash names its last command.
_step_failed() {
  local code="$1" line="$2" command="${3%%$'\n'*}"
  [[ "$BASH_SUBSHELL" == "$STEP_TRAP_SUBSHELL" ]] || return 0
  (( ${#command} <= 200 )) || command="${command:0:200}..."
  log "FAIL: ${CURRENT_STEP:-before the first step}: ${command} exited ${code} (line ${line})"
  exit "$code"
}

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || die "required command '$1' not found on PATH"
}

# kube runs kubectl on KLUSTER_KUBE_CONTEXT when it is set, else on the
# current context. scripts/kluster-deploy.sh sets it to its kluster's context.
kube() {
  if [[ -n "${KLUSTER_KUBE_CONTEXT:-}" ]]; then
    kubectl --context "$KLUSTER_KUBE_CONTEXT" "$@"
  else
    kubectl "$@"
  fi
}

# The golden path's port-forwards. Two runs at once, the operator's into
# authstar and flai's checks into a story's namespace, would otherwise share
# the default local ports, and the second run's probes would reach the first
# run's services in another namespace, which answer its tokens with 403s
# (I-0075). scripts/golden-path-port-forward.test.sh tests these helpers.
# port_forward disowns each kubectl, so `jobs -p` no longer lists them: their
# PIDs are kept in PF_PIDS for the caller's EXIT trap to stop, and PF_NAMES
# holds each one's service, at the same index, for refresh_port_forward.
PF_PIDS=()
PF_NAMES=()

# port_open reports whether a local port answers, with bash's own /dev/tcp, not
# nc, which not every host has. The connect is bounded: on a WSL2 host with
# mirrored networking a closed loopback port drops the SYN rather than
# refusing it, so an unbounded connect waits out the kernel's SYN retries,
# about two minutes, each time.
port_open() {
  timeout 2 bash -c "exec 3<>/dev/tcp/127.0.0.1/$1" 2>/dev/null
}

# port_free reports whether nothing listens on a local port: it binds it and
# lets it go.
port_free() {
  python3 -I -c 'import socket, sys; socket.socket().bind(("127.0.0.1", int(sys.argv[1])))' "$1" 2>/dev/null
}

# port_forward <svc> <port_var> <remote_port> [namespace] runs kubectl
# port-forward on KLUSTER_KUBE_CONTEXT when it is set, as kube does, on the
# first free local port from the one the variable named by port_var holds. It
# writes the port it took back to that variable, calls set_urls when the
# sourcing script defines it, and waits for kubectl to say it forwards from
# that port. It waits for kubectl's own line, not for the port to answer,
# since another process may answer on it. It stops at once, with kubectl's own
# output, when kubectl exits: a wrong context or a service with no ready pod
# ends kubectl. kubectl's output goes to $WORKDIR/pf-<svc>.log; the caller
# sets WORKDIR. The namespace defaults to AUTHSTAR_NAMESPACE. <svc> names a
# service; a kind/name such as deploy/signet forwards to that object instead,
# for a port no service exposes, such as signet's admin port (step 6c).
port_forward() {
  local svc="$1" port_var="$2" remote_port="$3" namespace="${4:-$AUTHSTAR_NAMESPACE}" pid local_port tries=0
  local target="svc/$1" pf_log
  [[ "$svc" != */* ]] || target="$svc"
  pf_log="$WORKDIR/pf-${svc//\//-}.log"
  local_port="${!port_var}"
  until port_free "$local_port"; do
    (( ++tries <= 50 )) || die "no free local port for $svc from ${!port_var} to ${local_port}"
    local_port=$((local_port + 1))
  done
  if [[ "$local_port" != "${!port_var}" ]]; then
    log "local port ${!port_var} is in use; port-forward to $svc on ${local_port}"
    printf -v "$port_var" '%s' "$local_port"
  fi
  if declare -F set_urls >/dev/null; then
    set_urls
  fi
  : >"$pf_log"
  # kubectl itself, not kube: a shell function in the background is a
  # subshell, $! would be its PID, and the EXIT trap's kill would leave kubectl
  # running, holding the port, after the run.
  kubectl ${KLUSTER_KUBE_CONTEXT:+--context "$KLUSTER_KUBE_CONTEXT"} \
    port-forward -n "$namespace" "$target" "${local_port}:${remote_port}" \
    >>"$pf_log" 2>&1 &
  pid="$!"
  PF_PIDS+=("$pid")
  PF_NAMES+=("$svc")
  disown
  for _ in $(seq 1 20); do
    grep -q "^Forwarding from 127.0.0.1:${local_port} " "$pf_log" && kill -0 "$pid" 2>/dev/null && return 0
    if ! kill -0 "$pid" 2>/dev/null; then
      log "kubectl port-forward to $namespace/$target exited: $(tail -5 "$pf_log" 2>/dev/null | tr '\n' ' ')"
      die "port-forward to $svc:$remote_port ended before it forwarded from local port ${local_port}"
    fi
    sleep 0.5
  done
  log "kubectl port-forward to $namespace/$target: $(tail -5 "$pf_log" 2>/dev/null | tr '\n' ' ')"
  die "port-forward to $svc:$remote_port never forwarded from local port ${local_port}"
}

# refresh_port_forward <svc> <port_var> <remote_port> [namespace] starts the
# port-forward to a service again when its kubectl has exited or its local
# port no longer answers. A signet-coordinated restart restarts the container
# in place, and kubectl port-forward may exit on a connection the restart
# refused.
refresh_port_forward() {
  local svc="$1" port_var="$2" remote_port="$3" namespace="${4:-$AUTHSTAR_NAMESPACE}" i pid=""
  for i in "${!PF_NAMES[@]}"; do
    [[ "${PF_NAMES[$i]}" == "$svc" ]] && pid="${PF_PIDS[$i]}"
  done
  if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null \
    && port_open "${!port_var}"; then
    return 0
  fi
  log "port-forward to $svc is gone after its restart; starting it again"
  [[ -z "$pid" ]] || kill "$pid" 2>/dev/null || true
  port_forward "$svc" "$port_var" "$remote_port" "$namespace"
}

# restart_mark prints a marker of a deployment's pods: each pod's name and its
# containers' restart counts. The chart labels each pod app: <deploy>. A
# container restarted in place keeps its pod and raises its count; a replaced
# pod changes its name. Either changes the marker.
restart_mark() {
  local namespace="$1" deploy="$2"
  kube get pod -n "$namespace" -l "app=${deploy}" \
    -o jsonpath='{range .items[*]}{.metadata.name}={.status.containerStatuses[*].restartCount};{end}' 2>/dev/null || true
}

# pods_ready succeeds when the deployment has a pod and every container of
# every pod is Ready.
pods_ready() {
  local namespace="$1" deploy="$2" states
  states="$(kube get pod -n "$namespace" -l "app=${deploy}" \
    -o jsonpath='{range .items[*]}{.status.containerStatuses[*].ready} {end}' 2>/dev/null || true)"
  [[ -n "${states// /}" && "$states" != *false* ]]
}

# restart_lock_logged succeeds when the deployment's log since <since> (RFC
# 3339) holds the line a workload logs as it takes signet's restart lock: the
# Node services' "signet bundle changed -- acquired restart lock"
# (tower/src/server.ts) or portcullis's "bundle changed and restart lock
# acquired" (portcullis/crates/authstar-proxy/src/main.rs).
restart_lock_logged() {
  local namespace="$1" deploy="$2" since="$3"
  kube logs -n "$namespace" -l "app=${deploy}" --all-containers=true --tail=-1 --since-time="$since" 2>/dev/null \
    | grep -qE 'acquired restart lock|restart lock acquired'
}

# relisten_logged succeeds when the deployment's log since <since> (RFC 3339)
# holds a server's listening line ("tower listening on :8080 ...", "portcullis
# listening on") after its restart-lock line. tower, herald, keep, chronicle,
# and portcullis run a restart supervisor as PID 1 (I-0041, I-0062,
# ADR-0121), which starts the server again in the same container, so their
# restart changes neither the pod's name nor its restart count; this line is
# what shows the restart ended.
relisten_logged() {
  local namespace="$1" deploy="$2" since="$3"
  kube logs -n "$namespace" -l "app=${deploy}" --all-containers=true --tail=-1 --since-time="$since" 2>/dev/null \
    | awk '/acquired restart lock|restart lock acquired/ { locked = 1; next } locked && /listening on/ { found = 1 } END { exit !found }'
}

# The shared Postgres every namespace's services use, reached as the golden
# path's own queries reach it: kubectl exec into its statefulset, as the
# local, disposable superuser (integration/manifests, values/kluster.yaml).
POSTGRES_NAMESPACE="postgres"
POSTGRES_TARGET="statefulset/postgresql"
# The statefulset's one pod, by the name kluster's addon gives it
# (scripts/lib-kluster.sh's KLUSTER_PG_POD).
POSTGRES_POD="postgresql-0"

# service_log_tail <namespace> <deploy> prints the last DIAG_LOG_LINES (40 by
# default) lines of each of the deployment's pods: its previous container's,
# when it has one, as after a crash or the kubelet's restart, else its current
# container's. A restart supervisor's in-place restart (ADR-0117) keeps the
# container, so its log is the current one. Best effort: a log it cannot read
# is one line saying so.
service_log_tail() {
  local namespace="$1" deploy="$2" lines="${DIAG_LOG_LINES:-40}" pods pod out
  local -a pod_list=()
  pods="$(kube get pod -n "$namespace" -l "app=${deploy}" \
    -o jsonpath='{range .items[*]}{.metadata.name}{" "}{end}' 2>/dev/null)" || pods=""
  read -r -a pod_list <<<"$pods" || true
  if (( ${#pod_list[@]} == 0 )); then
    log "diagnose: no ${deploy} pod found in ${namespace}"
    return 0
  fi
  for pod in "${pod_list[@]}"; do
    if out="$(timeout 20 kubectl ${KLUSTER_KUBE_CONTEXT:+--context "$KLUSTER_KUBE_CONTEXT"} \
      logs -n "$namespace" "$pod" --all-containers=true --previous --tail="$lines" 2>/dev/null)" \
      && [[ -n "$out" ]]; then
      log "diagnose: ${pod}'s previous container, last ${lines} lines:"
    elif out="$(timeout 20 kubectl ${KLUSTER_KUBE_CONTEXT:+--context "$KLUSTER_KUBE_CONTEXT"} \
      logs -n "$namespace" "$pod" --all-containers=true --tail="$lines" 2>&1)"; then
      log "diagnose: ${pod} has no previous container; its current one, last ${lines} lines:"
    else
      log "diagnose: could not read ${pod}'s log: $(printf '%s' "$out" | head -1)"
      continue
    fi
    printf '%s\n' "$out" | sed 's/^/    /' >&2
  done
}

# The snapshot's queries, read from pg_stat_activity and pg_locks across every
# database: max_connections, client connections by database and state, the
# sessions waiting on a lock with the session that blocks each, and the ten
# longest-running sessions not idle. Query text has its string literals
# replaced by '?' and is cut to 160 characters, so a value a query carries,
# such as an email or a payload, is never printed.
POSTGRES_SNAPSHOT_SQL=(
  '\echo -- max_connections'
  'show max_connections;'
  '\echo -- client connections in use, of max_connections'
  "select count(*) as client_connections, current_setting('max_connections')::int as max_connections
     from pg_stat_activity where backend_type = 'client backend';"
  '\echo -- client connections by database and state'
  "select coalesce(datname, '-') as database, coalesce(state, '-') as state, count(*) as connections
     from pg_stat_activity where backend_type = 'client backend'
     group by 1, 2 order by 3 desc, 1, 2;"
  '\echo -- sessions waiting on a lock, and what blocks each'
  "select w.pid, w.datname as database, date_trunc('second', now() - w.query_start) as waiting,
          b.pid as blocking_pid, b.datname as blocking_database, b.state as blocking_state,
          left(regexp_replace(regexp_replace(w.query, '''[^'']*''', '''?''', 'g'), '\\s+', ' ', 'g'), 160) as query,
          left(regexp_replace(regexp_replace(b.query, '''[^'']*''', '''?''', 'g'), '\\s+', ' ', 'g'), 160) as blocking_query
     from pg_stat_activity w
     cross join lateral unnest(pg_blocking_pids(w.pid)) as bp(pid)
     join pg_stat_activity b on b.pid = bp.pid
     order by w.query_start;"
  '\echo -- longest-running sessions not idle'
  "select pid, datname as database, state, date_trunc('second', now() - coalesce(xact_start, query_start)) as running,
          wait_event_type, wait_event,
          left(regexp_replace(regexp_replace(query, '''[^'']*''', '''?''', 'g'), '\\s+', ' ', 'g'), 160) as query
     from pg_stat_activity
     where backend_type = 'client backend' and state is distinct from 'idle' and pid <> pg_backend_pid()
     order by coalesce(xact_start, query_start) limit 10;"
)

# postgres_snapshot prints the snapshot above, taken in one psql session
# through kubectl exec, each statement bounded to 5 s and the whole to 30 s.
# psql's connect is bounded to 10 s, so a Postgres that takes no connection
# says so in psql's own error. It prints no connection string or password.
# Best effort: a snapshot it cannot take, as when the caller may not exec into
# the Postgres pod (I-0093), is one line saying why; one the 30 s bound ends,
# which prints nothing of its own, says Postgres gave no answer within it.
postgres_snapshot() {
  local args=() sql out status=0
  for sql in "${POSTGRES_SNAPSHOT_SQL[@]}"; do
    args+=(-c "$sql")
  done
  out="$(timeout 30 kubectl ${KLUSTER_KUBE_CONTEXT:+--context "$KLUSTER_KUBE_CONTEXT"} \
    exec -n "$POSTGRES_NAMESPACE" "$POSTGRES_TARGET" -- \
    env PGPASSWORD=postgres PGCONNECT_TIMEOUT=10 PGOPTIONS='-c statement_timeout=5000' \
    psql -X -q -U postgres -d postgres -P pager=off "${args[@]}" 2>&1)" || status=$?
  if (( status == 0 )); then
    log "diagnose: Postgres snapshot (${POSTGRES_NAMESPACE}/${POSTGRES_TARGET}):"
    printf '%s\n' "$out" | sed 's/^/    /' >&2
  elif (( status == 124 )); then
    log "diagnose: could not take a Postgres snapshot from ${POSTGRES_NAMESPACE}/${POSTGRES_TARGET}: no answer within 30s, so Postgres or the exec into it stalled"
  else
    log "diagnose: could not take a Postgres snapshot from ${POSTGRES_NAMESPACE}/${POSTGRES_TARGET}: $(printf '%s' "$out" | grep -v '^[[:space:]]*$' | tail -1)"
  fi
}

# The fields postgres_pod_state reads from the Postgres pod, one line for the
# pod and one per container: the pod's phase, start time, and conditions; each
# container's readiness, restart count, current state, last termination
# (reason, exit code, and when it finished), and resource requests and limits.
POSTGRES_POD_STATE_JSONPATH='pod: phase={.status.phase} started={.status.startTime} conditions={range .status.conditions[*]}{.type}={.status} {end}{"\n"}{range .status.containerStatuses[*]}container {.name}: ready={.ready} restarts={.restartCount} state={.state} last-terminated={.lastState.terminated.reason}/{.lastState.terminated.exitCode}@{.lastState.terminated.finishedAt}{"\n"}{end}{range .spec.containers[*]}container {.name}: requests={.resources.requests} limits={.resources.limits}{"\n"}{end}'

# postgres_pod_state prints what the cluster says of the shared Postgres's pod
# without asking Postgres, so a failure whose snapshot gets no answer still
# says whether the pod restarted, was killed, or is starved of its limits
# (I-0093): the fields above, then the last DIAG_PG_LOG_LINES (50 by default)
# lines of its log. Each read is bounded to 20 s. Best effort: a read it may
# not make, or one that gets no answer, is one line saying so.
postgres_pod_state() {
  local lines="${DIAG_PG_LOG_LINES:-50}" pod="${POSTGRES_NAMESPACE}/${POSTGRES_POD}" out status
  status=0
  out="$(timeout 20 kubectl ${KLUSTER_KUBE_CONTEXT:+--context "$KLUSTER_KUBE_CONTEXT"} \
    get pod -n "$POSTGRES_NAMESPACE" "$POSTGRES_POD" -o jsonpath="$POSTGRES_POD_STATE_JSONPATH" 2>&1)" || status=$?
  if (( status == 0 )); then
    log "diagnose: Postgres pod ${pod}:"
    printf '%s\n' "$out" | sed 's/^/    /' >&2
  elif (( status == 124 )); then
    log "diagnose: could not read the Postgres pod ${pod}: no answer within 20s"
  else
    log "diagnose: could not read the Postgres pod ${pod}: $(printf '%s' "$out" | grep -v '^[[:space:]]*$' | head -1)"
  fi
  status=0
  out="$(timeout 20 kubectl ${KLUSTER_KUBE_CONTEXT:+--context "$KLUSTER_KUBE_CONTEXT"} \
    logs -n "$POSTGRES_NAMESPACE" "$POSTGRES_POD" --all-containers=true --tail="$lines" 2>&1)" || status=$?
  if (( status == 0 )); then
    log "diagnose: Postgres pod ${pod}, last ${lines} log lines:"
    printf '%s\n' "$out" | sed 's/^/    /' >&2
  elif (( status == 124 )); then
    log "diagnose: could not read the Postgres pod ${pod}'s log: no answer within 20s"
  else
    log "diagnose: could not read the Postgres pod ${pod}'s log: $(printf '%s' "$out" | grep -v '^[[:space:]]*$' | head -1)"
  fi
}

# diagnose_failure <namespace> <deploy>... prints each deployment's log tail
# (service_log_tail), then the Postgres pod's state and log (postgres_pod_state),
# then one Postgres snapshot (postgres_snapshot), for a restart wait or a login
# that is about to fail, so the run says whether the shared Postgres stalled,
# and why where the cluster can tell (I-0084, I-0093). It never fails and never
# changes its caller's exit status: it runs guarded, so neither errexit nor
# trap_step_failure's ERR trap acts on what it runs.
diagnose_failure() {
  local namespace="$1" deploy
  shift
  for deploy in "$@"; do
    service_log_tail "$namespace" "$deploy" || true
  done
  postgres_pod_state || true
  postgres_snapshot || true
}

# wait_for_signet_restart waits for the restart a step set off by changing a
# workload's signet bundle (I-0035). <marker> is restart_mark's output taken
# before the step and <since> the time the step began, RFC 3339 in UTC.
#   1. For SIGNET_RESTART_SETTLE_SECONDS (45 by default) it watches for the
#      restart to begin: the marker changes, a container stops being Ready, or
#      the log since <since> holds the restart-lock line. The lock is
#      fleet-wide, so a workload's restart may begin only after another
#      workload's has released it; the window covers that.
#   2. Once it has begun, it waits for SIGNET_RESTART_TIMEOUT_SECONDS (120 by
#      default) until the restart has ended and every container is Ready,
#      and dies naming the deployment and its last marker if that never comes.
#      The restart has ended when the log holds a listening line after the
#      restart-lock line, as for every service that takes the lock, whose
#      restart supervisor starts the server again in the same container
#      (I-0041, I-0062), or when the marker has changed, as when a container
#      exits instead.
#   3. When no restart begins within the window, the step set none off, as on
#      a rerun that changes no bundle, and it returns 0.
# A fifth argument, required, is for a step certain to change the bundle, such
# as step 5's key rotation (I-0027): item 1 then watches for the restart to
# begin for SIGNET_RESTART_TIMEOUT_SECONDS rather than the settle window, and
# dies naming the deployment and its marker when none begins, rather than
# going on without it.
wait_for_signet_restart() {
  local namespace="$1" deploy="$2" marker="$3" since="$4" mode="${5:-}"
  local settle="${SIGNET_RESTART_SETTLE_SECONDS:-45}" timeout="${SIGNET_RESTART_TIMEOUT_SECONDS:-120}"
  local start="$SECONDS" begun="" current
  if [[ "$mode" == "required" ]]; then
    settle="$timeout"
  fi
  while :; do
    current="$(restart_mark "$namespace" "$deploy")"
    if [[ "$current" != "$marker" ]] || ! pods_ready "$namespace" "$deploy" \
      || restart_lock_logged "$namespace" "$deploy" "$since"; then
      begun="$SECONDS"
      break
    fi
    if (( SECONDS - start >= settle )); then
      if [[ "$mode" == "required" ]]; then
        diagnose_failure "$namespace" "$deploy"
        die "restart wait: ${deploy} began no signet-coordinated restart within ${settle}s, though the step changed its bundle (marker ${marker}); see kubectl logs -n ${namespace} deploy/${deploy}"
      fi
      log "restart wait: ${deploy} began no signet-coordinated restart within ${settle}s; going on"
      return 0
    fi
    sleep 2
  done
  log "restart wait: ${deploy} began its signet-coordinated restart $(( begun - start ))s into the wait"
  while :; do
    current="$(restart_mark "$namespace" "$deploy")"
    if [[ -n "$current" && "$current" != "$marker" ]] && pods_ready "$namespace" "$deploy"; then
      log "restart wait: ${deploy} restarted and is Ready again ($(( SECONDS - start ))s; ${marker} -> ${current})"
      return 0
    fi
    if relisten_logged "$namespace" "$deploy" "$since" && pods_ready "$namespace" "$deploy"; then
      log "restart wait: ${deploy} restarted in its container and is Ready again ($(( SECONDS - start ))s; marker ${current})"
      return 0
    fi
    if (( SECONDS - begun >= timeout )); then
      diagnose_failure "$namespace" "$deploy"
      die "restart wait: ${deploy} began a signet-coordinated restart but was not restarted and Ready within ${timeout}s (marker before ${marker}, now '${current}'); see kubectl logs -n ${namespace} deploy/${deploy} --previous"
    fi
    sleep 2
  done
}

# Signet's admin API, reached as an operator reaches it (golden-path step 6c,
# S-0118): signet's admin gRPC listener answers on its pod's loopback only, so
# it is port-forwarded from deploy/signet in SIGNET_SYSTEM_NAMESPACE, and every
# call carries a short-lived token of the signet-admin service account, made as
# scripts/lib-kluster.sh's signet_connect makes one.
SIGNET_SYSTEM_NAMESPACE="signet"
SIGNET_ADMIN_LOCAL_PORT="${SIGNET_ADMIN_LOCAL_PORT:-19444}"

# signet_admin_connect writes a signet-admin token, valid 15 minutes, to
# $WORKDIR/signet-admin.token (mode 0600), port-forwards signet's admin port
# 8444, and sets SIGNET_ADMIN_SERVER and SIGNET_ADMIN_TOKEN_FILE. It never
# prints the token. It fails when the token cannot be made; port_forward dies
# when the forward does not come up.
signet_admin_connect() {
  SIGNET_ADMIN_TOKEN_FILE="$WORKDIR/signet-admin.token"
  (umask 077 && kube -n "$SIGNET_SYSTEM_NAMESPACE" create token signet-admin --audience signet --duration=15m \
    >"$SIGNET_ADMIN_TOKEN_FILE") || return 1
  port_forward deploy/signet SIGNET_ADMIN_LOCAL_PORT 8444 "$SIGNET_SYSTEM_NAMESPACE"
  SIGNET_ADMIN_SERVER="localhost:${SIGNET_ADMIN_LOCAL_PORT}"
}

# The gRPC call signet_service_config makes, with node's own http2 module and
# a hand-written protobuf codec, so it needs no package installed. Arguments:
# the admin address, the token file, the namespace, and the service. It prints
# the document as JSON, or a line naming the gRPC status and exits 1.
read -r -d '' _SIGNET_GET_CONFIG_JS <<'JS' || true
const http2 = require('node:http2')
const fs = require('node:fs')
const [addr, tokenFile, ns, svc] = process.argv.slice(1)
const varint = (n) => { const b = []; while (n > 127) { b.push((n & 127) | 128); n >>>= 7 } b.push(n); return Buffer.from(b) }
const str = (field, s) => { const v = Buffer.from(s, 'utf8'); return Buffer.concat([Buffer.from([(field << 3) | 2]), varint(v.length), v]) }
const readVarint = (buf, i) => { let n = 0, mul = 1, b; do { b = buf[i++]; n += (b & 127) * mul; mul *= 128 } while (b & 128); return [n, i] }
function fields(buf) {
  const out = []
  let i = 0
  while (i < buf.length) {
    let tag, v, len
    ;[tag, i] = readVarint(buf, i)
    const f = Math.floor(tag / 8), w = tag & 7
    if (w === 0) { [v, i] = readVarint(buf, i); out.push([f, v]) }
    else if (w === 1) { out.push([f, buf.readDoubleLE(i)]); i += 8 }
    else if (w === 2) { [len, i] = readVarint(buf, i); out.push([f, buf.subarray(i, i + len)]); i += len }
    else if (w === 5) { i += 4 }
    else throw new Error(`unsupported protobuf wire type ${w}`)
  }
  return out
}
// google.protobuf.Value, Struct, and ListValue.
function value(buf) {
  for (const [f, v] of fields(buf)) {
    if (f === 1) return null
    if (f === 2) return v
    if (f === 3) return v.toString('utf8')
    if (f === 4) return v !== 0
    if (f === 5) return struct(v)
    if (f === 6) return fields(v).filter(([g]) => g === 1).map(([, e]) => value(e))
  }
  return null
}
function struct(buf) {
  const o = {}
  for (const [f, entry] of fields(buf)) {
    if (f !== 1) continue
    let key = '', val = null
    for (const [g, x] of fields(entry)) { if (g === 1) key = x.toString('utf8'); if (g === 2) val = value(x) }
    o[key] = val
  }
  return o
}
const msg = Buffer.concat([str(1, ns), str(2, svc)])
const frame = Buffer.alloc(5)
frame.writeUInt32BE(msg.length, 1)
const client = http2.connect(`http://${addr}`)
client.on('error', (e) => { console.error(`GetServiceConfig ${ns}/${svc}: ${e.message}`); process.exit(1) })
const req = client.request({
  ':method': 'POST', ':path': '/admin.v1.GitOpsService/GetServiceConfig',
  'content-type': 'application/grpc', te: 'trailers',
  authorization: `Bearer ${fs.readFileSync(tokenFile, 'utf8').trim()}`,
})
const chunks = []
let status = null, message = ''
const note = (h) => { if (h['grpc-status'] !== undefined) { status = h['grpc-status']; message = decodeURIComponent(h['grpc-message'] ?? '') } }
req.on('response', note)
req.on('trailers', note)
req.on('data', (c) => chunks.push(c))
req.on('end', () => {
  client.close()
  if (status !== '0') { console.error(`GetServiceConfig ${ns}/${svc}: grpc-status ${status} ${message}`); process.exit(1) }
  const body = Buffer.concat(chunks)
  const reply = body.subarray(5, 5 + body.readUInt32BE(1))
  const content = fields(reply).find(([f]) => f === 1)
  if (!content) { console.error(`GetServiceConfig ${ns}/${svc}: the reply holds no content`); process.exit(1) }
  process.stdout.write(JSON.stringify(value(content[1])) + '\n')
})
req.end(Buffer.concat([frame, msg]))
JS

# signet_service_config <namespace> <service> prints, as JSON, the config
# document signet holds for <namespace>/<service>, read with the admin API's
# GitOpsService/GetServiceConfig. The signet CLI has no command that reads a
# config. Call signet_admin_connect first.
signet_service_config() {
  node -e "$_SIGNET_GET_CONFIG_JS" "$SIGNET_ADMIN_SERVER" "$SIGNET_ADMIN_TOKEN_FILE" "$1" "$2"
}

# signet_push_config <namespace> <service> <file> pushes <file>, a YAML or JSON
# mapping, as <namespace>/<service>'s config document, the way a consumer such
# as BroadKeep does (S-0118): it lays the file out as
# config/<namespace>/<service>.yaml in a fresh one-commit git repository, the
# shape `signet bundle push --config-path` reads, and pushes that repository
# with no secrets. It prints the CLI's report and exits as the CLI does. The
# CLI exits 0 even when signet applied no config, so the caller reads the
# report's "configs:" count and its "Errors:" list. Call signet_admin_connect
# first.
signet_push_config() {
  local namespace="$1" service="$2" file="$3" repo="$WORKDIR/signet-push"
  rm -rf "$repo"
  mkdir -p "$repo/config/$namespace"
  cp "$file" "$repo/config/$namespace/$service.yaml"
  git -C "$repo" init -q
  git -C "$repo" add config
  git -C "$repo" -c user.name=golden-path -c user.email=golden-path@localhost -c commit.gpgsign=false \
    commit -q -m "push ${namespace}/${service} config"
  signet --server "$SIGNET_ADMIN_SERVER" --token-file "$SIGNET_ADMIN_TOKEN_FILE" \
    bundle push "$repo" --config-path config/ 2>&1
}
