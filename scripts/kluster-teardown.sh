#!/usr/bin/env sh
# Remove what scripts/kluster-deploy.sh made for a story's namespace, the
# kluster block's `teardown` (design/system/kluster.md in system-flow): first the
# chart's Helm release (KLUSTER_RELEASE, authstar) when the namespace has one,
# so its hook Jobs and workloads go with it; then, outside the namespace, its
# RabbitMQ vhost and user, its prefixed Postgres and ClickHouse databases, its
# signet policies, and its signet bundles, which
# scripts/kluster-signet-remove.mjs deletes. flai deletes the Kubernetes
# namespace and FLAI_KLUSTER_STATE afterwards.
#   kluster-teardown.sh
# It refuses the default namespace and an empty prefix: a teardown never drops
# main's release, databases, or bundles. A dry run (KLUSTER_DRY_RUN=1) does not
# look the release up, and prints the uninstall it would run. Each step removes
# only what is present, so a second run passes.
#
# flai deletes the teardown's own log once it passes (I-0024), so the script
# keeps a report of what each step found and removed, and the outcome, in
# KLUSTER_TEARDOWN_REPORTS, by default the main checkout's
# .flai-cache/kluster/teardowns, which flai and acceptance leave alone:
# <namespace>-<UTC timestamp>.log. A refusal writes none. Its last line names
# the report.
set -eu
cd "$(dirname "$0")/.."
. scripts/lib-kluster.sh

KLUSTER_TRUST_DOMAIN="${KLUSTER_TRUST_DOMAIN:-authstar.cluster.local}"

kluster_require
if kluster_is_default; then
  kluster_die "refusing to tear down the default namespace $KLUSTER_DEFAULT_NAMESPACE: it holds main's deploy"
fi
[ -n "$FLAI_KLUSTER_PREFIX" ] \
  || kluster_die "refusing a teardown with an empty FLAI_KLUSTER_PREFIX: it would drop main's databases"

ns="$FLAI_KLUSTER_NAMESPACE"
prefix="$FLAI_KLUSTER_PREFIX"

if [ -n "${KLUSTER_TEARDOWN_REPORTS:-}" ]; then
  reports="$KLUSTER_TEARDOWN_REPORTS"
else
  reports="$(kluster_main_checkout)/.flai-cache/kluster/teardowns"
fi

# on_exit stops signet's port-forward and closes the report with the outcome.
on_exit() {
  _status=$?
  [ "$signet_connected" = no ] || signet_disconnect
  kluster_report_close "$_status"
  exit "$_status"
}
signet_connected=no
trap on_exit EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
kluster_report_open "$reports" "$ns"
dry=no
kluster_dry_run && dry=yes
kluster_log "$(date -u +%Y-%m-%dT%H:%M:%SZ) teardown of namespace $ns, prefix $prefix, commit $(git rev-parse --short HEAD 2>/dev/null || echo unknown), dry run: $dry"

kluster_step "helm: uninstall release $KLUSTER_RELEASE in $ns"
if kluster_dry_run; then
  kluster_log "helm: dry run: release $KLUSTER_RELEASE is not looked up"
  hc uninstall "$KLUSTER_RELEASE" --namespace "$ns" --wait --timeout "$KLUSTER_HELM_TIMEOUT"
else
  kluster_need helm
  if helm_err="$(hc status "$KLUSTER_RELEASE" --namespace "$ns" 2>&1 >/dev/null)"; then
    hc uninstall "$KLUSTER_RELEASE" --namespace "$ns" --wait --timeout "$KLUSTER_HELM_TIMEOUT"
    kluster_log "helm: release $KLUSTER_RELEASE in $ns was present, uninstalled"
  else
    case "$helm_err" in
      *"release: not found"*) kluster_log "helm: release $KLUSTER_RELEASE in $ns absent" ;;
      *) kluster_die "helm status $KLUSTER_RELEASE in $ns failed: ${helm_err:-no message}; check the cluster on context $FLAI_KLUSTER_CONTEXT answers, and run the teardown again" ;;
    esac
  fi
fi

kluster_step "rabbitmq: delete vhost and user $ns"
kluster_need_pod "$KLUSTER_RMQ_NAMESPACE" "$KLUSTER_RMQ_POD" RabbitMQ
rmq_exec "set -e
  if rabbitmqctl -q list_vhosts | grep -qx '$ns'; then
    rabbitmqctl -q delete_vhost '$ns'; echo 'rabbitmq: vhost $ns was present, deleted'
  else echo 'rabbitmq: vhost $ns already gone'; fi
  if rabbitmqctl -q list_users | cut -f1 | grep -qx '$ns'; then
    rabbitmqctl -q delete_user '$ns'; echo 'rabbitmq: user $ns was present, deleted'
  else echo 'rabbitmq: user $ns already gone'; fi"
kluster_dry_run && kluster_log "rabbitmq: dry run: the vhost and the user are not looked up"

# drop_db <engine> <database> <count query> <drop query> drops a database the
# count query finds, and says whether it was dropped or absent.
drop_db() {
  if kluster_dry_run; then
    "$1"_drop "$4"
    kluster_log "$1: dry run: $2 is not looked up"
    return 0
  fi
  _dd_found="$("$1"_drop "$3")"
  if [ "${_dd_found:-0}" != 0 ]; then
    "$1"_drop "$4"
    kluster_log "$1: $2 was present, dropped"
  else
    kluster_log "$1: $2 absent"
  fi
}
postgres_drop() { pg_exec postgres "$1"; }
clickhouse_drop() { ch_exec "$1"; }

kluster_step "postgres: drop ${prefix}tower, ${prefix}keep, ${prefix}herald"
kluster_need_pod "$KLUSTER_PG_NAMESPACE" "$KLUSTER_PG_POD" Postgres
for db in tower keep herald; do
  drop_db postgres "${prefix}${db}" \
    "SELECT count(*) FROM pg_database WHERE datname = '${prefix}${db}'" \
    "DROP DATABASE IF EXISTS ${prefix}${db} WITH (FORCE)"
done

kluster_step "clickhouse: drop ${prefix}chronicle"
kluster_need_pod "$KLUSTER_CH_NAMESPACE" "$KLUSTER_CH_POD" ClickHouse
drop_db clickhouse "${prefix}chronicle" \
  "SELECT count() FROM system.databases WHERE name = '${prefix}chronicle'" \
  "DROP DATABASE IF EXISTS ${prefix}chronicle"

kluster_step "signet: remove the policies of spiffe://$KLUSTER_TRUST_DOMAIN/ns/$ns/sa/*"
signet_connected=yes
signet_connect
if kluster_dry_run; then
  signet_cli policy list
  policies=""
  kluster_log "dry run: the policy list is empty, so no policy is removed"
else
  # Columns: ID, SPIFFE ID, NAMESPACE, PATTERN, PERMISSIONS, whitespace-separated.
  policies="$(signet_cli policy list | awk -v id="spiffe://$KLUSTER_TRUST_DOMAIN/ns/$ns/sa/" \
    'NR > 1 && index($2, id) == 1 { print $1 }')"
fi
removed=0
for policy in $policies; do
  signet_cli policy remove --id "$policy"
  removed=$((removed + 1))
done
kluster_log "signet: removed $removed policies"

kluster_step "signet: delete the bundles under signet namespace $ns"
kluster_need node bash
if [ ! -d tower/node_modules/@bytepunx/signet-client ]; then
  if kluster_dry_run; then
    kluster_log "dry run: tower has no node_modules; a real teardown runs npm ci in tower first"
  else
    kluster_need npm
    kluster_log "tower has no @bytepunx/signet-client, which the bundle delete needs; running npm ci in tower"
    (cd tower && npm ci --no-audit --no-fund) >&2
  fi
fi
KLUSTER_SIGNET_SERVER="${KLUSTER_SIGNET_SERVER:-}" KLUSTER_SIGNET_TOKEN_FILE="${KLUSTER_SIGNET_TOKEN_FILE:-}" \
  KLUSTER_DEFAULT_NAMESPACE="$KLUSTER_DEFAULT_NAMESPACE" KLUSTER_DRY_RUN="$KLUSTER_DRY_RUN" \
  node scripts/kluster-signet-remove.mjs
