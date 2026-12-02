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

# The default render: the chart's own values.yaml, with the hook's admin address
# set to the services' signet admin address.
render_default() {
  render "$1" --set hook.signetAdminAddr=signet.signet.svc.cluster.local:8444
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

check_baseline
echo "render.test.sh: ok"
