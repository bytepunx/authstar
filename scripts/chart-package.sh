#!/usr/bin/env sh
# Packages the chart under chart/ as authstar-<version>.tgz, the artifact
# release-chart.yml pushes on a chart/vX.Y.Z tag (design/system/release.md).
#   chart-package.sh <version> [<out-dir>]
# <version> is the chart's semver, X.Y.Z with an optional pre-release suffix; a
# leading v is accepted and dropped, so the tag's version (v0.2.0) can be given
# as it is. It works on the git repository of the current directory: it copies
# that checkout's chart/ (without hook/node_modules and hook/dist) into a scratch
# folder and, in the copy only:
#   - sets Chart.yaml's version and appVersion to <version>;
#   - stamps each entry of values.yaml's imageTags (the eight services and the
#     hook) with the newest <name>/vX.Y.Z tag reachable from HEAD, final
#     releases only: a pre-release tag is never a default. A component with no
#     such tag fails the package (exit 2), naming it;
#   - regenerates manifest.json from the stamped images with
#     `node tools/aggregate-manifest.mjs --require-images --wait <seconds>`, which
#     first reads all nine default images anonymously and fails naming each one
#     it cannot read once <seconds> have passed (I-0070). The seconds are
#     CHART_PACKAGE_IMAGE_WAIT, a whole number, default 0: release-chart.yml sets
#     it so a release waits for the images its tags are still building.
#     CHART_PACKAGE_AGGREGATE replaces that command (run with sh -c in the copy's
#     chart folder, given --require-images --wait <seconds> as "$@"), as the test
#     does to stay offline;
# then runs helm package into <out-dir> (default: the current directory) and
# prints the package's path on stdout. Progress goes to stderr.
# Needs git, helm, and, for the default aggregation, node, yq, and crane.
set -eu

components="chronicle herald keep lookout portcullis steward tower web hook"

die() {
  code="$1"
  shift
  echo "chart-package.sh: $*" >&2
  exit "$code"
}

if [ "$#" -lt 1 ] || [ "$#" -gt 2 ] || [ -z "$1" ]; then
  die 2 "usage: chart-package.sh <version> [<out-dir>]"
fi
version="${1#v}"
out="${2:-.}"
wait="${CHART_PACKAGE_IMAGE_WAIT:-0}"

case "$wait" in
  '' | *[!0-9]*) die 2 "CHART_PACKAGE_IMAGE_WAIT \"$wait\" is not a whole number of seconds" ;;
esac

# MAJOR.MINOR.PATCH, numbers without leading zeros, then an optional pre-release.
if ! printf '%s\n' "$version" |
  grep -Eq '^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(-[0-9A-Za-z.-]+)?$'; then
  die 2 "version \"$1\" is not X.Y.Z (or vX.Y.Z); give the chart's release tag's version"
fi

root="$(git rev-parse --show-toplevel)" || die 2 "not in a git repository"
[ -f "$root/chart/Chart.yaml" ] || die 2 "$root has no chart/Chart.yaml"

mkdir -p "$out"
out="$(cd "$out" && pwd)"

scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT INT TERM

echo "chart-package.sh: copying $root/chart" >&2
tar -C "$root" --exclude=chart/hook/node_modules --exclude=chart/hook/dist -cf - chart |
  tar -C "$scratch" -xf -
chart="$scratch/chart"

# Chart.yaml: the version and appVersion lines, in place.
sed -e "s/^version:.*/version: $version/" -e "s/^appVersion:.*/appVersion: \"$version\"/" \
  "$chart/Chart.yaml" >"$scratch/Chart.yaml"
mv "$scratch/Chart.yaml" "$chart/Chart.yaml"
name="$(sed -n 's/^name:[[:space:]]*//p' "$chart/Chart.yaml")"

# values.yaml: one `  <name>: vX.Y.Z` line per component under imageTags.
for c in $components; do
  tag="$(git -C "$root" tag --merged HEAD --list "$c/v*" --sort=-v:refname |
    grep -E "^$c/v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$" | head -n 1 || true)"
  [ -n "$tag" ] || die 2 "component $c has no $c/vX.Y.Z release tag reachable from HEAD; release it with flai release --pending first"
  image_tag="${tag#*/}"
  awk -v key="$c" -v val="$image_tag" '
    /^imageTags:/ { inblock = 1; print; next }
    inblock && /^[^[:space:]#]/ { inblock = 0 }
    inblock && $0 ~ "^[[:space:]]+" key ":" { sub(/:.*/, ": " val); found = 1 }
    { print }
    END { if (!found) exit 3 }
  ' "$chart/values.yaml" >"$scratch/values.yaml" ||
    die 2 "chart/values.yaml has no imageTags.$c line to stamp"
  mv "$scratch/values.yaml" "$chart/values.yaml"
  echo "chart-package.sh: imageTags.$c = $image_tag ($tag)" >&2
done

echo "chart-package.sh: regenerating manifest.json" >&2
# The command takes its arguments as "$@", so a replacement sees them too.
# shellcheck disable=SC2016
aggregate="${CHART_PACKAGE_AGGREGATE:-}"
[ -n "$aggregate" ] || aggregate='node tools/aggregate-manifest.mjs "$@"'
(cd "$chart" && sh -c "$aggregate" aggregate --require-images --wait "$wait") >&2 ||
  die 1 "regenerating manifest.json failed; see above"

helm package "$chart" --destination "$out" >&2
printf '%s/%s-%s.tgz\n' "$out" "$name" "$version"
