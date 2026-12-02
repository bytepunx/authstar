#!/usr/bin/env sh
# Maps a component release tag, as `flai release --pending` makes it, to the image
# it publishes: release-images.yml runs it on every `*/v*` tag push.
#   release-image.sh <tag>
# For `<name>/vX.Y.Z` (an optional semver pre-release suffix allowed) naming one of
# the eight services or `hook`, it prints one key=value line each for component,
# dockerfile, context, image, version, and platforms, the form $GITHUB_OUTPUT takes.
# For a tag naming any other component (`integration/v*`, `typescript/v*`), or one
# with no `<name>/` at all (`core-v*`), it prints nothing and exits 0: that tag
# publishes no image. A tag naming a component it publishes with a version that is
# not vX.Y.Z exits 2 naming the tag. design/system/release.md is the table of what
# each tag publishes; keep the two in step.
set -eu

registry=docker.io/bytepunx

if [ "$#" -ne 1 ] || [ -z "$1" ]; then
  echo "release-image.sh: usage: release-image.sh <component>/vX.Y.Z" >&2
  exit 2
fi
tag="$1"

case "$tag" in
  */*) ;;
  *) exit 0 ;;
esac
name="${tag%%/*}"
version="${tag#*/}"

case "$name" in
  chronicle | herald | keep | lookout | steward | tower | web)
    context="$name"
    image="$registry/authstar-$name"
    platforms=linux/amd64,linux/arm64
    ;;
  portcullis)
    # Its emulated arm64 build is too slow for a hosted runner, as in ci.yml.
    context=portcullis
    image="$registry/authstar-portcullis"
    platforms=linux/amd64
    ;;
  hook)
    context=chart/hook
    image="$registry/authstar-chart-hook"
    platforms=linux/amd64,linux/arm64
    ;;
  *) exit 0 ;;
esac

# vMAJOR.MINOR.PATCH, numbers without leading zeros, then an optional pre-release.
if ! printf '%s\n' "$version" |
  grep -Eq '^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(-[0-9A-Za-z.-]+)?$'; then
  echo "release-image.sh: tag \"$tag\" names $name but its version \"$version\" is not vX.Y.Z; tag the release with flai release --pending" >&2
  exit 2
fi

printf 'component=%s\n' "$name"
printf 'dockerfile=%s/Dockerfile\n' "$context"
printf 'context=%s\n' "$context"
printf 'image=%s\n' "$image"
printf 'version=%s\n' "$version"
printf 'platforms=%s\n' "$platforms"
