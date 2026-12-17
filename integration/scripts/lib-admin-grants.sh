#!/usr/bin/env bash
# The golden path's grant top-up for its admin account (I-0076), sourced by
# scenario-golden-path.sh after step 2's login. It lives apart from lib.sh,
# which the deploy shares, so that scripts/golden-path-admin-grants.test.sh can
# source it with a fake tower.
#
# The first-admin invite is fixed per tenant and admin (tower's
# createInviteToken in routes/provisioning.ts), and tower redeems an invite
# once (ADR 0092). In a long-lived namespace such as authstar a later login
# finds it accepted and grants nothing, so an account whose first login got
# none of its grants keeps none. The functions here read the accepted invite
# and grant the account what it carries and the account lacks, through
# tower's operator API, as the operator's hand repair on TH-0139 did (D-0048).
#
# They call two functions the caller defines:
#   log MESSAGE                  lib.sh's, to stderr
#   tower_operator METHOD PATH [BODY]
#                                tower's operator tree for the tenant,
#                                /operator/tenants/<slug>PATH; prints the
#                                response body, then the HTTP status on a
#                                line of its own
# A test defines its own tower_operator in place of tower.

# login_account_id EMAIL prints the id of the tenant's account whose contact
# is EMAIL, read with GET /accounts?email=, which tower answers to an operator
# caller. It returns 1, saying why on stderr, when tower refuses or names none,
# and when it names more than one: the login then made a new account instead of
# being reconciled to the existing one (I-0092), and granting either would hide
# that behind 403s later in the run.
login_account_id() {
  local email="$1" response status body account_ids count
  local query
  query="$(EMAIL="$email" python3 -c 'import os, urllib.parse; print(urllib.parse.quote(os.environ["EMAIL"], safe=""))')" || return 1
  response="$(tower_operator GET "/accounts?email=${query}")" || {
    echo "GET /accounts?email= could not reach tower" >&2
    return 1
  }
  status="$(printf '%s\n' "$response" | tail -1)"
  body="$(printf '%s\n' "$response" | sed '$d')"
  if [[ "$status" != "200" ]]; then
    echo "GET /accounts?email= answered HTTP ${status}: ${body}" >&2
    return 1
  fi
  # One account id per line, in tower's order; nothing when the body is not a
  # list of accounts.
  account_ids="$(printf '%s' "$body" | python3 -c '
import json, sys
try:
    for account in json.load(sys.stdin):
        print(account["accountId"])
except Exception:
    pass')"
  if [[ -z "$account_ids" ]]; then
    echo "tower names no account for the login's email: ${body}" >&2
    return 1
  fi
  count="$(printf '%s\n' "$account_ids" | wc -l | tr -d ' ')"
  if [[ "$count" != 1 ]]; then
    echo "tower names ${count} accounts for the login's email, $(printf '%s\n' "$account_ids" | paste -sd ' ' -): the login was not reconciled to the existing account and made another (I-0092)" >&2
    return 1
  fi
  printf '%s\n' "$account_ids"
}

# ensure_admin_grants INVITE_TOKEN ACCOUNT_ID grants ACCOUNT_ID each
# permission and role the invite INVITE_TOKEN carries and the account lacks,
# when the invite is accepted. A pending invite gets nothing: that is this
# login's own redemption failing (I-0054), which a later step must still
# report. Nor does a revoked or expired one. It logs each grant, sets
# ADMIN_GRANTS_MADE to how many it made, and returns 1, saying why on stderr,
# when a read fails or tower refuses a grant, with tower's status and body.
ADMIN_GRANTS_MADE=0
ensure_admin_grants() {
  local token="$1" account_id="$2"
  local response status invite account missing kind item grant_status
  ADMIN_GRANTS_MADE=0

  response="$(tower_operator GET "/invites/${token}")" || {
    echo "GET /invites/<first-admin invite> could not reach tower" >&2
    return 1
  }
  status="$(printf '%s\n' "$response" | tail -1)"
  invite="$(printf '%s\n' "$response" | sed '$d')"
  if [[ "$status" != "200" ]]; then
    echo "GET /invites/<first-admin invite> answered HTTP ${status}: ${invite}" >&2
    return 1
  fi

  response="$(tower_operator GET "/accounts/${account_id}")" || {
    echo "GET /accounts/${account_id} could not reach tower" >&2
    return 1
  }
  status="$(printf '%s\n' "$response" | tail -1)"
  account="$(printf '%s\n' "$response" | sed '$d')"
  if [[ "$status" != "200" ]]; then
    echo "GET /accounts/${account_id} answered HTTP ${status}: ${account}" >&2
    return 1
  fi

  # One line per grant to make, "<permissions|roles><TAB><body>", or a first
  # line "status<TAB><status>" when the invite is not accepted. A grant's
  # identity is its name and scope, as tower's samePermission and sameRole
  # have it (actors/account_actor.ts).
  missing="$(INVITE="$invite" ACCOUNT="$account" python3 -c '
import json, os, sys
try:
    invite = json.loads(os.environ["INVITE"])
    account = json.loads(os.environ["ACCOUNT"])
except Exception as e:
    print("cannot read the invite or the account as JSON: %s" % e, file=sys.stderr)
    sys.exit(1)
if invite.get("status") != "accepted":
    print("status\t%s" % invite.get("status"))
    sys.exit(0)
def key(name, scope):
    return (name, json.dumps(scope, sort_keys=True))
held_permissions = {key(p.get("grant"), p.get("scope")) for p in account.get("permissions") or []}
held_roles = {key(r.get("name"), r.get("scope")) for r in account.get("grantedRoles") or []}
for p in invite.get("permissions") or []:
    if key(p.get("grant"), p.get("scope")) not in held_permissions:
        body = {"grant": p.get("grant"), "scope": p.get("scope"), "maxOutstanding": p.get("maxOutstanding")}
        print("permissions\t%s" % json.dumps(body, separators=(",", ":")))
for r in invite.get("roles") or []:
    if key(r.get("name"), r.get("scope")) not in held_roles:
        body = {"name": r.get("name"), "scope": r.get("scope")}
        print("roles\t%s" % json.dumps(body, separators=(",", ":")))
')" || return 1

  if [[ "$missing" == status$'\t'* ]]; then
    log "admin grants: the first-admin invite is ${missing#status$'\t'}, not accepted; granting nothing"
    return 0
  fi

  while IFS=$'\t' read -r kind item; do
    [[ -n "$kind" ]] || continue
    response="$(tower_operator POST "/accounts/${account_id}/${kind}" "$item")" || {
      echo "POST /accounts/${account_id}/${kind} ${item} could not reach tower" >&2
      return 1
    }
    grant_status="$(printf '%s\n' "$response" | tail -1)"
    if [[ "$grant_status" != "201" ]]; then
      echo "tower refused POST /accounts/${account_id}/${kind} ${item}: HTTP ${grant_status}: $(printf '%s\n' "$response" | sed '$d')" >&2
      return 1
    fi
    ADMIN_GRANTS_MADE=$((ADMIN_GRANTS_MADE + 1))
    log "admin grants: granted ${account_id} ${kind%s} ${item}"
  done <<< "$missing"

  log "admin grants: made ${ADMIN_GRANTS_MADE} grant(s) to ${account_id} from the accepted first-admin invite"
}
