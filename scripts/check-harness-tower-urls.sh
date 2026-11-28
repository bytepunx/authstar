#!/usr/bin/env sh
# Fails when an in-cluster tower URL in the harness is not https (I-0006).
# Tower answers TLS only, and every service verifies its SVID (ADR-0113), so an
# http:// towerBaseUrl, towerUrl, or TOWER_*_URL makes each call to tower fail.
# Reads every file under the folders given, by default integration/config/authstar
# and integration/manifests, and names the file and line of each URL whose host
# is tower.<namespace>.svc and whose scheme is not https. Comment lines and
# trailing comments are passed over; the browser's localhost URLs are not
# in-cluster, so they never match.
#   check-harness-tower-urls.sh [folder...]
# Exits 0 when every such URL is https, 1 naming each that is not, and 2 when a
# folder given does not exist. scripts/kluster-deploy.sh runs it before it
# deploys anything; scripts/check-harness-tower-urls.test.sh tests it.
set -eu

if [ "$#" -eq 0 ]; then
  cd "$(dirname "$0")/.."
  set -- integration/config/authstar integration/manifests
fi
for dir in "$@"; do
  [ -d "$dir" ] || {
    echo "check-harness-tower-urls.sh: $dir is not a folder; name a folder of harness config or manifests" >&2
    exit 2
  }
done

# The awk program prints one line per URL that is not https and always exits 0,
# so find's own failure, such as an unreadable folder, is the only one set -e
# sees from the substitution.
# shellcheck disable=SC2016 # an awk program, not shell
prog='
/^[ \t]*#/ { next }
{
  line = $0
  sub(/[ \t]+#.*$/, "", line)
  while (match(line, /[A-Za-z][A-Za-z0-9+.-]*:\/\/tower\.[a-z0-9-]+\.svc[A-Za-z0-9.:-]*/)) {
    url = substr(line, RSTART, RLENGTH)
    if (substr(url, 1, 8) != "https://")
      printf "%s:%d: %s\n", FILENAME, FNR, url
    line = substr(line, RSTART + RLENGTH)
  }
}'
found="$(find "$@" -type f -exec awk "$prog" {} +)"

if [ -n "$found" ]; then
  printf '%s\n' "$found" | while IFS= read -r hit; do
    echo "check-harness-tower-urls.sh: $hit: tower answers TLS only, so this must be https:// (ADR-0113, I-0006)" >&2
  done
  exit 1
fi
