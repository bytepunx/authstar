#!/usr/bin/env sh
# Behavior test for chart/tools/aggregate-manifest.mjs --require-images (I-0070), in a
# scratch chart folder holding a copy of the script. Stubs of yq and crane on PATH stand in
# for values.yaml and the registry, so it needs node but no network, yq, or crane:
#   - with every service's signet {}, as chart/values.yaml has it, an unreadable service
#     image still fails, naming it;
#   - an unreadable hook image fails, naming it;
#   - an image readable only with the registry login in ~/.docker fails: the read is
#     anonymous;
#   - with every image readable, it passes, having read all nine;
#   - --wait retries an image until it answers, and fails naming it once the bound passes;
#   - --wait with no whole number of seconds exits 2.
#   aggregate-manifest.test.sh
# AGGREGATE_MANIFEST_SCRIPT runs another copy of the script.
set -eu
cd "$(dirname "$0")/.."
here="$(pwd)"

script="${AGGREGATE_MANIFEST_SCRIPT:-$here/chart/tools/aggregate-manifest.mjs}"
command -v node >/dev/null 2>&1 || {
  echo "aggregate-manifest.test.sh: node is not on PATH; install Node.js (design/tech/tech-stack.md)" >&2
  exit 2
}

scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT

failures=0
fail() {
  echo "aggregate-manifest.test.sh: FAIL: $*" >&2
  failures=$((failures + 1))
}

mkdir -p "$scratch/chart/tools" "$scratch/bin" "$scratch/home/.docker" "$scratch/state"
cp "$script" "$scratch/chart/tools/aggregate-manifest.mjs"
: >"$scratch/chart/values.yaml"
# A registry login, which an anonymous read must not use.
echo '{"auths": {"https://index.docker.io/v1/": {"auth": "dGVzdDp0ZXN0"}}}' >"$scratch/home/.docker/config.json"

# values.yaml as yq renders it: the nine components with chart/values.yaml's shape, every
# service's signet {}, tags from imageTags.
svc() { printf '"%s": {"signet": {}, "image": {"repository": "bytepunx/authstar-%s", "tag": ""}},' "$1" "$1"; }
{
  printf '{'
  for s in chronicle herald keep lookout portcullis steward tower web; do svc "$s"; done
  printf '"hook": {"image": {"repository": "bytepunx/authstar-chart-hook", "tag": ""}},'
  printf '"imageTags": {"chronicle": "v0.0.2", "herald": "v0.0.5", "keep": "v0.0.11", "lookout": "v0.0.3",'
  printf ' "portcullis": "v0.4.0", "steward": "v0.1.2", "tower": "v0.0.9", "web": "v0.1.0", "hook": "v0.0.1"}}\n'
} >"$scratch/values.json"

cat >"$scratch/bin/yq" <<EOF
#!/usr/bin/env sh
cat '$scratch/values.json'
EOF

# crane digest <ref>: records the ref; fails for a ref in state/missing, for a ref in
# state/private unless a registry login is in reach, and for a ref in state/late until it
# has been asked for state/late-calls times. crane export always fails: no image carries a
# signet-manifest.json, which the script only skips.
cat >"$scratch/bin/crane" <<EOF
#!/usr/bin/env sh
state='$scratch/state'
[ "\$1" = digest ] || { echo "stub crane: \$1 not served" >&2; exit 1; }
ref="\$2"
echo "\$ref" >>"\$state/calls"
if grep -qxF "\$ref" "\$state/missing" 2>/dev/null; then
  echo "MANIFEST_UNKNOWN: \$ref" >&2
  exit 1
fi
if grep -qxF "\$ref" "\$state/private" 2>/dev/null &&
  [ ! -f "\${DOCKER_CONFIG:-\$HOME/.docker}/config.json" ]; then
  echo "UNAUTHORIZED: authentication required" >&2
  exit 1
fi
if grep -qxF "\$ref" "\$state/late" 2>/dev/null; then
  n=\$(grep -cxF "\$ref" "\$state/calls")
  if [ "\$n" -le "\$(cat "\$state/late-calls")" ]; then
    echo "MANIFEST_UNKNOWN: \$ref" >&2
    exit 1
  fi
fi
echo sha256:0000
EOF
chmod +x "$scratch/bin/yq" "$scratch/bin/crane"

# run <args...>: resets the stub's state from the files given in the environment
# (MISSING, PRIVATE, LATE: one ref per line), runs the script, and sets code and err.
run() {
  rm -f "$scratch/state/"*
  printf '%s' "${MISSING:-}" >"$scratch/state/missing"
  printf '%s' "${PRIVATE:-}" >"$scratch/state/private"
  printf '%s' "${LATE:-}" >"$scratch/state/late"
  echo "${LATE_CALLS:-0}" >"$scratch/state/late-calls"
  : >"$scratch/state/calls"
  rm -f "$scratch/chart/manifest.json"
  code=0
  err="$(cd "$scratch/chart" &&
    HOME="$scratch/home" PATH="$scratch/bin:$PATH" node tools/aggregate-manifest.mjs "$@" 2>&1 >/dev/null)" ||
    code=$?
}

nl='
'

# Every image readable: passes, having read all nine, the hook's included.
run --require-images
[ "$code" -eq 0 ] || fail "all readable: exit $code, want 0: $err"
reads="$(sort -u "$scratch/state/calls" | wc -l | tr -d ' ')"
[ "$reads" -eq 9 ] || fail "all readable: read $reads images, want 9: $(tr '\n' ' ' <"$scratch/state/calls")"
grep -qxF bytepunx/authstar-chart-hook:v0.0.1 "$scratch/state/calls" || fail "all readable: the hook's image was not read"
[ "$(cat "$scratch/chart/manifest.json" 2>/dev/null)" = "$(printf '{\n  "services": {}\n}')" ] ||
  fail "all readable: manifest.json is not the empty services map"

# A service with signet {} whose image is not published: fails naming it (I-0070).
MISSING="bytepunx/authstar-portcullis:v0.4.0$nl" run --require-images
[ "$code" -eq 1 ] || fail "unpublished service image: exit $code, want 1"
case "$err" in *"bytepunx/authstar-portcullis:v0.4.0 cannot be read"*) ;; *) fail "unpublished service image: not named: $err" ;; esac

# Every unreadable image is named, not only the first.
MISSING="bytepunx/authstar-steward:v0.1.2${nl}bytepunx/authstar-web:v0.1.0$nl" run --require-images
case "$err" in *"authstar-steward:v0.1.2 cannot be read"*"authstar-web:v0.1.0 cannot be read"*) ;; *) fail "two unpublished images: not both named: $err" ;; esac

# The hook's image is checked too.
MISSING="bytepunx/authstar-chart-hook:v0.0.1$nl" run --require-images
[ "$code" -eq 1 ] || fail "unpublished hook image: exit $code, want 1"
case "$err" in *"bytepunx/authstar-chart-hook:v0.0.1 cannot be read"*) ;; *) fail "unpublished hook image: not named: $err" ;; esac

# An image readable only with the login in ~/.docker: the read is anonymous, so it fails.
PRIVATE="bytepunx/authstar-chart-hook:v0.0.1$nl" run --require-images
[ "$code" -eq 1 ] || fail "private hook image: exit $code, want 1"
case "$err" in *"bytepunx/authstar-chart-hook:v0.0.1 cannot be read anonymously"*) ;; *) fail "private hook image: not named: $err" ;; esac

# Without --require-images nothing is read: every service is skipped for its signet {}.
MISSING="bytepunx/authstar-portcullis:v0.4.0$nl" run
[ "$code" -eq 0 ] || fail "no --require-images: exit $code, want 0: $err"
[ ! -s "$scratch/state/calls" ] || fail "no --require-images: images were read"

# --wait: an image that answers on its second read passes.
LATE="bytepunx/authstar-web:v0.1.0$nl" LATE_CALLS=1 run --require-images --wait 2
[ "$code" -eq 0 ] || fail "--wait, image answers late: exit $code, want 0: $err"
n="$(grep -cxF bytepunx/authstar-web:v0.1.0 "$scratch/state/calls")"
[ "$n" -ge 2 ] || fail "--wait, image answers late: read $n times, want at least 2"

# Without --wait, the same image fails at once.
LATE="bytepunx/authstar-web:v0.1.0$nl" LATE_CALLS=1 run --require-images
[ "$code" -eq 1 ] || fail "no --wait, image answers late: exit $code, want 1"

# --wait: an image that never answers fails naming it once the bound passes.
start="$(date +%s)"
MISSING="bytepunx/authstar-web:v0.1.0$nl" run --require-images --wait 1
took=$(($(date +%s) - start))
[ "$code" -eq 1 ] || fail "--wait, image never answers: exit $code, want 1"
case "$err" in *"bytepunx/authstar-web:v0.1.0 cannot be read"*) ;; *) fail "--wait, image never answers: not named: $err" ;; esac
[ "$took" -ge 1 ] || fail "--wait 1, image never answers: gave up after ${took}s, want at least 1s"

# --wait with no whole number of seconds.
run --require-images --wait soon
[ "$code" -eq 2 ] || fail "--wait soon: exit $code, want 2"

if [ "$failures" -gt 0 ]; then
  echo "aggregate-manifest.test.sh: $failures failure(s)" >&2
  exit 1
fi
echo "aggregate-manifest.test.sh: ok" >&2
