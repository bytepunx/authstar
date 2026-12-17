#!/usr/bin/env sh
# Build one component's image for a kluster deploy (the kluster block's components,
# design/system/kluster.md in system-flow), tagged FLAI_KLUSTER_TAG, and list its
# reference, one a line, in the file FLAI_KLUSTER_IMAGES names.
#   kluster-build.sh <component>
# The component is one of the eight services, or `hook`, the chart's
# signet-provisioning hook (chart/hook), built as
# docker.io/bytepunx/authstar-chart-hook, the repository chart/values.yaml names.
# It may come from FLAI_KLUSTER_COMPONENT instead; the argument wins.
# Every component's Dockerfile copies only from its own folder (no `file:`
# dependency and no COPY of a sibling), so each builds with its own folder as the
# context.
#
# A build whose output names a transient failure runs again: a registry failure,
# such as Docker Hub's token endpoint dropping the connection while a base image's
# metadata loads (I-0026), a DNS lookup of the registry failing while the resolver
# is out (I-0053), or a host short of memory, whose kernel answers ENOMEM as docker
# reads its context metadata (I-0097). It runs at most KLUSTER_BUILD_ATTEMPTS
# attempts (default 3), with KLUSTER_BUILD_RETRY_DELAY seconds before the second
# (default 5), doubling after each. Any other failure fails at once with the
# build's exit code. The image is listed only once a build passes.
set -eu
cd "$(dirname "$0")/.."

die() { echo "kluster-build.sh: $*" >&2; exit 2; }

service="${1:-${FLAI_KLUSTER_COMPONENT:-}}"
[ -n "$service" ] || die "no component given: pass one of tower, keep, herald, lookout, chronicle, steward, web, portcullis, hook, or set FLAI_KLUSTER_COMPONENT"

case "$service" in
  tower|keep|herald|lookout|chronicle|steward|web|portcullis)
    context="$service"
    ref_name="authstar-$service" ;;
  hook)
    context="chart/hook"
    ref_name="authstar-chart-hook" ;;
  *) die "unknown component '$service': expected one of tower, keep, herald, lookout, chronicle, steward, web, portcullis, hook" ;;
esac

[ -n "${FLAI_KLUSTER_TAG:-}" ] || die "FLAI_KLUSTER_TAG is not set: flai sets it for a kluster build, such as s-0019-<commit>"
[ -n "${FLAI_KLUSTER_IMAGES:-}" ] || die "FLAI_KLUSTER_IMAGES is not set: flai names the file the build lists its image in"
command -v docker > /dev/null 2>&1 || die "docker is not on PATH"

attempts="${KLUSTER_BUILD_ATTEMPTS:-3}"
delay="${KLUSTER_BUILD_RETRY_DELAY:-5}"
case "$attempts" in ''|*[!0-9]*|0) die "KLUSTER_BUILD_ATTEMPTS is '$attempts': give a whole number of 1 or more" ;; esac
case "$delay" in ''|*[!0-9]*) die "KLUSTER_BUILD_RETRY_DELAY is '$delay': give a whole number of seconds" ;; esac

# Lines a registry or the network gives when a pull fails for a reason a later
# attempt can pass: a dropped or timed-out connection, rate limiting, a 5xx, or a
# DNS lookup of the registry that fails while the resolver is out (I-0053). A
# mistyped registry fails the lookup too, and costs the remaining attempts. Also
# the host's kernel answering ENOMEM while memory is short, as in docker's
# "readdirent ~/.docker/contexts/meta/<id>: cannot allocate memory", which passes
# once memory is freed (I-0097).
transient='failed to fetch oauth token|no such host|cannot allocate memory|Temporary failure in name resolution|server misbehaving|unexpected EOF|connection reset by peer|TLS handshake timeout|i/o timeout|429 Too Many Requests|toomanyrequests|(status|status code|HTTP status):? 5[0-9][0-9]|50[0-9] (Internal Server Error|Bad Gateway|Service Unavailable|Gateway Timeout)'

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
log="$work/build.log"
status="$work/build.status"

ref="docker.io/bytepunx/${ref_name}:${FLAI_KLUSTER_TAG}"
attempt=1
while :; do
  echo "kluster-build.sh: building $ref from $context/Dockerfile (attempt $attempt of $attempts)" >&2
  # The build's output streams to stderr and into the log; its exit code goes to
  # a file, since the pipeline's own status is tee's.
  { docker build -t "$ref" -f "$context/Dockerfile" "$context" 2>&1 && echo 0 > "$status" || echo "$?" > "$status"; } | tee "$log" >&2
  code="$(cat "$status")"
  [ "$code" -ne 0 ] || break

  matched="$(grep -E -m 1 "$transient" "$log" || true)"
  if [ -z "$matched" ]; then
    echo "kluster-build.sh: building $ref failed with exit $code, not a transient failure; not retrying" >&2
    exit "$code"
  fi
  if [ "$attempt" -ge "$attempts" ]; then
    echo "kluster-build.sh: building $ref failed with exit $code after $attempts attempts on a transient failure: $matched" >&2
    exit "$code"
  fi
  echo "kluster-build.sh: attempt $attempt of $attempts failed on a transient failure, retrying in ${delay}s: $matched" >&2
  sleep "$delay"
  delay=$((delay * 2))
  attempt=$((attempt + 1))
done

echo "$ref" >> "$FLAI_KLUSTER_IMAGES"
echo "kluster-build.sh: built $ref, listed in $FLAI_KLUSTER_IMAGES" >&2
