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

check_baseline
check_old_values
check_override
check_required
check_hook_policies
echo "render.test.sh: ok"
