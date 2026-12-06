#!/usr/bin/env bash
# Reproduces I-0075 without a cluster: two golden-path runs at once must never
# test each other's namespace through a shared local port. Puts a fake kubectl
# first on PATH, sources integration/scripts/lib.sh, and runs its port_forward
# in three cases, each in a subshell, so that lib.sh's die ends only the case:
#   a. another run holds the default local port and answers on it: port_forward
#      must take the next free port, ask kubectl for that one in the namespace
#      given, and write it back to the port's variable;
#   b. the local port answers but kubectl never says it forwards from it:
#      port_forward must not count the forward as ready;
#   c. kubectl exits at once: port_forward must stop with kubectl's own error.
#   golden-path-port-forward.test.sh
# GOLDEN_PATH_LIB sources another copy of lib.sh, such as one whose
# port_forward keeps the fixed port and waits for the port to answer, as the
# scenario did before fd2b8bb2, to show the test fails without the fix. Needs
# only bash, python3, timeout, seq, and sleep. Case b waits out port_forward's
# ten seconds.
set -euo pipefail
cd "$(dirname "$0")/.."

lib="${GOLDEN_PATH_LIB:-integration/scripts/lib.sh}"
[[ -f "$lib" ]] || { echo "golden-path-port-forward.test.sh: $lib not found; run from the checkout or set GOLDEN_PATH_LIB" >&2; exit 2; }
lib="$(cd "$(dirname "$lib")" && pwd)/$(basename "$lib")"

scratch="$(mktemp -d)"
# pids holds every fake kubectl's and listener's PID, one a line, so the EXIT
# trap stops them all: port_forward disowns kubectl, so a case's end leaves it.
pids="$scratch/pids"
: >"$pids"
cleanup() {
  local pid
  while read -r pid; do
    [[ -z "$pid" ]] || kill "$pid" 2>/dev/null || true
  done <"$pids"
  rm -rf "$scratch"
}
trap cleanup EXIT

failures=0
fail() {
  echo "golden-path-port-forward.test.sh: FAIL: $*" >&2
  failures=$((failures + 1))
}

# listen.py binds argv[1] on the loopback and listens, so a connect to it
# succeeds; writes argv[2], when given, once bound; prints argv[3], when
# given; and holds the port for five minutes. Its bind fails with "Unable to
# listen" as kubectl's does when the port is taken.
listen_py="$scratch/listen.py"
cat >"$listen_py" <<'EOF'
import socket, sys, time
s = socket.socket()
try:
    s.bind(("127.0.0.1", int(sys.argv[1])))
except OSError as e:
    sys.stderr.write("Unable to listen on port %s: %s\n" % (sys.argv[1], e))
    sys.exit(1)
s.listen(16)
if len(sys.argv) > 2 and sys.argv[2]:
    open(sys.argv[2], "w").write("up\n")
if len(sys.argv) > 3:
    sys.stdout.write(sys.argv[3] + "\n")
    sys.stdout.flush()
time.sleep(300)
EOF

# The fake kubectl records its arguments. For port-forward, FAKE_KUBECTL_MODE
# says what it does with the local port of its <local>:<remote> argument:
#   forward  binds it and prints kubectl's "Forwarding from" line, as kubectl
#            does once it listens;
#   silent   binds it, so the port answers, and prints nothing;
#   missing  prints kubectl's error for a missing service and exits 1.
mkdir -p "$scratch/bin"
cat >"$scratch/bin/kubectl" <<'EOF'
#!/usr/bin/env bash
echo "$*" >>"$FAKE_KUBECTL_ARGS"
mapping=""
svc=""
for arg in "$@"; do
  case "$arg" in
    svc/*) svc="${arg#svc/}" ;;
    *:*) mapping="$arg" ;;
  esac
done
[[ " $* " == *" port-forward "* && -n "$mapping" ]] || { echo "fake kubectl: unexpected arguments: $*" >&2; exit 2; }
local_port="${mapping%%:*}"
remote_port="${mapping#*:}"
echo "$$" >>"$FAKE_KUBECTL_PIDS"
case "$FAKE_KUBECTL_MODE" in
  forward) exec python3 -I "$FAKE_LISTEN_PY" "$local_port" "" "Forwarding from 127.0.0.1:${local_port} -> ${remote_port}" ;;
  silent) exec python3 -I "$FAKE_LISTEN_PY" "$local_port" ;;
  missing) echo "error: services \"${svc}\" not found" >&2; exit 1 ;;
esac
echo "fake kubectl: unknown FAKE_KUBECTL_MODE '$FAKE_KUBECTL_MODE'" >&2
exit 2
EOF
chmod +x "$scratch/bin/kubectl"

# free_pair prints a local port that is free, with the port after it free too.
free_pair() {
  python3 -I -c '
import socket
for _ in range(200):
    a = socket.socket(); a.bind(("127.0.0.1", 0)); port = a.getsockname()[1]
    b = socket.socket()
    try:
        b.bind(("127.0.0.1", port + 1))
    except OSError:
        continue
    finally:
        a.close(); b.close()
    print(port)
    break
else:
    raise SystemExit("no two free adjacent local ports")
'
}

# run_case <case> <mode> <port> runs lib.sh's port_forward to svc/tower in the
# namespace s-test from <port>, with the fake kubectl in <mode>, in a
# subshell. It leaves the subshell's exit status in $scratch/<case>/status,
# its stderr in $scratch/<case>/err, and the port the variable ends at in
# $scratch/<case>/port.
run_case() {
  local name="$1" mode="$2" port="$3" status
  mkdir -p "$scratch/$name"
  : >"$scratch/$name/args"
  set +e
  (
    PATH="$scratch/bin:$PATH"
    FAKE_KUBECTL_MODE="$mode"
    FAKE_KUBECTL_ARGS="$scratch/$name/args"
    FAKE_KUBECTL_PIDS="$pids"
    FAKE_LISTEN_PY="$listen_py"
    export PATH FAKE_KUBECTL_MODE FAKE_KUBECTL_ARGS FAKE_KUBECTL_PIDS FAKE_LISTEN_PY
    unset KLUSTER_KUBE_CONTEXT
    # shellcheck source=integration/scripts/lib.sh
    source "$lib"
    WORKDIR="$scratch/$name"
    TEST_LOCAL_PORT="$port"
    port_forward tower TEST_LOCAL_PORT 8080 s-test
    echo "$TEST_LOCAL_PORT" >"$scratch/$name/port"
  ) 2>"$scratch/$name/err"
  status=$?
  set -e
  echo "$status" >"$scratch/$name/status"
}

# a. Another run's forward holds the default port and answers on it.
base="$(free_pair)"
python3 -I "$listen_py" "$base" "$scratch/held" &
# $! here is this script's own listener; the one port_forward sets is in
# run_case's subshell.
# shellcheck disable=SC2031
holder=$!
echo "$holder" >>"$pids"
for _ in $(seq 1 50); do [[ -s "$scratch/held" ]] && break; sleep 0.1; done
[[ -s "$scratch/held" ]] || { echo "golden-path-port-forward.test.sh: the listener on $base never bound it" >&2; exit 2; }
run_case a forward "$base"
if [[ "$(cat "$scratch/a/status")" != 0 ]]; then
  fail "a: port_forward exited $(cat "$scratch/a/status") while another run held local port $base: $(tail -3 "$scratch/a/err" | tr '\n' ' ')"
else
  took="$(cat "$scratch/a/port")"
  [[ "$took" == "$((base + 1))" ]] \
    || fail "a: port_forward left the port variable at $took, not the next free port $((base + 1)), while another run held $base (I-0075)"
  grep -q " ${base}:8080" "$scratch/a/args" \
    && fail "a: kubectl was asked to forward from $base, which another run holds (I-0075): $(cat "$scratch/a/args")"
  grep -q "port-forward -n s-test svc/tower $((base + 1)):8080" "$scratch/a/args" \
    || fail "a: kubectl was not asked to forward s-test's svc/tower from $((base + 1)): $(cat "$scratch/a/args")"
fi

# b. The local port answers, but kubectl never says it forwards from it.
quiet="$(free_pair)"
run_case b silent "$quiet"
[[ "$(cat "$scratch/b/status")" != 0 ]] \
  || fail "b: port_forward counted local port $quiet as forwarding because it answered, though kubectl never printed its Forwarding from line (I-0075)"

# c. kubectl exits at once with its own error.
gone="$(free_pair)"
run_case c missing "$gone"
if [[ "$(cat "$scratch/c/status")" == 0 ]]; then
  fail "c: port_forward succeeded though kubectl exited with an error"
else
  grep -q 'services "tower" not found' "$scratch/c/err" \
    || fail "c: port_forward stopped without kubectl's own error: $(tail -3 "$scratch/c/err" | tr '\n' ' ')"
fi

if [[ "$failures" -gt 0 ]]; then
  echo "golden-path-port-forward.test.sh: $failures failed" >&2
  exit 1
fi
echo "golden-path-port-forward.test.sh: passed" >&2
