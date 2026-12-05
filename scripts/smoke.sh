#!/usr/bin/env sh
# Smoke tests: end-to-end paths through the whole system. Run after integration passes (`make smoke`).
# The golden-path scenario in integration/ runs against a namespace the kluster deploy made: a story's,
# from `flai kluster deploy S-nnnn` (scripts/kluster-deploy.sh, which installs the chart with
# integration/values/kluster.yaml), named by KLUSTER_NAMESPACE or FLAI_KLUSTER_NAMESPACE; or, with
# neither, authstar, which main is promoted into.
set -eu
cd "$(dirname "$0")/.."
ns="${KLUSTER_NAMESPACE:-${FLAI_KLUSTER_NAMESPACE:-authstar}}"
command -v kubectl >/dev/null 2>&1 || { echo "smoke.sh: kubectl not found; the smoke tier needs the kluster cluster integration/README.md describes" >&2; exit 2; }
kubectl get ns "$ns" >/dev/null 2>&1 || { echo "smoke.sh: namespace $ns is not reachable; deploy it with flai kluster deploy S-nnnn and name it in KLUSTER_NAMESPACE, as integration/README.md describes" >&2; exit 2; }
exec integration/scripts/scenario-golden-path.sh "$@"
