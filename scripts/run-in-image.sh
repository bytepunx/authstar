#!/usr/bin/env sh
# Runs a command in a project directory inside a pinned Docker image, so a test tier
# needs no toolchain on the host (tooling.md).
#   run-in-image.sh [-e NAME=VALUE]... <image> <project-dir> <command> [arg...]
# <image> must carry a tag other than `latest`, or a digest (`@sha256:...`): every tier
# pins its toolchain. <project-dir> is relative to the repository root.
# The repository is mounted at /work and the command runs in /work/<project-dir>, as
# the host's user and group, so files it writes are not root's. A named volume per
# image, `authstar-cache-<image>`, is mounted at /cache, and HOME is /cache and
# XDG_CACHE_HOME /cache/.cache, so the toolchain's package cache lasts between runs
# and a second run downloads nothing. A new volume is handed to the host's user once,
# with the image's own chown. Each -e is passed to the container, for a toolchain
# whose cache lives elsewhere (CARGO_HOME=/cache/cargo, GEM_HOME=/cache/gem).
# Exits with the command's status; 2 on a usage error or an unpinned image; 127 when
# docker is missing.
set -eu

me=run-in-image.sh

usage() {
  echo "usage: $me [-e NAME=VALUE]... <image> <project-dir> <command> [arg...]" >&2
  exit 2
}

# quote <word> prints the word single-quoted for eval.
quote() {
  printf "'%s'" "$(printf '%s' "$1" | sed "s/'/'\\\\''/g")"
}

envargs=""
while [ $# -gt 0 ]; do
  case "$1" in
    -e)
      [ $# -ge 2 ] || usage
      case "$2" in
        [A-Za-z_]*=*) ;;
        *) echo "$me: -e wants NAME=VALUE, got '$2'" >&2; exit 2 ;;
      esac
      envargs="$envargs -e $(quote "$2")"
      shift 2
      ;;
    --) shift; break ;;
    -*) echo "$me: unknown option '$1'" >&2; usage ;;
    *) break ;;
  esac
done
[ $# -ge 3 ] || usage

image="$1"
project="$2"
shift 2

case "$image" in
  *@sha256:*) ;;
  *)
    tail="${image##*/}"
    case "$tail" in
      *:latest)
        echo "$me: image '$image' is tagged latest, which moves: pin a version tag or a digest" >&2
        exit 2
        ;;
      *:?*) ;;
      *)
        echo "$me: image '$image' has no tag or digest: pin one, such as node:24-alpine or image@sha256:..." >&2
        exit 2
        ;;
    esac
    ;;
esac

case "$project" in
  /*) echo "$me: project directory '$project' must be relative to the repository root" >&2; exit 2 ;;
  ..|../*|*/..|*/../*) echo "$me: project directory '$project' must stay inside the repository" >&2; exit 2 ;;
esac

root="$(cd "$(dirname "$0")/.." && pwd)"
if [ ! -d "$root/$project" ]; then
  echo "$me: project directory '$project' does not exist under $root" >&2
  exit 2
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "$me: docker is not on PATH: install Docker (https://docs.docker.com/engine/install/) and start its daemon" >&2
  exit 127
fi

uid="$(id -u)"
gid="$(id -g)"
volume="authstar-cache-$(printf '%s' "$image" | tr -c 'A-Za-z0-9_.-' '-')"
# workdir is read by the eval below, which shellcheck cannot see into.
# shellcheck disable=SC2034
case "$project" in
  .|./) workdir=/work ;;
  *) workdir="/work/${project%/}" ;;
esac

if ! docker volume inspect "$volume" >/dev/null 2>&1; then
  docker volume create "$volume" >/dev/null
  docker run --rm --user 0:0 -v "$volume:/cache" --entrypoint chown "$image" "$uid:$gid" /cache
fi

tty=""
[ ! -t 0 ] || tty="-t"

cmd=""
for word in "$@"; do
  cmd="$cmd $(quote "$word")"
done

eval "exec docker run --rm -i $tty --user \"\$uid:\$gid\" \
  -v \"\$root:/work\" -w \"\$workdir\" -v \"\$volume:/cache\" \
  -e HOME=/cache -e XDG_CACHE_HOME=/cache/.cache $envargs \"\$image\" $cmd"
