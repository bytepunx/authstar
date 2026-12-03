#!/usr/bin/env sh
# Deploy a build of authstar into FLAI_KLUSTER_NAMESPACE over the kluster's
# shared services, the kluster block's `deploy` (design/system/kluster.md in
# system-flow; S-0575's ns-up.sh after the image load, which flai does itself).
#   kluster-deploy.sh
# It installs the chart, chart/, as Helm release KLUSTER_RELEASE (authstar)
# with integration/values/kluster.yaml and the namespace's own values, which
# scripts/kluster-chart-values.sh writes (S-0071). Steps: the namespace (only
# the Namespace: the chart makes the service accounts) and admin-rbac.yaml;
# the removal of the eight services' Deployments, CronJobs, Services, and
# ServiceAccounts that the release does not own, left by a manifest deploy or
# kluster's profile, since Helm cannot adopt them; the namespace's RabbitMQ
# vhost and user, a prerequisite the chart names (ADR-0119); Secrets
# authstar-database-admin and authstar-hook-signet-token, which the chart's
# database Job and signet hook read; the chart values; Secret authstar-tls and
# ConfigMaps chronicle-tls-front and ws-echo; helm upgrade --install, whose
# database Job makes the prefixed databases and whose hook writes the signet
# bundles and ADR-0103's policy grants before the services roll out; then
# ws-echo (integration/manifests/18-ws-echo.yaml, harness-only), the rollouts,
# and the signet-coordinated restarts the hook set off (I-0040). Each step is
# idempotent, so a deploy at a new commit updates the namespace in place. In the
# default namespace the prefix is empty, so main keeps the profile's names.
#
# KLUSTER_DEPLOY_CHART=0 deploys as before S-0071, from the manifests: the
# namespace and its service accounts; in the default namespace, the removal of
# the Deployments and CronJobs kluster's profile made; the RabbitMQ vhost and
# user; the prefixed Postgres and ClickHouse databases; the signet bundles and
# policies (scripts/kluster-signet.sh); and integration/manifests/1[0-8]-*.yaml.
#
# It first runs scripts/check-harness-tower-urls.sh, and stops when a harness
# file calls tower over http (I-0006).
# KLUSTER_DRY_RUN=1 prints each cluster command instead of running it.
# KLUSTER_HELM_DEPLOY_TIMEOUT (default 15m) bounds helm upgrade --install, its
# hook Jobs and rollouts included; KLUSTER_ROLLOUT_TIMEOUT (default 300s) bounds
# each rollout's wait; SIGNET_RESTART_SETTLE_SECONDS and
# SIGNET_RESTART_TIMEOUT_SECONDS bound each restart wait (integration/scripts/lib.sh).
set -eu
cd "$(dirname "$0")/.."
. scripts/lib-kluster.sh

# Before anything is deployed: no harness file may call tower over http (I-0006).
kluster_step "harness: every in-cluster tower URL is https"
sh scripts/check-harness-tower-urls.sh

kluster_require
kluster_need openssl
KLUSTER_DEPLOY_CHART="${KLUSTER_DEPLOY_CHART:-1}"
case "$KLUSTER_DEPLOY_CHART" in
  0 | 1) ;;
  *) kluster_die "KLUSTER_DEPLOY_CHART is '$KLUSTER_DEPLOY_CHART'; give 1 to install the chart (the default) or 0 for the manifests" ;;
esac
kluster_dry_run || [ "$KLUSTER_DEPLOY_CHART" = 0 ] || kluster_need helm
mkdir -p "$FLAI_KLUSTER_STATE"

ns="$FLAI_KLUSTER_NAMESPACE"
prefix="$FLAI_KLUSTER_PREFIX"
rollout_timeout="${KLUSTER_ROLLOUT_TIMEOUT:-300s}"
helm_timeout="${KLUSTER_HELM_DEPLOY_TIMEOUT:-15m}"
rendered="$FLAI_KLUSTER_STATE/rendered"
mkdir -p "$rendered"

# apply_rendered applies one manifest renamed into the namespace. It renders to
# a file first, so a failed render stops the deploy rather than a pipe hiding it.
apply_rendered() {
  _ar_out="$rendered/${1##*/}"
  kluster_render "$1" > "$_ar_out"
  kc apply -f - < "$_ar_out"
}

# deploy_rabbitmq makes the namespace's RabbitMQ vhost and user and writes amqp-url.
deploy_rabbitmq() {
  kluster_step "rabbitmq: vhost and user $ns"
  kluster_need_pod "$KLUSTER_RMQ_NAMESPACE" "$KLUSTER_RMQ_POD" RabbitMQ
  amqp_password="$FLAI_KLUSTER_STATE/amqp-password"
  if [ ! -s "$amqp_password" ]; then
    (umask 077 && openssl rand -hex 24 > "$amqp_password")
  fi
  # The password goes on stdin, never in an argument, so neither a dry run nor
  # the host's process list shows it.
  # shellcheck disable=SC2016 # expanded by the pod's shell, not this one
  rmq_setup='ns="$1"
  IFS= read -r pw
  rabbitmqctl -q list_vhosts | grep -qx "$ns" || rabbitmqctl -q add_vhost "$ns"
  if rabbitmqctl -q list_users | cut -f1 | grep -qx "$ns"; then
    rabbitmqctl -q change_password "$ns" "$pw" >/dev/null
  else
    rabbitmqctl -q add_user "$ns" "$pw" >/dev/null
  fi
  rabbitmqctl -q set_permissions -p "$ns" "$ns" ".*" ".*" ".*"'
  kc -n "$KLUSTER_RMQ_NAMESPACE" exec -i "$KLUSTER_RMQ_POD" -c "$KLUSTER_RMQ_CONTAINER" -- \
    sh -c "$rmq_setup" rmq-setup "$ns" < "$amqp_password"
  (umask 077 && printf 'amqp://%s:%s@rabbitmq.rabbitmq.svc.cluster.local:5672/%s\n' \
    "$ns" "$(cat "$amqp_password")" "$ns" > "$FLAI_KLUSTER_STATE/amqp-url")
}

# deploy_restart_marks marks the workloads whose bundles the next step replaces (I-0040).
deploy_restart_marks() {
  # The workloads that restart under signet's restart lock when their bundle
  # changes. The signet step replaces their bundles with fresh keys, so a
  # redeploy over running ones restarts them after their rollouts have passed
  # (I-0040): mark each here, and wait for those restarts after the rollouts.
  restart_workloads="tower keep herald chronicle portcullis"
  restart_marks="$FLAI_KLUSTER_STATE/restart-marks"
  restart_since="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  if ! kluster_dry_run; then
    : > "$restart_marks"
    for svc in $restart_workloads; do
      # shellcheck disable=SC2016 # expanded by bash, not this shell
      mark="$(KLUSTER_KUBE_CONTEXT="$FLAI_KLUSTER_CONTEXT" bash -c \
        '. integration/scripts/lib.sh && restart_mark "$1" "$2"' mark "$ns" "$svc")"
      printf '%s %s\n' "$svc" "$mark" >> "$restart_marks"
    done
  fi
}

# deploy_tls makes the harness CA and Secret authstar-tls.
deploy_tls() {
  kluster_step "tls: harness CA and Secret authstar-tls in $ns"
  # The in-pod TLS front (manifests/14-chronicle.yaml) serves the tenant's JWKS
  # host with this cert, and chronicle trusts its CA. The CA stays in the
  # namespace's state, so a redeploy applies the same Secret.
  integration/scripts/harness-tls.sh "$FLAI_KLUSTER_STATE/tls"
  tls_secret="$FLAI_KLUSTER_STATE/authstar-tls.yaml"
  # Rendered to a file, never a pipe, and never printed: it holds the keys.
  (umask 077 && kc -n "$ns" create secret generic authstar-tls \
    --from-file=ca.crt="$FLAI_KLUSTER_STATE/tls/ca.crt" \
    --from-file=tls.crt="$FLAI_KLUSTER_STATE/tls/tls.crt" \
    --from-file=tls.key="$FLAI_KLUSTER_STATE/tls/tls.key" \
    --dry-run=client -o yaml > "$tls_secret")
  kc apply -f "$tls_secret"
}

# deploy_ws_echo_configmap makes ConfigMap ws-echo and sets ws_echo_sha.
deploy_ws_echo_configmap() {
  kluster_step "ws-echo: ConfigMap ws-echo in $ns from integration/scripts/ws-echo-upstream.mjs"
  # The WebSocket echo upstream (manifests/18-ws-echo.yaml) runs this script from
  # the ConfigMap, so the script file is its one source. Rendered to a file, as
  # the Secret above is, so a failed render stops the deploy.
  ws_echo_script=integration/scripts/ws-echo-upstream.mjs
  [ -f "$ws_echo_script" ] || kluster_die "$ws_echo_script not found; run from the checkout's root"
  ws_echo_configmap="$rendered/ws-echo-configmap.yaml"
  kc -n "$ns" create configmap ws-echo \
    --from-file=ws-echo-upstream.mjs="$ws_echo_script" \
    --dry-run=client -o yaml > "$ws_echo_configmap"
  kc apply -f "$ws_echo_configmap"
  ws_echo_sha="$(openssl dgst -sha256 < "$ws_echo_script" | sed 's/^.* //')"
}

# deploy_restart_waits waits for the restarts deploy_restart_marks marked for.
deploy_restart_waits() {
  kluster_step "signet restarts: wait for those the signet step set off"
  if kluster_dry_run; then
    kluster_log "dry run: no wait for signet-coordinated restarts"
  else
    # integration/scripts/lib.sh's wait_for_signet_restart: a fresh namespace's
    # marks are empty, so each wait sees its new pod and returns once it is
    # Ready; a workload whose bundle did not change costs the settle window.
    # shellcheck disable=SC2016 # expanded by bash, not this shell
    KLUSTER_KUBE_CONTEXT="$FLAI_KLUSTER_CONTEXT" bash -c '
      . integration/scripts/lib.sh
      while read -r svc mark <&3; do
        wait_for_signet_restart "$1" "$svc" "$mark" "$2"
      done 3< "$3"' wait "$ns" "$restart_since" "$restart_marks" \
      || kluster_die "a signet-coordinated restart in $ns did not finish; the restart wait's line above names the workload"
  fi
}

# deploy_manifests deploys from integration/manifests, as before S-0071 (KLUSTER_DEPLOY_CHART=0).
deploy_manifests() {
  kluster_step "namespace $ns and its service accounts"
  apply_rendered integration/manifests/00-namespace.yaml
  # Cluster-scoped: grants signet-admin the administer verb the signet step needs.
  kc apply -f integration/manifests/admin-rbac.yaml

  kluster_step "default namespace: remove the Deployments and CronJobs kubectl apply did not make"
  if kluster_is_default; then
    # kluster's authstar profile deploys the services from `latest` images with
    # no last-applied annotation; kubectl apply would only merge into them.
    # shellcheck disable=SC2016 # a go-template for kubectl, not shell
    not_applied='{{range $i := .items}}{{with $i.metadata.annotations}}{{if not (index . "kubectl.kubernetes.io/last-applied-configuration")}}{{$i.metadata.name}}{{"\n"}}{{end}}{{else}}{{$i.metadata.name}}{{"\n"}}{{end}}{{end}}'
    for kind in deployment cronjob; do
      if kluster_dry_run; then
        kc -n "$ns" get "$kind" -o go-template="$not_applied"
        names=""
      else
        names="$(kc -n "$ns" get "$kind" -o go-template="$not_applied")"
      fi
      for name in $names; do
        kluster_log "removing $kind/$name, made by the kluster profile"
        kc -n "$ns" delete "$kind" "$name" --wait=true --timeout=300s
      done
    done
  else
    kluster_log "skipped: $ns is a story namespace"
  fi

  deploy_rabbitmq

  kluster_step "databases: ${prefix}tower, ${prefix}keep, ${prefix}herald, ${prefix}chronicle"
  kluster_need_pod "$KLUSTER_PG_NAMESPACE" "$KLUSTER_PG_POD" Postgres
  kluster_need_pod "$KLUSTER_CH_NAMESPACE" "$KLUSTER_CH_POD" ClickHouse
  for db in tower keep herald; do
    query="SELECT 1 FROM pg_database WHERE datname='${prefix}${db}'"
    if kluster_dry_run; then
      pg_exec postgres "$query"
      exists=""
    else
      exists="$(pg_exec postgres "$query")"
    fi
    if [ -z "$exists" ]; then
      pg_exec postgres "CREATE DATABASE ${prefix}${db}"
    else
      kluster_log "postgres database ${prefix}${db} exists"
    fi
  done
  ch_exec "CREATE DATABASE IF NOT EXISTS ${prefix}chronicle"

  deploy_restart_marks

  kluster_step "signet: bundles and policies for $ns"
  if [ ! -d tower/node_modules/@bytepunx/signet-client ]; then
    if kluster_dry_run; then
      kluster_log "dry run: tower has no node_modules; a real deploy runs npm ci in tower first"
    else
      kluster_log "tower has no @bytepunx/signet-client, which the signet step needs; running npm ci in tower"
      (cd tower && npm ci --no-audit --no-fund) >&2
    fi
  fi
  scripts/kluster-signet.sh

  deploy_tls

  deploy_ws_echo_configmap

  kluster_step "deploy: apply the manifests and wait for the eight services' rollouts and ws-echo's"
  # 01-db-init-job.yaml is left out: it creates the fixed database names, and the
  # databases step above makes the namespace's prefixed ones.
  for f in integration/manifests/1[0-8]-*.yaml; do
    apply_rendered "$f"
  done
  # A pod reads its ConfigMap only when it starts: the script's hash on the pod
  # template rolls ws-echo out again when the script changes, and is a no-op
  # when it does not.
  kc -n "$ns" patch deployment ws-echo --type merge \
    -p "{\"spec\":{\"template\":{\"metadata\":{\"annotations\":{\"authstar.dev/ws-echo-script-sha256\":\"$ws_echo_sha\"}}}}}"
  # ws-echo is not in KLUSTER_SERVICES: it has no image build and no signet bundle.
  for svc in $KLUSTER_SERVICES ws-echo; do
    if ! kc rollout status "deployment/$svc" -n "$ns" --timeout="$rollout_timeout"; then
      kc -n "$ns" get pods >&2 || true
      kc -n "$ns" logs "deployment/$svc" --tail=50 >&2 || true
      kluster_die "deployment/$svc in $ns did not roll out within $rollout_timeout; its pods and last 50 log lines are above"
    fi
  done

  deploy_restart_waits
}

# deploy_chart installs chart/ as Helm release KLUSTER_RELEASE (the default path).
deploy_chart() {
  kluster_step "namespace $ns"
  # Only the Namespace of 00-namespace.yaml: its ServiceAccounts are the chart's now.
  namespace_file="$rendered/namespace.yaml"
  kc create namespace "$ns" --dry-run=client -o yaml > "$namespace_file"
  kc apply -f "$namespace_file"
  # Cluster-scoped: grants signet-admin the administer verb the hook's token needs.
  kc apply -f integration/manifests/admin-rbac.yaml

  kluster_step "remove the services' objects release $KLUSTER_RELEASE does not own"
  # A manifest deploy, or kluster's authstar profile in the default namespace,
  # made objects of the names the chart makes; Helm refuses to install over an
  # object it does not own, so each one not annotated as this release's in this
  # namespace is deleted first. Owned objects are left for helm to update.
  # shellcheck disable=SC2016 # a jsonpath for kubectl, not shell
  owner='{range .items[*]}{.metadata.name}{" "}{.metadata.annotations.meta\.helm\.sh/release-name}{"/"}{.metadata.annotations.meta\.helm\.sh/release-namespace}{"\n"}{end}'
  for kind in cronjob deployment service serviceaccount; do
    case "$kind" in
      cronjob) wanted="keep-pricing-sync herald-retention-purge" ;;
      *) wanted="$KLUSTER_SERVICES" ;;
    esac
    if kluster_dry_run; then
      kc -n "$ns" get "$kind" -o jsonpath="$owner"
      listed=""
    else
      listed="$(kc -n "$ns" get "$kind" -o jsonpath="$owner")"
    fi
    printf '%s\n' "$listed" | while read -r name by; do
      [ -n "$name" ] || continue
      case " $wanted " in *" $name "*) ;; *) continue ;; esac
      if [ "$by" = "$KLUSTER_RELEASE/$ns" ]; then
        continue
      fi
      kluster_log "removing $kind/$name, not owned by release $KLUSTER_RELEASE (owner: ${by:-/})"
      kc -n "$ns" delete "$kind" "$name" --wait=true --timeout=300s
    done
  done

  deploy_rabbitmq

  kluster_step "secrets: authstar-database-admin and authstar-hook-signet-token in $ns"
  # The chart's database Job reads the shared Postgres and ClickHouse admin
  # credentials from authstar-database-admin, and its signet hook a signet-admin
  # token from authstar-hook-signet-token, made fresh each deploy. Both go
  # through files under the state, never an argument or the output, and the
  # files holding the values are removed once the Secrets are rendered.
  db_env="$FLAI_KLUSTER_STATE/database-admin.env"
  (umask 077 && printf 'POSTGRES_USER=postgres\nPOSTGRES_PASSWORD=%s\nCLICKHOUSE_USER=default\nCLICKHOUSE_PASSWORD=%s\n' \
    "$KLUSTER_PG_PASSWORD" "$KLUSTER_CH_PASSWORD" > "$db_env")
  db_secret="$FLAI_KLUSTER_STATE/database-admin.yaml"
  (umask 077 && kc -n "$ns" create secret generic authstar-database-admin \
    --from-env-file="$db_env" --dry-run=client -o yaml > "$db_secret")
  rm -f "$db_env"
  kc apply -f "$db_secret"
  hook_token="$FLAI_KLUSTER_STATE/hook-signet-token"
  (umask 077 && kc -n signet create token signet-admin --audience signet --duration=1h > "$hook_token") \
    || kluster_die "could not make a signet-admin token in namespace signet; is the kluster up with signet?"
  token_secret="$FLAI_KLUSTER_STATE/hook-signet-token.yaml"
  (umask 077 && kc -n "$ns" create secret generic authstar-hook-signet-token \
    --from-file=token="$hook_token" --dry-run=client -o yaml > "$token_secret")
  rm -f "$hook_token"
  kc apply -f "$token_secret"

  kluster_step "chart values for $ns"
  chart_values="$(scripts/kluster-chart-values.sh "$ns")"

  deploy_tls

  kluster_step "tls front: ConfigMap chronicle-tls-front in $ns from integration/scripts/chronicle-tls-front.mjs"
  # chronicle's, keep's, and web's TLS front sidecars (integration/values/kluster.yaml)
  # run this script from the ConfigMap, so the script file is its one source.
  front_script=integration/scripts/chronicle-tls-front.mjs
  [ -f "$front_script" ] || kluster_die "$front_script not found; run from the checkout's root"
  front_configmap="$rendered/chronicle-tls-front-configmap.yaml"
  kc -n "$ns" create configmap chronicle-tls-front \
    --from-file=front.mjs="$front_script" \
    --dry-run=client -o yaml > "$front_configmap"
  kc apply -f "$front_configmap"
  front_sha="$(openssl dgst -sha256 < "$front_script" | sed 's/^.* //')"

  deploy_ws_echo_configmap

  deploy_restart_marks

  kluster_step "helm: upgrade --install release $KLUSTER_RELEASE of chart/ in $ns"
  if ! hc upgrade --install "$KLUSTER_RELEASE" chart --namespace "$ns" \
    -f integration/values/kluster.yaml -f "$chart_values" \
    --wait --timeout "$helm_timeout"; then
    kc -n "$ns" get pods,jobs >&2 || true
    for job in "$KLUSTER_RELEASE-authstar-db-init" "$KLUSTER_RELEASE-authstar-provision"; do
      kluster_log "--- job/$job, last 50 lines"
      kc -n "$ns" logs "job/$job" --all-containers --tail=50 >&2 || true
    done
    not_ready="$(kc -n "$ns" get pods --no-headers 2>/dev/null \
      | awk '{ split($2, r, "/"); if (r[1] != r[2] && $3 != "Completed") print $1 }')" || true
    for pod in $not_ready; do
      kluster_log "--- pod/$pod, not ready, last 50 lines"
      kc -n "$ns" logs "pod/$pod" --all-containers --tail=50 >&2 || true
    done
    kluster_die "helm upgrade --install of $KLUSTER_RELEASE in $ns failed; the pods, the hook Jobs' logs, and the not-ready pods' logs are above"
  fi

  kluster_step "ws-echo: apply integration/manifests/18-ws-echo.yaml and wait for the rollouts"
  apply_rendered integration/manifests/18-ws-echo.yaml
  # A pod reads its ConfigMap only when it starts: the script's hash on the pod
  # template rolls ws-echo out again when the script changes, and is a no-op
  # when it does not.
  kc -n "$ns" patch deployment ws-echo --type merge \
    -p "{\"spec\":{\"template\":{\"metadata\":{\"annotations\":{\"authstar.dev/ws-echo-script-sha256\":\"$ws_echo_sha\"}}}}}"
  # The TLS front's pods read their ConfigMap only when they start too. A new
  # commit's tag rolls them anyway; a redeploy at the same tag with a changed
  # front script restarts them, against the hash the last passing deploy kept.
  front_sha_file="$FLAI_KLUSTER_STATE/chronicle-tls-front.sha256"
  if [ -s "$front_sha_file" ] && [ "$(cat "$front_sha_file")" != "$front_sha" ]; then
    kluster_log "the TLS front script changed since the last deploy; restarting chronicle, keep, and web"
    kc -n "$ns" rollout restart deployment/chronicle deployment/keep deployment/web
  fi
  for svc in $KLUSTER_SERVICES ws-echo; do
    if ! kc rollout status "deployment/$svc" -n "$ns" --timeout="$rollout_timeout"; then
      kc -n "$ns" get pods >&2 || true
      kc -n "$ns" logs "deployment/$svc" --tail=50 >&2 || true
      kluster_die "deployment/$svc in $ns did not roll out within $rollout_timeout; its pods and last 50 log lines are above"
    fi
  done

  deploy_restart_waits
  kluster_dry_run || printf '%s\n' "$front_sha" > "$front_sha_file"
}

if [ "$KLUSTER_DEPLOY_CHART" = 0 ]; then
  deploy_manifests
else
  deploy_chart
fi
kluster_log "deployed $FLAI_KLUSTER_TAG into $ns"
