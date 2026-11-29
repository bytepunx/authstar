#!/usr/bin/env bash
# Shared helpers sourced by the other scripts in this directory.
# shellcheck disable=SC2034 # its constants are read by the scripts that source it
set -euo pipefail

CLUSTER_NAME="authstar-integration"
TRUST_DOMAIN="authstar.cluster.local"
SIGNET_NAMESPACE="signet"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# The single shared signet namespace every authstar service registers under
# (ns/authstar/sa/<service> — one signet scope per service, per ADR 0014).
# Confirmed from code for portcullis (crates/authstar-config/src/env.rs's
# DEFAULT_NAMESPACE/DEFAULT_SERVICE); tower/keep/herald read SIGNET_NAMESPACE
# from the environment with no hardcoded default, so this is the value this
# harness's manifests (a later task) will set for them. lookout/chronicle/
# steward/web have no live signet wiring yet — see README.md.
AUTHSTAR_NAMESPACE="authstar"

# The 8 authstar services, in the order they're discussed in claude.md. Each
# has a config/authstar/<service>.yaml; which services have secrets comes
# from lib-secrets.sh's own SECRET_ENTRIES list (steward and web currently
# have none — see README.md).
SERVICES=(tower keep herald lookout chronicle steward web portcullis)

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

# restart_mark prints a marker of a deployment's pods: each pod's name and its
# containers' restart counts. The manifests label each pod app: <deploy>. A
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
# holds a server's listening line ("tower listening on :8080 ...") after its
# restart-lock line. tower, herald, and keep run a restart supervisor as PID 1
# (I-0041), which starts the server again in the same container, so their
# restart changes neither the pod's name nor its restart count; this line is
# what shows the restart ended.
relisten_logged() {
  local namespace="$1" deploy="$2" since="$3"
  kube logs -n "$namespace" -l "app=${deploy}" --all-containers=true --tail=-1 --since-time="$since" 2>/dev/null \
    | awk '/acquired restart lock|restart lock acquired/ { locked = 1; next } locked && /listening on/ { found = 1 } END { exit !found }'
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
#      The restart has ended when the marker has changed, as for portcullis,
#      whose container exits, or when the log holds a listening line after the
#      restart-lock line, as for tower, herald, and keep, whose restart
#      supervisor starts the server again in the same container (I-0041).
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
      die "restart wait: ${deploy} began a signet-coordinated restart but was not restarted and Ready within ${timeout}s (marker before ${marker}, now '${current}'); see kubectl logs -n ${namespace} deploy/${deploy} --previous"
    fi
    sleep 2
  done
}

# admin_token mints (or reuses, within this shell) a short-lived signet-admin
# token. Requires manifests/admin-rbac.yaml to already be applied — without
# it, the token authenticates fine but every admin RPC returns
# PERMISSION_DENIED (see manifests/admin-rbac.yaml's own comment for why).
#
# --audience signet is required: the chart's default signet.kubeAudiences
# value is "signet", and TokenReview rejects any token whose audience list
# doesn't include one of the configured audiences. A bare `kubectl create
# token` (no --audience) mints a token scoped to the default API server
# audiences, which does not include "signet" — that token authenticates to
# the *cluster* fine but signetd itself rejects it as Unauthenticated.
admin_token() {
  kubectl create token signet-admin -n "$SIGNET_NAMESPACE" --audience signet --duration=1h
}

# push_bundles <server> <token-file> pushes the eight services' bundles in
# AUTHSTAR_NAMESPACE from this checkout through signet's SyncBundle, with
# scripts/kluster-signet-push.mjs as a story namespace's deploy does (D-0036):
# each config from config/authstar/<service>.yaml and each secret as
# lib-secrets.sh holds it. No git repository is registered with signet, so a
# branch's config change reaches the cluster on the next push (I-0014).
# KLUSTER_DRY_RUN=1 prints each bundle's config and secret names, never a
# value, and pushes nothing.
push_bundles() {
  FLAI_KLUSTER_NAMESPACE="$AUTHSTAR_NAMESPACE" FLAI_KLUSTER_PREFIX="" \
    KLUSTER_DEFAULT_NAMESPACE="$AUTHSTAR_NAMESPACE" KLUSTER_SIGNET_SECRETS=checkout \
    KLUSTER_SIGNET_SERVER="$1" KLUSTER_SIGNET_TOKEN_FILE="$2" KLUSTER_DRY_RUN="${KLUSTER_DRY_RUN:-}" \
    node "$REPO_ROOT/../scripts/kluster-signet-push.mjs"
}
