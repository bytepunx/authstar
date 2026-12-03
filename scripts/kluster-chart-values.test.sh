#!/usr/bin/env sh
# Behavior test for scripts/kluster-chart-values.sh: for the default namespace
# and a story's, in a scratch FLAI_KLUSTER_STATE, it writes the namespace's chart
# values, renders chart/ with helm template over integration/values/kluster.yaml,
# and checks that the hook's ConfigMap and Secret carry, for each service, the
# config keys and secret names scripts/kluster-signet-push.mjs's dry run lists
# for a push of the same state, with the namespace's own hosts, databases,
# RabbitMQ URL, and operator tokens; that every authstar image carries the tag;
# that the database Job names the prefixed databases; that the workloads run
# the harness's TLS front, the namespace's hosts, and no pull Secret; and that a
# second run keeps every secret value. Needs sh, node, and helm; no cluster.
#   kluster-chart-values.test.sh
# Prints one line per case and exits non-zero when any fails.
set -eu
cd "$(dirname "$0")/.."

command -v helm >/dev/null 2>&1 || { echo "kluster-chart-values.test.sh: helm is not on PATH; install Helm 3 (design/tech/helm.md)" >&2; exit 2; }
command -v node >/dev/null 2>&1 || { echo "kluster-chart-values.test.sh: node is not on PATH" >&2; exit 2; }

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
failed=0
fail() { echo "FAIL $case_name: $*"; failed=1; }

tag=test-tag-0071

# hook_json <render> <key> prints the one-line JSON document the hook's
# ConfigMap or Secret holds under <key> (config.json or secrets.json).
hook_json() {
  awk -v key="  $2: |" '$0 == key { want = 1; next } want && NF { print; exit }' "$1" | sed 's/^[[:space:]]*//'
}

# deployment <render> <name> prints the Deployment of that name in a render.
deployment() {
  awk -v want="$2" '
    /^---/ { if (kind == "Deployment" && name == want) printf "%s", doc; doc = ""; kind = ""; name = ""; next }
    { doc = doc $0 "\n" }
    /^kind: / { kind = $2 }
    /^  name: / && name == "" { name = $2 }
    END { if (kind == "Deployment" && name == want) printf "%s", doc }
  ' "$1"
}

# check_namespace <namespace> <prefix> runs every case for one namespace.
check_namespace() {
  ns="$1"
  prefix="$2"
  state="$work/$ns"
  mkdir -p "$state"
  amqp="amqp://$ns:pw-$ns@rabbitmq.rabbitmq.svc.cluster.local:5672/$ns"
  printf '%s\n' "$amqp" > "$state/amqp-url"
  set -- env FLAI_KLUSTER_NAMESPACE="$ns" FLAI_KLUSTER_PREFIX="$prefix" FLAI_KLUSTER_TAG="$tag" \
    FLAI_KLUSTER_STATE="$state" KLUSTER_DRY_RUN=""

  case_name="$ns: writes the values, mode 0600, and prints only their path"
  if ! "$@" sh scripts/kluster-chart-values.sh > "$work/out" 2> "$work/err"; then
    fail "exit non-zero: $(cat "$work/err")"
    return
  fi
  [ "$(cat "$work/out")" = "$state/chart-values.yaml" ] || fail "printed '$(cat "$work/out")', want $state/chart-values.yaml"
  [ "$(stat -c %a "$state/chart-values.yaml")" = 600 ] || fail "mode $(stat -c %a "$state/chart-values.yaml"), want 600"
  if grep -q "$(sed -n 's/^TOWER_OPERATOR_TOKEN=//p' "$state/tokens.env")" "$work/out" "$work/err"; then
    fail "printed tower's operator token"
  fi
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="$ns: helm template renders the chart with the shared and namespace values"
  if ! helm template authstar chart --namespace "$ns" -f integration/values/kluster.yaml \
    -f "$state/chart-values.yaml" > "$work/render.yaml" 2> "$work/err"; then
    fail "helm template failed: $(cat "$work/err")"
    return
  fi
  hook_json "$work/render.yaml" config.json > "$work/config.json"
  hook_json "$work/render.yaml" secrets.json > "$work/secrets.json"
  [ -s "$work/config.json" ] && [ -s "$work/secrets.json" ] || fail "the render holds no hook config.json or secrets.json"
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="$ns: the hook's config and secrets match what a push of the same state writes"
  "$@" KLUSTER_DRY_RUN=1 TOWER_OPERATOR_TOKEN=unused HERALD_OPERATOR_TOKEN=unused \
    node scripts/kluster-signet-push.mjs > "$work/push.txt"
  if ! node - "$ns" "$prefix" "$work/push.txt" "$work/config.json" "$work/secrets.json" "$state/tokens.env" "$amqp" <<'EOF'
const { readFileSync } = require('node:fs')
const [ns, prefix, pushFile, configFile, secretsFile, tokensFile, amqp] = process.argv.slice(2)
const push = readFileSync(pushFile, 'utf8')
const config = JSON.parse(readFileSync(configFile, 'utf8'))
const secrets = JSON.parse(readFileSync(secretsFile, 'utf8')).services
const tokens = Object.fromEntries(readFileSync(tokensFile, 'utf8').trim().split('\n').map((l) => l.split('=')))
const problems = []
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())
// The push's dry run: one block per bundle, its secret names and its config file.
const blocks = push.split(/^--- bundle /m).slice(1)
if (blocks.length !== 8) problems.push(`the push lists ${blocks.length} bundles, want 8`)
for (const block of blocks) {
  const svc = block.slice(0, block.indexOf('\n')).split('/')[1]
  const names = block.match(/^secrets: (.*)$/m)[1]
  const pushed = names.startsWith('(none') ? [] : names.split(', ')
  const text = block.slice(block.indexOf(':\n', block.indexOf('config/')) + 2, block.indexOf('+ SyncBundle'))
  const keys = [...text.matchAll(/^([A-Za-z_][A-Za-z0-9_]*):/gm)].map((m) => m[1])
  const c = config.services[svc]
  const s = secrets[svc]
  if (!c || !s) { problems.push(`${svc}: no hook entry`); continue }
  if (c.signetNamespace !== ns || s.signetNamespace !== ns) problems.push(`${svc}: signetNamespace ${c.signetNamespace}/${s.signetNamespace}, want ${ns}`)
  if (!same(Object.keys(s.secrets ?? {}), pushed)) problems.push(`${svc}: hook secrets [${Object.keys(s.secrets ?? {})}], push secrets [${pushed}]`)
  if (!same(Object.keys(c.config ?? {}), keys)) problems.push(`${svc}: hook config keys [${Object.keys(c.config ?? {})}], push config keys [${keys}]`)
  for (const [name, value] of Object.entries(s.secrets ?? {})) {
    if (name === 'dbConnectionString' && !value.includes(`/${prefix}${svc}?`)) problems.push(`${svc}: dbConnectionString names no ${prefix}${svc}`)
    if (name === 'rabbitmqUrl' && value !== amqp) problems.push(`${svc}: rabbitmqUrl is not the namespace's`)
    if (name === 'operatorToken' && value !== tokens[`${svc.toUpperCase()}_OPERATOR_TOKEN`]) problems.push(`${svc}: operatorToken is not tokens.env's`)
  }
}
if (ns !== 'authstar' && JSON.stringify(config.services).includes('.authstar.svc.cluster.local')) problems.push('a config still names a host in namespace authstar')
if (config.services.chronicle.config.clickhouseDatabase !== `${prefix}chronicle`) problems.push(`chronicle's clickhouseDatabase is ${config.services.chronicle.config.clickhouseDatabase}, want ${prefix}chronicle`)
const p = config.policies
if (p.signetNamespace !== ns || p.releaseNamespace !== ns || p.trustDomain !== 'authstar.cluster.local') problems.push(`policies ${JSON.stringify(p)}`)
if (problems.length) { console.log(problems.join('\n')); process.exit(1) }
EOF
  then
    fail "see above"
  fi
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="$ns: every authstar image carries the tag, and the database Job the prefixed names"
  others="$(grep -E '^[[:space:]]*image: "?docker.io/bytepunx/authstar-' "$work/render.yaml" | grep -v ":$tag\"\?\$" || true)"
  [ -z "$others" ] || fail "images without tag $tag: $others"
  count="$(grep -cE '^[[:space:]]*image: "?docker.io/bytepunx/authstar-' "$work/render.yaml")"
  [ "$count" -ge 9 ] || fail "$count authstar images, want the eight services and the hook at least"
  grep -q "value: \"${prefix}tower ${prefix}keep ${prefix}herald\"" "$work/render.yaml" || fail "the database Job does not name ${prefix}tower ${prefix}keep ${prefix}herald"
  grep -q "value: \"${prefix}chronicle\"" "$work/render.yaml" || fail "the database Job does not name ${prefix}chronicle"
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="$ns: the workloads run what the harness manifests run: TLS front, the namespace's hosts, no pull Secret"
  grep -q 'imagePullSecrets' "$work/render.yaml" && fail "the render names imagePullSecrets; the kluster has no pull Secret"
  grep -n 'authstar-platform' "$work/render.yaml" && fail "the render still names authstar-platform"
  grep -nE 'chronicle-secrets|lookout-secrets' "$work/render.yaml" && fail "the render reads a Secret the kluster lacks"
  for svc in chronicle keep web; do
    deployment "$work/render.yaml" "$svc" > "$work/dep.yaml"
    for want in 'name: tls-front' "image: docker.io/bytepunx/authstar-$svc:$tag" '- authstar.acme.authstar.app' \
      'name: net.ipv4.ip_unprivileged_port_start' 'name: chronicle-tls-front' 'secretName: authstar-tls' \
      'mountPath: /etc/authstar-tls-ca' 'mountPath: /etc/tls-front' 'value: /etc/authstar-tls-ca/ca.crt'; do
      grep -qF -- "$want" "$work/dep.yaml" || fail "$svc's Deployment lacks '$want'"
    done
  done
  for svc in herald lookout portcullis steward tower; do
    deployment "$work/render.yaml" "$svc" | grep -q 'tls-front' && fail "$svc runs a TLS front; only chronicle, keep, and web do"
  done
  deployment "$work/render.yaml" steward > "$work/dep.yaml"
  for want in "https://tower.$ns.svc.cluster.local:8080" "http://herald.$ns.svc.cluster.local:8080"; do
    grep -qF "$want" "$work/dep.yaml" || fail "steward's env does not name $want"
  done
  deployment "$work/render.yaml" web > "$work/dep.yaml"
  for want in "https://tower.$ns.svc.cluster.local:8080" "http://keep.$ns.svc.cluster.local:8080" \
    "http://chronicle.$ns.svc.cluster.local:3000"; do
    grep -qF "$want" "$work/dep.yaml" || fail "web's env does not name $want"
  done
  [ "$failed" -eq 0 ] && echo "ok   $case_name"

  case_name="$ns: a second run keeps every secret value"
  cp "$work/secrets.json" "$work/secrets-1.json"
  "$@" sh scripts/kluster-chart-values.sh > /dev/null 2>&1 || fail "second run failed"
  helm template authstar chart --namespace "$ns" -f integration/values/kluster.yaml \
    -f "$state/chart-values.yaml" > "$work/render.yaml"
  hook_json "$work/render.yaml" secrets.json > "$work/secrets.json"
  cmp -s "$work/secrets-1.json" "$work/secrets.json" || fail "the secrets changed between runs"
  [ "$failed" -eq 0 ] && echo "ok   $case_name"
}

check_namespace authstar ""
check_namespace s-0071 s_0071_

case_name="a story namespace with an empty prefix: refused"
mkdir -p "$work/refused"
printf 'amqp://x\n' > "$work/refused/amqp-url"
if FLAI_KLUSTER_NAMESPACE=s-0071 FLAI_KLUSTER_PREFIX="" FLAI_KLUSTER_TAG="$tag" FLAI_KLUSTER_STATE="$work/refused" \
  sh scripts/kluster-chart-values.sh > /dev/null 2> "$work/err"; then
  fail "exit 0, want a refusal"
fi
[ ! -e "$work/refused/chart-values.yaml" ] || fail "wrote values anyway"
[ "$failed" -eq 0 ] && echo "ok   $case_name"

case_name="no amqp-url in the state: refused, naming it"
mkdir -p "$work/no-amqp"
if FLAI_KLUSTER_NAMESPACE=s-0071 FLAI_KLUSTER_PREFIX=s_0071_ FLAI_KLUSTER_TAG="$tag" FLAI_KLUSTER_STATE="$work/no-amqp" \
  sh scripts/kluster-chart-values.sh > /dev/null 2> "$work/err"; then
  fail "exit 0, want a refusal"
fi
grep -q amqp-url "$work/err" || fail "the refusal does not name amqp-url: $(cat "$work/err")"
[ "$failed" -eq 0 ] && echo "ok   $case_name"

exit "$failed"
