#!/usr/bin/env sh
# Reproduces I-0043 without a cluster: signet_disconnect must stop the kubectl
# port-forward signet_connect started, not only a subshell around it, so no
# forward outlives a kluster script. Puts a fake kubectl and a fake signet first
# on PATH, sources lib-kluster.sh, runs signet_connect then signet_disconnect in
# one shell, and fails unless the fake kubectl's port-forward has exited when
# signet_disconnect returns and the admin token file is gone.
#   kluster-signet-forward.test.sh
# KLUSTER_LIB sources another copy of the library, such as main's, to show the
# test fails without the fix. Needs only sh and sleep.
set -eu
cd "$(dirname "$0")/.."

lib="${KLUSTER_LIB:-scripts/lib-kluster.sh}"
[ -f "$lib" ] || { echo "kluster-signet-forward.test.sh: $lib not found; run from the checkout or set KLUSTER_LIB" >&2; exit 2; }

scratch="$(mktemp -d)"
pidfile="$scratch/port-forward.pid"
# leftover kills a port-forward still running, so the test leaves none behind.
leftover() {
  if [ -s "$pidfile" ]; then
    kill "$(cat "$pidfile")" 2>/dev/null || true
  fi
}
trap 'leftover; rm -rf "$scratch"' EXIT

failures=0
fail() {
  echo "kluster-signet-forward.test.sh: FAIL: $*" >&2
  failures=$((failures + 1))
}

# The fake kubectl prints a token for create token; for port-forward it writes
# its own PID and execs sleep, so that PID holds the forward until it is killed.
mkdir -p "$scratch/bin" "$scratch/state"
cat >"$scratch/bin/kubectl" <<'EOF'
#!/bin/sh
for arg in "$@"; do
  case "$arg" in
    create) echo fake-signet-admin-token; exit 0 ;;
    port-forward) echo "$$" >"$FAKE_KUBECTL_PIDFILE"; exec sleep 300 ;;
  esac
done
echo "fake kubectl: unexpected arguments: $*" >&2
exit 2
EOF
# The fake signet answers status at once, as a forward that is up would.
printf '#!/bin/sh\nexit 0\n' >"$scratch/bin/signet"
chmod +x "$scratch/bin/kubectl" "$scratch/bin/signet"

status=0
(
  PATH="$scratch/bin:$PATH"
  FAKE_KUBECTL_PIDFILE="$pidfile"
  FLAI_KLUSTER_STATE="$scratch/state"
  FLAI_KLUSTER_CONTEXT=k3d-test
  KLUSTER_SIGNET_LOCAL_PORT=18999
  KLUSTER_DRY_RUN=""
  export PATH FAKE_KUBECTL_PIDFILE
  # shellcheck source=scripts/lib-kluster.sh
  . "$lib"
  signet_connect
  # signet_connect returns once signet answers, which the fake does before the
  # forward may have written its PID: give it up to 5s to start.
  _try=0
  until [ -s "$pidfile" ] || [ "$_try" -ge 5 ]; do
    _try=$((_try + 1))
    sleep 1
  done
  [ -s "$pidfile" ] || { echo "the fake kubectl's port-forward never started" >"$scratch/why"; exit 1; }
  [ -f "$KLUSTER_SIGNET_TOKEN_FILE" ] || { echo "signet_connect wrote no token file $KLUSTER_SIGNET_TOKEN_FILE" >"$scratch/why"; exit 1; }
  echo "$KLUSTER_SIGNET_TOKEN_FILE" >"$scratch/token-file"
  signet_disconnect
) || status=$?

if [ "$status" != 0 ]; then
  fail "signet_connect and signet_disconnect exited $status: $(cat "$scratch/why" 2>/dev/null || echo 'no reason recorded')"
else
  pf="$(cat "$pidfile")"
  # Checked as signet_disconnect returns, with no grace: it waits for the forward.
  if kill -0 "$pf" 2>/dev/null; then
    fail "kubectl's port-forward (PID $pf) is still running after signet_disconnect returned: it killed a subshell, not kubectl (I-0043)"
  else
    # Gone and reaped: forget its PID, so the EXIT trap kills nothing that reuses it.
    : >"$pidfile"
  fi
  token="$(cat "$scratch/token-file")"
  [ ! -e "$token" ] || fail "signet_disconnect left the admin token file $token"
fi

if [ "$failures" -gt 0 ]; then
  echo "kluster-signet-forward.test.sh: $failures failed" >&2
  exit 1
fi
echo "kluster-signet-forward.test.sh: passed" >&2
