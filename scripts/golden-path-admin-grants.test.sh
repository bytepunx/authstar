#!/usr/bin/env bash
# Reproduces I-0076 without a cluster: in a long-lived namespace the golden
# path's first-admin invite is accepted already, so a later login grants
# nothing, and an account whose first login got none of its grants kept none.
# Sources integration/scripts/lib-admin-grants.sh with a fake tower in place of
# the operator API: tower_operator answers the invite and account reads from
# fixtures and records each grant posted. It runs ensure_admin_grants in five
# cases, each in a subshell:
#   a. an accepted invite carrying tower's 22 FULL_TENANT_PERMISSIONS and an
#      account holding none (I-0076's state): all 22 are posted, each once;
#   b. an account holding some of them: only the rest are posted;
#   c. an account holding them all: nothing is posted;
#   d. a pending invite, this login's own redemption failing (I-0054):
#      nothing is posted;
#   e. a grant tower answers 400: the helper fails, naming the status.
# Then it runs login_account_id in two more:
#   f. tower names two accounts for the login's email, as after a login that
#      was not reconciled to the existing account (I-0092): it fails, naming
#      both ids, rather than picking one;
#   g. tower names one: it prints that account's id.
# GOLDEN_PATH_ADMIN_GRANTS_LIB sources another copy of the helper, such as one
# that grants nothing, to show the test fails without the fix. Needs only bash
# and python3.
set -euo pipefail
cd "$(dirname "$0")/.."

lib="${GOLDEN_PATH_ADMIN_GRANTS_LIB:-integration/scripts/lib-admin-grants.sh}"
[[ -f "$lib" ]] || { echo "golden-path-admin-grants.test.sh: $lib not found; run from the checkout or set GOLDEN_PATH_ADMIN_GRANTS_LIB" >&2; exit 2; }
lib="$(cd "$(dirname "$lib")" && pwd)/$(basename "$lib")"

scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT

failures=0
fail() {
  echo "golden-path-admin-grants.test.sh: FAIL: $*" >&2
  failures=$((failures + 1))
}

# The grants tower's createTenant puts on the first-admin invite,
# FULL_TENANT_PERMISSIONS in tower/src/routes/provisioning.ts, each scoped to
# the tenant with no maxOutstanding.
permissions="roles:manage permissions:manage invite:send invite:code:issue
accounts:manage applications:manage providers:manage
contacts:read contacts:erase contacts:export
erasure-requests:read activity:read tenant:manage
billing:manage billing:read communication-types:manage
communications:read communications:manage opt-outs:manage
sending-config:manage analytics:read suppressions:manage"

# fixture STATUS HELD writes the invite (status STATUS, the 22 permissions,
# no roles) and the account (holding the first HELD of them) as tower's
# operator API answers them.
fixture() {
  PERMS="$permissions" STATUS="$1" HELD="$2" OUT="$scratch" python3 -c '
import json, os
grants = [{"grant": g, "scope": "tenant", "maxOutstanding": None} for g in os.environ["PERMS"].split()]
held = int(os.environ["HELD"])
invite = {"token": "tok", "tenant": "acme", "status": os.environ["STATUS"], "roles": [], "permissions": grants}
account = {"accountId": "acct-1", "tenant": "acme", "status": "active", "grantedRoles": [], "trialRoles": [], "permissions": grants[:held]}
with open(os.path.join(os.environ["OUT"], "invite.json"), "w") as f: json.dump(invite, f)
with open(os.path.join(os.environ["OUT"], "account.json"), "w") as f: json.dump(account, f)
'
}

# run_case GRANT_STATUS runs ensure_admin_grants tok acct-1 against the fake
# tower, which answers each grant GRANT_STATUS. It writes the posts to
# $scratch/posts, the helper's stderr to $scratch/stderr, and its exit status
# to $scratch/rc.
run_case() {
  : >"$scratch/posts"
  : >"$scratch/stderr"
  local rc=0
  (
    # shellcheck source=integration/scripts/lib-admin-grants.sh
    source "$lib"
    log() { echo "$*" >&2; }
    tower_operator() {
      local method="$1" path="$2" body="${3:-}"
      case "$method $path" in
        "GET /invites/tok") cat "$scratch/invite.json"; printf '\n200\n' ;;
        "GET /accounts/acct-1") cat "$scratch/account.json"; printf '\n200\n' ;;
        "POST /accounts/acct-1/permissions"|"POST /accounts/acct-1/roles")
          printf '%s %s\n' "$path" "$body" >>"$scratch/posts"
          if [[ "$GRANT_STATUS" == 201 ]]; then printf '{}\n201\n'; else printf '{"error":"bad request"}\n%s\n' "$GRANT_STATUS"; fi ;;
        *) printf '{"error":"not found"}\n404\n' ;;
      esac
    }
    GRANT_STATUS="$1"
    ensure_admin_grants tok acct-1
  ) 2>"$scratch/stderr" || rc=$?
  echo "$rc" >"$scratch/rc"
}

posted() { wc -l <"$scratch/posts" | tr -d ' '; }

# a. I-0076: an accepted invite, an account holding none of its grants.
fixture accepted 0
run_case 201
[[ "$(cat "$scratch/rc")" == 0 ]] || fail "a: ensure_admin_grants exited $(cat "$scratch/rc"): $(cat "$scratch/stderr")"
[[ "$(posted)" == 22 ]] || fail "a: an account holding none of 22 grants got $(posted) posts, want 22"
for g in $permissions; do
  n="$(grep -c "^/accounts/acct-1/permissions {\"grant\":\"${g}\",\"scope\":\"tenant\",\"maxOutstanding\":null}\$" "$scratch/posts" || true)"
  [[ "$n" == 1 ]] || fail "a: ${g} was posted ${n} times, want once"
done
grep -q "analytics:read" "$scratch/posts" || fail "a: analytics:read, step 6's permission, was not granted"

# b. An account holding the first 15: only the last 7 are posted.
fixture accepted 15
run_case 201
[[ "$(cat "$scratch/rc")" == 0 ]] || fail "b: ensure_admin_grants exited $(cat "$scratch/rc"): $(cat "$scratch/stderr")"
[[ "$(posted)" == 7 ]] || fail "b: an account holding 15 of 22 grants got $(posted) posts, want 7"
for g in roles:manage billing:manage; do
  ! grep -q "\"grant\":\"${g}\"" "$scratch/posts" || fail "b: ${g}, which the account holds, was posted again"
done
for g in communications:read communications:manage analytics:read suppressions:manage; do
  grep -q "\"grant\":\"${g}\"" "$scratch/posts" || fail "b: ${g}, which the account lacks, was not posted"
done

# c. An account holding them all: nothing is posted.
fixture accepted 22
run_case 201
[[ "$(cat "$scratch/rc")" == 0 ]] || fail "c: ensure_admin_grants exited $(cat "$scratch/rc"): $(cat "$scratch/stderr")"
[[ "$(posted)" == 0 ]] || fail "c: an account holding every grant got $(posted) posts, want none"

# d. A pending invite: this login's own redemption failed (I-0054), which
# step 6 must still report, so nothing is posted.
fixture pending 0
run_case 201
[[ "$(cat "$scratch/rc")" == 0 ]] || fail "d: ensure_admin_grants exited $(cat "$scratch/rc") on a pending invite: $(cat "$scratch/stderr")"
[[ "$(posted)" == 0 ]] || fail "d: a pending invite got $(posted) posts, want none"

# e. Tower refuses a grant with 400: the helper fails and names the status.
fixture accepted 0
run_case 400
[[ "$(cat "$scratch/rc")" != 0 ]] || fail "e: ensure_admin_grants exited 0 though tower answered a grant 400"
grep -q "400" "$scratch/stderr" || fail "e: the failure does not name tower's status 400: $(cat "$scratch/stderr")"
[[ "$(posted)" == 1 ]] || fail "e: $(posted) grants were posted after tower refused the first, want 1"

# run_lookup ACCOUNTS_JSON runs login_account_id admin@example.com against a
# fake tower that answers GET /accounts?email= with ACCOUNTS_JSON. It writes
# the id it prints to $scratch/stdout, its stderr to $scratch/stderr, and its
# exit status to $scratch/rc.
run_lookup() {
  : >"$scratch/stdout"
  : >"$scratch/stderr"
  local rc=0
  (
    # shellcheck source=integration/scripts/lib-admin-grants.sh
    source "$lib"
    log() { echo "$*" >&2; }
    tower_operator() {
      case "$1 $2" in
        "GET /accounts?email=admin%40example.com") printf '%s\n200\n' "$ACCOUNTS" ;;
        *) printf '{"error":"not found"}\n404\n' ;;
      esac
    }
    ACCOUNTS="$1"
    login_account_id admin@example.com
  ) >"$scratch/stdout" 2>"$scratch/stderr" || rc=$?
  echo "$rc" >"$scratch/rc"
}

# f. I-0092: the login made a second account for the email. The old one holds
# the grants and comes first, so picking accounts[0] granted nothing and the
# run failed later on 403s that did not name the cause.
run_lookup '[{"accountId":"acct-old","tenant":"acme","status":"active"},{"accountId":"acct-new","tenant":"acme","status":"active"}]'
[[ "$(cat "$scratch/rc")" != 0 ]] || fail "f: login_account_id exited 0 though tower named two accounts, printing $(cat "$scratch/stdout")"
for id in acct-old acct-new; do
  grep -q "$id" "$scratch/stderr" || fail "f: the failure does not name account ${id}: $(cat "$scratch/stderr")"
done
grep -q "I-0092" "$scratch/stderr" || fail "f: the failure does not name I-0092: $(cat "$scratch/stderr")"

# g. One account: its id is printed.
run_lookup '[{"accountId":"acct-1","tenant":"acme","status":"active"}]'
[[ "$(cat "$scratch/rc")" == 0 ]] || fail "g: login_account_id exited $(cat "$scratch/rc") on one account: $(cat "$scratch/stderr")"
[[ "$(cat "$scratch/stdout")" == acct-1 ]] || fail "g: login_account_id printed '$(cat "$scratch/stdout")', want acct-1"

if [[ "$failures" -gt 0 ]]; then
  echo "golden-path-admin-grants.test.sh: ${failures} failure(s)" >&2
  exit 1
fi
echo "golden-path-admin-grants.test.sh: ok"
