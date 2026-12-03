#!/usr/bin/env sh
# Write one kluster namespace's chart values, for scripts/kluster-deploy.sh's
# helm upgrade --install of chart/, layered over integration/values/kluster.yaml:
#   kluster-chart-values.sh [namespace]
# The namespace defaults to FLAI_KLUSTER_NAMESPACE; an argument sets it.
# Writes $FLAI_KLUSTER_STATE/chart-values.yaml, mode 0600, and prints its path:
# global.signet.namespace, every image's tag FLAI_KLUSTER_TAG, the databases
# with FLAI_KLUSTER_PREFIX, and each service's config and secrets as
# scripts/kluster-signet-push.mjs builds them for a push (its
# KLUSTER_SIGNET_OUTPUT mode), so the chart's hook writes the same bundles.
# The file holds the namespace's secrets: it stays under FLAI_KLUSTER_STATE,
# outside the checkout, and is never printed.
#
# Reads $FLAI_KLUSTER_STATE/amqp-url, which the deploy writes when it makes the
# namespace's RabbitMQ vhost and user. Keeps the namespace's operator tokens in
# $FLAI_KLUSTER_STATE/tokens.env and the fresh keys of its secrets in
# $FLAI_KLUSTER_STATE/signet-secrets.json, each made once and reused, so a
# redeploy writes the same values. Needs node and bash, and no cluster.
set -eu
cd "$(dirname "$0")/.."
. scripts/lib-kluster.sh

[ $# -le 1 ] || kluster_die "too many arguments; usage: kluster-chart-values.sh [namespace]"
[ $# -eq 0 ] || FLAI_KLUSTER_NAMESPACE="$1"
for var in FLAI_KLUSTER_NAMESPACE FLAI_KLUSTER_TAG FLAI_KLUSTER_STATE; do
  eval "val=\${$var:-}"
  [ -n "$val" ] || kluster_die "$var is not set; flai sets it, or set it to run this by hand"
done
[ "${FLAI_KLUSTER_PREFIX+set}" = set ] \
  || kluster_die "FLAI_KLUSTER_PREFIX is not set; flai sets it, empty for the default namespace"
if [ -z "$FLAI_KLUSTER_PREFIX" ] && ! kluster_is_default; then
  kluster_die "FLAI_KLUSTER_PREFIX is empty for namespace $FLAI_KLUSTER_NAMESPACE; only $KLUSTER_DEFAULT_NAMESPACE has no prefix"
fi
kluster_need node bash openssl
mkdir -p "$FLAI_KLUSTER_STATE"
[ -s "$FLAI_KLUSTER_STATE/amqp-url" ] \
  || kluster_die "$FLAI_KLUSTER_STATE/amqp-url is missing; scripts/kluster-deploy.sh writes it when it makes the namespace's vhost"

# The namespace's operator tokens, made once, as scripts/kluster-signet.sh
# makes them; the golden path reads them from here.
tokens="$FLAI_KLUSTER_STATE/tokens.env"
if [ ! -s "$tokens" ]; then
  (umask 077 && printf 'TOWER_OPERATOR_TOKEN=%s\nHERALD_OPERATOR_TOKEN=%s\n' \
    "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" > "$tokens")
fi
# shellcheck source=/dev/null
. "$tokens"
export TOWER_OPERATOR_TOKEN HERALD_OPERATOR_TOKEN

values="$FLAI_KLUSTER_STATE/chart-values.yaml"
(umask 077 && FLAI_KLUSTER_NAMESPACE="$FLAI_KLUSTER_NAMESPACE" FLAI_KLUSTER_PREFIX="$FLAI_KLUSTER_PREFIX" \
  FLAI_KLUSTER_TAG="$FLAI_KLUSTER_TAG" FLAI_KLUSTER_STATE="$FLAI_KLUSTER_STATE" \
  KLUSTER_DEFAULT_NAMESPACE="$KLUSTER_DEFAULT_NAMESPACE" KLUSTER_SIGNET_OUTPUT="$values" \
  node scripts/kluster-signet-push.mjs) \
  || kluster_die "could not write the chart values of $FLAI_KLUSTER_NAMESPACE; scripts/kluster-signet-push.mjs's error is above"
printf '%s\n' "$values"
