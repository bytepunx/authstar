#!/usr/bin/env sh
# Render test for the authstar chart: renders chart/ with its own values.yaml and
# compares the manifests with chart/tests/baseline.yaml.
# Usage: chart/tests/render.test.sh [--record]
#   --record  write the render to chart/tests/baseline.yaml instead of comparing.
# Each check is a function named check_*, called from main below; add new checks
# the same way.
set -eu
cd "$(dirname "$0")/../.."

command -v helm >/dev/null 2>&1 || {
  echo "render.test.sh: helm is not on PATH; install Helm 3 (design/tech) and run again" >&2
  exit 2
}

baseline=chart/tests/baseline.yaml
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT INT TERM

# render <out> [helm args...]: helm template of the chart as release "authstar" in
# namespace authstar-platform, written to <out>.
render() {
  out=$1
  shift
  helm template authstar chart --namespace authstar-platform "$@" >"$out"
}

# The default render: the chart's own values.yaml, nothing set.
render_default() {
  render "$1"
}

# fail <message>: report a failed check and fail it.
fail() {
  echo "render.test.sh: $1" >&2
  return 1
}

# env_value <file> <deployment> <env name>: the quoted value the named env var
# has in the named Deployment of a render.
env_value() {
  awk -v dep="$2" -v var="$3" '
    /^kind: / { kind = $2 }
    /^---/ { kind = ""; name = "" }
    kind == "Deployment" && /^  name: / && name == "" { name = $2 }
    kind == "Deployment" && name == dep && $0 ~ "- name: " var "$" { getline; sub(/^ *value: /, ""); print; exit }
  ' "$1"
}

# check_baseline: the default render matches the recorded baseline.
check_baseline() {
  render_default "$tmp/default.yaml"
  if ! diff -u "$baseline" "$tmp/default.yaml"; then
    echo "render.test.sh: the render differs from $baseline; if the change is intended, re-record with chart/tests/render.test.sh --record" >&2
    return 1
  fi
}

if [ "${1:-}" = --record ]; then
  render_default "$baseline"
  echo "render.test.sh: recorded $baseline" >&2
  exit 0
fi

# check_old_values: the per-service signet keys and hook.signetAdminAddr the
# chart took before the global block render the same manifests as the baseline.
check_old_values() {
  cat >"$tmp/old-values.yaml" <<'YAML'
hook:
  signetAdminAddr: "signet.signet.svc.cluster.local:8444"
chronicle:
  signet:
    addr: "signet.signet.svc.cluster.local:8443"
    trustDomain: "bytepunx.com"
    namespace: "authstar-platform"
herald:
  signet:
    addr: "signet.signet.svc.cluster.local:8443"
    adminAddr: "signet.signet.svc.cluster.local:8444"
    trustDomain: "bytepunx.com"
    namespace: "authstar-platform"
keep:
  signet:
    addr: "signet.signet.svc.cluster.local:8443"
    adminAddr: "signet.signet.svc.cluster.local:8444"
    trustDomain: "bytepunx.com"
    namespace: "authstar-platform"
lookout:
  signet:
    addr: "signet.signet.svc.cluster.local:8443"
    trustDomain: "bytepunx.com"
    namespace: "authstar-platform"
portcullis:
  signet:
    addr: "signet.signet.svc.cluster.local:8443"
    trustDomain: "bytepunx.com"
    namespace: "authstar-platform"
steward:
  signet:
    addr: "signet.signet.svc.cluster.local:8443"
    trustDomain: "bytepunx.com"
    namespace: "authstar-platform"
tower:
  signet:
    addr: "signet.signet.svc.cluster.local:8443"
    adminAddr: "signet.signet.svc.cluster.local:8444"
    trustDomain: "bytepunx.com"
    namespace: "authstar-platform"
web:
  signet:
    addr: "signet.signet.svc.cluster.local:8443"
    trustDomain: "bytepunx.com"
    namespace: "authstar-platform"
YAML
  render "$tmp/old.yaml" -f "$tmp/old-values.yaml"
  if ! diff -u "$baseline" "$tmp/old.yaml"; then
    fail "the old per-service signet values render differently from $baseline"
  fi
}

# check_override: a service's own signet key wins over the global one, for that
# service only, in its Deployment and in the hook's config and secrets.
check_override() {
  render "$tmp/override.yaml" \
    --set herald.signet.trustDomain=override.example \
    --set tower.signet.addr=signet.override.example:9443 \
    --set keep.signet.namespace=keep-ns
  got=$(env_value "$tmp/override.yaml" herald SIGNET_TRUST_DOMAIN)
  [ "$got" = '"override.example"' ] || fail "herald's SIGNET_TRUST_DOMAIN is $got, not its override"
  for s in chronicle keep lookout portcullis steward tower web; do
    got=$(env_value "$tmp/override.yaml" "$s" SIGNET_TRUST_DOMAIN)
    [ "$got" = '"bytepunx.com"' ] || fail "$s's SIGNET_TRUST_DOMAIN is $got, not the global value"
  done
  got=$(env_value "$tmp/override.yaml" tower SIGNET_ADDR)
  [ "$got" = '"signet.override.example:9443"' ] || fail "tower's SIGNET_ADDR is $got, not its override"
  got=$(env_value "$tmp/override.yaml" herald SIGNET_ADDR)
  [ "$got" = '"signet.signet.svc.cluster.local:8443"' ] || fail "herald's SIGNET_ADDR is $got, not the global value"
  got=$(env_value "$tmp/override.yaml" keep SIGNET_NAMESPACE)
  [ "$got" = '"keep-ns"' ] || fail "keep's SIGNET_NAMESPACE is $got, not its override"
  grep -q '"keep":{"config":{},"signetNamespace":"keep-ns"' "$tmp/override.yaml" ||
    fail "the hook's config does not give keep its overridden signet namespace"
  grep -q '"herald":{"config":{},"signetNamespace":"authstar-platform"' "$tmp/override.yaml" ||
    fail "the hook's config does not give herald the global signet namespace"
}

# check_required: an empty global.trustDomain or global.signet.addr fails the
# render with a message naming the key.
check_required() {
  for key in global.trustDomain global.signet.addr; do
    if helm template authstar chart --namespace authstar-platform --set "$key=" >/dev/null 2>"$tmp/err"; then
      fail "an empty $key rendered; it must fail"
    fi
    grep -q "$key is required" "$tmp/err" || {
      cat "$tmp/err" >&2
      fail "an empty $key failed without naming it"
    }
  done
}

# check_hook_policies: the hook's config.json carries hook.policies.create, on
# when absent and off only when set false, with the trust domain, the release
# namespace, and the signet namespace ADR-0103's grants are built from.
check_hook_policies() {
  for case in true false absent; do
    if [ "$case" = absent ]; then
      render "$tmp/policies-$case.yaml" --set 'hook.policies=null'
      want=true
    else
      render "$tmp/policies-$case.yaml" --set "hook.policies.create=$case"
      want=$case
    fi
    grep -q "\"policies\":{\"create\":$want,\"releaseNamespace\":\"authstar-platform\",\"signetNamespace\":\"authstar-platform\",\"trustDomain\":\"bytepunx.com\"}" "$tmp/policies-$case.yaml" ||
      fail "with hook.policies.create $case, the hook's config does not carry create $want and the grants' trust domain and namespaces"
  done
  render "$tmp/policies-scope.yaml" --set global.trustDomain=td.example --set global.signet.namespace=signet-ns
  grep -q '"policies":{"create":true,"releaseNamespace":"authstar-platform","signetNamespace":"signet-ns","trustDomain":"td.example"}' "$tmp/policies-scope.yaml" ||
    fail "the hook's policies do not take global.trustDomain and global.signet.namespace"
}

# render_db_init <out> [helm args...]: only the database init Job.
render_db_init() {
  out=$1
  shift
  render "$out" --show-only templates/db-init-job.yaml "$@"
}

# env_source <file> <env name>: the line after "- name: <env name>" in a render,
# trimmed: `value: ...` for a literal, `valueFrom:` for a reference.
env_source() {
  awk -v var="$2" '$0 ~ "- name: " var "$" { getline; sub(/^ */, ""); print; exit }' "$1"
}

# check_db_init_create: by default, and with databases.create true, the database
# Job is a pre-install,pre-upgrade hook before the signet hook that creates each
# missing database on Postgres and ClickHouse.
check_db_init_create() {
  render_db_init "$tmp/db-default.yaml"
  render_db_init "$tmp/db-create.yaml" --set databases.create=true
  diff -u "$tmp/db-default.yaml" "$tmp/db-create.yaml" ||
    fail "databases.create true renders differently from the default"
  f=$tmp/db-default.yaml
  grep -q 'helm.sh/hook: pre-install,pre-upgrade' "$f" || fail "the database Job is not a pre-install,pre-upgrade hook"
  grep -q 'helm.sh/hook-weight: "-5"' "$f" || fail "the database Job does not run before the signet hook"
  grep -q 'CREATE DATABASE \\"${db}\\"' "$f" || fail "the database Job does not create missing Postgres databases"
  grep -q 'CREATE DATABASE IF NOT EXISTS \\"${db}\\"' "$f" || fail "the database Job does not create missing ClickHouse databases"
  grep -q 'is missing on' "$f" && fail "the database Job in create mode fails on a missing database"
  [ "$(env_source "$f" DATABASES)" = 'value: "tower keep herald"' ] || fail "the Postgres databases are not tower, keep, herald"
  grep -q 'value: "chronicle"' "$f" || fail "the ClickHouse database is not chronicle"
  return 0
}

# check_db_init_check: with databases.create false the Job creates nothing and
# fails naming each missing database and the Secret it used.
check_db_init_check() {
  render_db_init "$tmp/db-check.yaml" --set databases.create=false --set databases.adminSecretRef.name=db-admin-test
  f=$tmp/db-check.yaml
  grep -q 'CREATE DATABASE' "$f" && fail "the database Job creates databases with databases.create false"
  [ "$(grep -c 'is missing on .*Secret ${ADMIN_SECRET}' "$f")" = 2 ] ||
    fail "the database Job does not name the missing database and the Secret in both containers"
  [ "$(grep -c 'exit 1' "$f")" = 2 ] || fail "the database Job does not fail on a missing database"
  [ "$(grep -c 'value: "db-admin-test"' "$f")" = 2 ] || fail "ADMIN_SECRET does not name the Secret the Job reads"
}

# check_db_init_credentials: every database credential comes from the named
# Secret by secretKeyRef; no credential value is in the render.
check_db_init_credentials() {
  render_db_init "$tmp/db-cred.yaml" \
    --set databases.adminSecretRef.name=db-admin-test \
    --set databases.adminSecretRef.postgresUserKey=pg-user-key \
    --set databases.adminSecretRef.postgresPasswordKey=pg-password-key \
    --set databases.adminSecretRef.clickhouseUserKey=ch-user-key \
    --set databases.adminSecretRef.clickhousePasswordKey=ch-password-key
  f=$tmp/db-cred.yaml
  for var in PGUSER:pg-user-key PGPASSWORD:pg-password-key CLICKHOUSE_USER:ch-user-key CLICKHOUSE_PASSWORD:ch-password-key; do
    name=${var%%:*}
    key=${var#*:}
    [ "$(env_source "$f" "$name")" = valueFrom: ] || fail "$name is not read from a Secret"
    awk -v var="$name" '$0 ~ "- name: " var "$" { for (i = 0; i < 4; i++) { getline; print } exit }' "$f" >"$tmp/ref"
    grep -q 'name: "db-admin-test"' "$tmp/ref" && grep -q "key: \"$key\"" "$tmp/ref" ||
      fail "$name is not read from key $key of Secret db-admin-test"
  done
  render_default "$tmp/all.yaml"
  if grep -nE 'default:clickhouse|curl .*-u |PGPASSWORD=|X-ClickHouse-Key: [^%]' "$tmp/all.yaml"; then
    fail "a database credential is in the rendered manifests"
  fi
  awk '/- name: (PGPASSWORD|CLICKHOUSE_PASSWORD|PGUSER|CLICKHOUSE_USER)$/ { getline; if ($0 ~ /value:/) { print; bad = 1 } } END { exit bad }' "$tmp/all.yaml" ||
    fail "a database credential is given as a literal value"
}

# check_db_init_names: a database name that is not a plain identifier fails the
# render, naming it.
check_db_init_names() {
  if render_db_init "$tmp/db-bad.yaml" --set 'databases.postgres.databases={tower,bad-name}' 2>"$tmp/err"; then
    fail "a database named bad-name rendered; it must fail"
  fi
  grep -q '"bad-name" is not a plain identifier' "$tmp/err" || {
    cat "$tmp/err" >&2
    fail "a bad database name failed without naming it"
  }
}

# cronjob <file> <name>: the CronJob of that name in a render, as its own document.
cronjob() {
  awk -v want="$2" '
    /^---/ { if (kind == "CronJob" && name == want) printf "%s", doc; doc = ""; kind = ""; name = ""; next }
    { doc = doc $0 "\n" }
    /^kind: / { kind = $2 }
    /^  name: / && name == "" { name = $2 }
    END { if (kind == "CronJob" && name == want) printf "%s", doc }
  ' "$1"
}

# field <file> <key>: the first value of "<key>:" in a file, unquoted.
field() {
  awk -v key="$2" '$1 == key ":" { sub(/^ *[^:]*: */, ""); gsub(/"/, ""); print; exit }' "$1"
}

# check_cronjobs: the default render schedules keep's pricing sync and herald's
# retention purge as the static harness's CronJob manifests ran them, before
# S-0072 deleted them and left the chart the one definition: the same schedule,
# time zone, command, service account, restart policy, and backoff limit, on
# each service's released image. Each expected value is written as field reads
# it, unquoted.
check_cronjobs() {
  render_default "$tmp/cron.yaml"
  for name in keep-pricing-sync herald-retention-purge; do
    cronjob "$tmp/cron.yaml" "$name" >"$tmp/$name.yaml"
    [ -s "$tmp/$name.yaml" ] || fail "the default render has no CronJob $name"
  done
  while IFS='|' read -r name key want; do
    got=$(field "$tmp/$name.yaml" "$key")
    [ "$got" = "$want" ] || fail "$name's $key is $got, not $want"
  done <<'WANT'
keep-pricing-sync|schedule|0 4 * * *
keep-pricing-sync|timeZone|America/New_York
keep-pricing-sync|command|[node, dist/sync-pricing.js]
keep-pricing-sync|serviceAccountName|keep
keep-pricing-sync|restartPolicy|OnFailure
keep-pricing-sync|backoffLimit|2
herald-retention-purge|schedule|0 5 * * *
herald-retention-purge|timeZone|America/New_York
herald-retention-purge|command|[node, dist/purge-retention.js]
herald-retention-purge|serviceAccountName|herald
herald-retention-purge|restartPolicy|OnFailure
herald-retention-purge|backoffLimit|2
WANT
  grep -q 'image: "bytepunx/authstar-keep:v' "$tmp/keep-pricing-sync.yaml" ||
    fail "keep-pricing-sync does not run keep's image at its imageTags release"
  grep -q 'image: "bytepunx/authstar-herald:v' "$tmp/herald-retention-purge.yaml" ||
    fail "herald-retention-purge does not run herald's image at its imageTags release"
  grep -q -- '- name: SIGNET_ADMIN_ADDR' "$tmp/keep-pricing-sync.yaml" ||
    fail "keep-pricing-sync has no SIGNET_ADMIN_ADDR"
  return 0
}

# check_cronjobs_switch: each CronJob's enabled false drops it alone; true and
# absent render it.
check_cronjobs_switch() {
  render "$tmp/cron-keep-off.yaml" --set keep.pricingSync.enabled=false
  [ -z "$(cronjob "$tmp/cron-keep-off.yaml" keep-pricing-sync)" ] || fail "keep.pricingSync.enabled false still renders keep-pricing-sync"
  [ -n "$(cronjob "$tmp/cron-keep-off.yaml" herald-retention-purge)" ] || fail "keep.pricingSync.enabled false drops herald-retention-purge"
  render "$tmp/cron-herald-off.yaml" --set herald.retentionPurge.enabled=false
  [ -z "$(cronjob "$tmp/cron-herald-off.yaml" herald-retention-purge)" ] || fail "herald.retentionPurge.enabled false still renders herald-retention-purge"
  [ -n "$(cronjob "$tmp/cron-herald-off.yaml" keep-pricing-sync)" ] || fail "herald.retentionPurge.enabled false drops keep-pricing-sync"
  render "$tmp/cron-on.yaml" --set keep.pricingSync.enabled=true --set herald.retentionPurge.enabled=true
  render_default "$tmp/cron-default.yaml"
  diff -u "$tmp/cron-default.yaml" "$tmp/cron-on.yaml" || fail "enabled true renders differently from the default"
}

# check_cronjobs_signet: the global signet values, and a service's own override,
# reach the CronJobs' environment; an image tag set on the service wins.
check_cronjobs_signet() {
  render "$tmp/cron-signet.yaml" \
    --set global.signet.namespace=global-ns \
    --set herald.signet.namespace=herald-ns \
    --set keep.image.tag=v9.9.9
  cronjob "$tmp/cron-signet.yaml" keep-pricing-sync >"$tmp/k.yaml"
  cronjob "$tmp/cron-signet.yaml" herald-retention-purge >"$tmp/h.yaml"
  got=$(env_source "$tmp/k.yaml" SIGNET_NAMESPACE)
  [ "$got" = 'value: "global-ns"' ] || fail "keep-pricing-sync's SIGNET_NAMESPACE is $got, not the global value"
  got=$(env_source "$tmp/h.yaml" SIGNET_NAMESPACE)
  [ "$got" = 'value: "herald-ns"' ] || fail "herald-retention-purge's SIGNET_NAMESPACE is $got, not herald's override"
  grep -q 'image: "bytepunx/authstar-keep:v9.9.9"' "$tmp/k.yaml" || fail "keep-pricing-sync does not take keep.image.tag"
}

# deployment <file> <name>: the Deployment of that name in a render, as its own document.
deployment() {
  awk -v want="$2" '
    /^---/ { if (kind == "Deployment" && name == want) printf "%s", doc; doc = ""; kind = ""; name = ""; next }
    { doc = doc $0 "\n" }
    /^kind: / { kind = $2 }
    /^  name: / && name == "" { name = $2 }
    END { if (kind == "Deployment" && name == want) printf "%s", doc }
  ' "$1"
}

# check_pod_extras: a service's hostAliases, podSecurityContext,
# extraContainers, extraVolumes, and extraVolumeMounts render into its own
# Deployment alone, after what the chart renders; empty, the default, they
# render nothing.
check_pod_extras() {
  render_default "$tmp/extras-off.yaml"
  grep -qE '^ *(hostAliases|securityContext):' "$tmp/extras-off.yaml" &&
    fail "the default render has a hostAliases or pod securityContext"
  for svc in chronicle herald keep lookout portcullis steward tower web; do
    cat >"$tmp/extras-$svc.yaml" <<YAML
$svc:
  hostAliases:
    - ip: 127.0.0.1
      hostnames: [jwks.example]
  podSecurityContext:
    sysctls:
      - name: net.ipv4.ip_unprivileged_port_start
        value: "0"
  extraContainers:
    - name: sidecar-test
      image: sidecar:test
  extraVolumes:
    - name: extra-test
      configMap:
        name: extra-test
  extraVolumeMounts:
    - name: extra-test
      mountPath: /etc/extra-test
YAML
    render "$tmp/extras-on-$svc.yaml" -f "$tmp/extras-$svc.yaml"
    deployment "$tmp/extras-on-$svc.yaml" "$svc" >"$tmp/dep-$svc.yaml"
    for want in 'hostAliases:' 'ip: 127.0.0.1' '- jwks.example' 'securityContext:' '- name: net.ipv4.ip_unprivileged_port_start' \
      'name: sidecar-test' 'image: sidecar:test' 'name: extra-test' 'mountPath: /etc/extra-test'; do
      grep -qF -- "$want" "$tmp/dep-$svc.yaml" || fail "$svc's extras do not render '$want' into its Deployment"
    done
    # The service's own container comes first, the sidecar after it; the
    # SPIFFE volume and mount stay, the extras after them.
    awk '/^      containers:/ { c = 1 } c && /^        - / { print; exit }' "$tmp/dep-$svc.yaml" | grep -qx "        - name: $svc" ||
      fail "$svc's own container is not the first after its extraContainers are set"
    awk '/- name: spiffe/ { s = 1 } s && /name: extra-test/ { ok = 1 } END { exit !ok }' "$tmp/dep-$svc.yaml" ||
      fail "$svc's extra volume or mount is not after the SPIFFE one"
    # Only the service's own Deployment changes.
    render_default "$tmp/extras-base.yaml"
    other=herald
    [ "$svc" = herald ] && other=tower
    deployment "$tmp/extras-base.yaml" "$other" >"$tmp/base-other.yaml"
    deployment "$tmp/extras-on-$svc.yaml" "$other" >"$tmp/on-other.yaml"
    diff -u "$tmp/base-other.yaml" "$tmp/on-other.yaml" >/dev/null || fail "$svc's extras change $other's Deployment"
  done
  return 0
}

# check_pull_secret: an empty imagePullSecretName renders no imagePullSecrets
# anywhere; a name renders it in every pod.
check_pull_secret() {
  render "$tmp/pull-none.yaml" --set imagePullSecretName=
  grep -q 'imagePullSecrets' "$tmp/pull-none.yaml" && fail "an empty imagePullSecretName still renders imagePullSecrets"
  render "$tmp/pull-name.yaml" --set imagePullSecretName=pull-test
  # 8 Deployments, 2 CronJobs, the provisioning Job.
  [ "$(grep -c -- '- name: pull-test' "$tmp/pull-name.yaml")" = 11 ] ||
    fail "imagePullSecretName pull-test is not in each of the 11 pods"
}

# check_hook_inputs: the hook's ConfigMap and Secret are pre-install,pre-upgrade
# hooks made before the database Job (-5) and the provisioning Job (0) that
# read them, and removed once the event's hooks have succeeded.
check_hook_inputs() {
  for t in hook-configmap hook-secret; do
    render "$tmp/$t.yaml" --show-only "templates/$t.yaml"
    grep -q 'helm.sh/hook: pre-install,pre-upgrade' "$tmp/$t.yaml" || fail "$t is not a pre-install,pre-upgrade hook"
    grep -q 'helm.sh/hook-weight: "-10"' "$tmp/$t.yaml" || fail "$t is not weighted before the Jobs that read it"
    grep -q 'helm.sh/hook-delete-policy: before-hook-creation,hook-succeeded' "$tmp/$t.yaml" ||
      fail "$t is not replaced on each event and removed once its hooks succeed"
  done
}

# check_admin_upstream: tower's hook config names web's Service in the release
# namespace as provisioning.adminUpstreamBase when the values leave it unset,
# in any namespace (I-0073), with web's port; a value set in tower.config is
# kept, and the rest of tower's provisioning block with it.
check_admin_upstream() {
  helm template authstar chart --namespace other-ns --show-only templates/hook-configmap.yaml >"$tmp/admin-ns.yaml"
  grep -q '"tower":{"config":{"provisioning":{"adminUpstreamBase":"http://web.other-ns.svc.cluster.local:3000"}}' "$tmp/admin-ns.yaml" ||
    fail "in namespace other-ns, tower's hook config does not name web in other-ns as provisioning.adminUpstreamBase"
  render "$tmp/admin-port.yaml" --show-only templates/hook-configmap.yaml --set web.port=4000
  grep -q '"adminUpstreamBase":"http://web.authstar-platform.svc.cluster.local:4000"' "$tmp/admin-port.yaml" ||
    fail "tower's default provisioning.adminUpstreamBase does not take web.port"
  render "$tmp/admin-set.yaml" --show-only templates/hook-configmap.yaml \
    --set tower.config.provisioning.adminUpstreamBase=http://web.elsewhere.example:8080 \
    --set tower.config.provisioning.selfServiceEnabled=true
  grep -q '"tower":{"config":{"provisioning":{"adminUpstreamBase":"http://web.elsewhere.example:8080","selfServiceEnabled":true}}' "$tmp/admin-set.yaml" ||
    fail "a provisioning.adminUpstreamBase set in tower.config is not kept as given"
  render "$tmp/admin-merge.yaml" --show-only templates/hook-configmap.yaml --set tower.config.provisioning.selfServiceEnabled=true
  grep -q '"tower":{"config":{"provisioning":{"adminUpstreamBase":"http://web.authstar-platform.svc.cluster.local:3000","selfServiceEnabled":true}}' "$tmp/admin-merge.yaml" ||
    fail "the default provisioning.adminUpstreamBase drops the rest of tower's provisioning config"
}

check_baseline
check_admin_upstream
check_old_values
check_override
check_required
check_hook_policies
check_db_init_create
check_db_init_check
check_db_init_credentials
check_db_init_names
check_cronjobs
check_cronjobs_switch
check_cronjobs_signet
check_pod_extras
check_pull_secret
check_hook_inputs
echo "render.test.sh: ok"
