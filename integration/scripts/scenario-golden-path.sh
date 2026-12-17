#!/usr/bin/env bash
# The golden-path scenario: tenant provisioning -> portcullis auth -> tower
# -> keep billing -> herald email -> chronicle analytics, scripted and
# repeatable against a live namespace the kluster deploy made
# (`flai kluster deploy S-nnnn`, scripts/kluster-deploy.sh, which installs
# the chart with integration/values/kluster.yaml; or main promoted into
# authstar).
#
# Every step here was driven by hand against a real cluster before being
# captured in this script -- see README.md's "Golden-path scenario" section
# for the full list of real bugs that manual pass found and fixed (stale
# RabbitMQ credentials, a missing JWKS host, tower's east-west TLS scheme,
# missing signetAdminToken/operatorToken secrets, a wrong chronicle
# eventType). This script exercises the real API contracts those fixes
# unblocked -- no mocking, no fake services.
#
# Auth mechanics per step (see README.md's own writeup for the "why"):
#   - tenant provisioning: tower's operator bearer token; step 1 gives the
#     tenant its domain (TENANT_DOMAIN, ADR 0093), which makes tower issue
#     the first-admin invite. It changes tower's and portcullis's signet
#     bundles, so step 1 waits for their signet-coordinated restarts
#     (lib.sh's wait_for_signet_restart, I-0035) before the login
#   - portcullis login: the real Dex authorization-code + PKCE flow, driven
#     with plain curl (no headless browser -- Dex's staticPasswords
#     connector serves a plain HTML form), started with that invite
#     (?invite=, ADR 0092) so the account gets the tenant's permissions,
#     analytics:read among them
#   - the WebSocket (step 2b, S-0058): step 2's session cookie and the
#     tenant's Origin on a raw handshake (ws-client.mjs) to tenant acme's
#     wsecho application, so portcullis forwards the internal JWT that ws-echo
#     (manifests/18-ws-echo.yaml) verifies against acme's JWKS; a handshake
#     with no session and one with a foreign Origin must be refused by
#     portcullis, and ws-echo's /stats must show that neither reached it
#   - tower verification: tower's operator routes (bypass JWT/JWKS --
#     see the "Known gap" note below for why the JWT-verified path isn't
#     used here)
#   - keep: a real Stripe-signature-verified webhook call (keep's own HMAC
#     scheme, computable in bash via openssl -- no Stripe account needed)
#   - the hosted upgrade page (step 4c, S-0007): step 2's session cookie
#     through portcullis, so web verifies the forwarded token at the tenant's
#     JWKS host (web's TLS front, integration/values/kluster.yaml); with a Stripe test-mode
#     key in STRIPE_LIVE_TEST_SECRET_KEY it also sets keep's Stripe key
#     through web's billing settings form, waits for keep's
#     signet-coordinated restart (lib.sh's wait_for_signet_restart), starts a
#     real test-mode Checkout session, and delivers its
#     checkout.session.completed
#   - chronicle: no event is posted by the script. The auth-funnel events
#     are the ones portcullis posts to lookout for step 2's real login
#     (lookoutUpstream in config/authstar/portcullis.yaml, S-0010), carried
#     through RabbitMQ into ClickHouse. Chronicle's report route without a
#     token must answer 401.
#     Chronicle verifies only the ES256 internal JWT portcullis mints, per
#     tenant against https://authstar.<domain>/.well-known/jwks.json (S-0009).
#     Inside chronicle's pod that host is its TLS front, with the harness CA
#     chronicle trusts (integration/values/kluster.yaml, S-0017): the step proves
#     the trust from inside the pod, then reads the auth-funnel report
#     through portcullis's chronicle application with step 2's session
#     cookie, so chronicle verifies a genuine portcullis-forwarded token,
#     and checks that the report counts that login from dex
#   - herald: a real key rotation followed by a real invite, the invite only
#     once the herald and tower restarts the rotation sets off have finished
#     (lib.sh's wait_for_signet_restart, I-0035), verified by
#     querying herald's own Postgres communication_event table directly
#     (kubectl exec + psql -- no HTTP status alone can distinguish "sent"
#     from "decrypted fine but no send adapter configured" from "never
#     decrypted at all", and the last of those is exactly the bug class
#     this step exists to catch)
#   - tower's tenant key rotation (step 6b, S-0029): tower's operator bearer
#     token on rotate-keys for the tenant's identity-hash key, then tower's
#     own log, read with kubectl, for a prune failure (I-0025)
#   - a consumer's config push (step 6c, S-0118): signet's admin API, through
#     a port-forward of deploy/signet and a signet-admin service-account token
#     (lib.sh's signet_admin_connect); it reads portcullis's config with
#     GetServiceConfig, adds an application on PUSHED_HOST, pushes it with
#     `signet bundle push --config-path`, waits for portcullis's restart, and
#     requests the new host through portcullis
#
# Previously blocked on two real bugs, both fixed and live-verified (full
# writeup in README.md's "A critical, unresolved bug" / "A second, deeper,
# separate bug" / "A third, distinct bug" sections):
#   1. signet-clients SDK gap (bytepunx/signet-clients#49): no client could
#      produce real SOPS ciphertext, so signetAdmin.pushSecret's writes were
#      silently rejected by signetd's reconciler. Fixed upstream
#      (encryptForSecret, @bytepunx/signet-client >=0.6.0).
#   2. herald's own payloadKeyGenerations/unsubscribeKeyGenerations secrets
#      were git-tracked in this repo's lib-secrets.sh as a static
#      placeholder AND runtime-managed via rotate-keys -- the reconciler
#      kept clobbering every real rotation back to generation 1. Fixed by
#      removing both from git tracking here.
# A third, separate shutdown-race bug (concurrent app.close() calls able to
# wedge tower/herald/keep in CrashLoopBackOff) was also found and fixed
# during re-verification -- see README.md's "A fourth issue" section.
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"
# Step 2's grant top-up for its admin account (I-0076).
source "$(dirname "${BASH_SOURCE[0]}")/lib-admin-grants.sh"

# flai's checks, and `flai kluster exec`, run this with the story namespace's
# FLAI_KLUSTER_* variables: take the namespace, prefix, and tokens from them
# unless the KLUSTER_* ones below are given (S-0017).
KLUSTER_NAMESPACE="${KLUSTER_NAMESPACE:-${FLAI_KLUSTER_NAMESPACE:-}}"
KLUSTER_PREFIX="${KLUSTER_PREFIX:-${FLAI_KLUSTER_PREFIX:-}}"
if [[ -z "${KLUSTER_TOKENS:-}" && -n "${FLAI_KLUSTER_STATE:-}" && -r "${FLAI_KLUSTER_STATE}/tokens.env" ]]; then
  KLUSTER_TOKENS="${FLAI_KLUSTER_STATE}/tokens.env"
fi

require_cmd curl
require_cmd openssl
require_cmd python3
require_cmd kubectl
# Bounds every connect to the cluster and to a local port-forward.
require_cmd timeout
# Step 2b's WebSocket client (ws-client.mjs).
require_cmd node

# A story's namespace from flai's kluster: block (README.md, "Story namespaces
# through flai's kluster: block"): KLUSTER_NAMESPACE=s-0006 runs the scenario
# against s-0006 instead of authstar. Its Postgres databases carry the
# namespace's prefix, s0006_, which KLUSTER_PREFIX overrides. KLUSTER_TOKENS
# names the tokens.env its deploy kept, read for the operator tokens below.
AUTHSTAR_NAMESPACE="${KLUSTER_NAMESPACE:-$AUTHSTAR_NAMESPACE}"
if [[ "$AUTHSTAR_NAMESPACE" == "authstar" ]]; then
  DB_PREFIX="${KLUSTER_PREFIX:-}"
else
  DB_PREFIX="${KLUSTER_PREFIX:-${AUTHSTAR_NAMESPACE//-/}_}"
fi
if [[ -n "${KLUSTER_TOKENS:-}" ]]; then
  [[ -r "$KLUSTER_TOKENS" ]] || die "KLUSTER_TOKENS names $KLUSTER_TOKENS, which cannot be read"
  # shellcheck source=/dev/null
  source "$KLUSTER_TOKENS"
fi
log "namespace $AUTHSTAR_NAMESPACE, database prefix '${DB_PREFIX}'"

# A k3d cluster's API port moves when its containers restart, and flai's kept
# kubeconfig then names a port nothing listens on (I-0023). scripts/lib-kluster.sh
# then writes a copy naming the new port to FLAI_KLUSTER_STATE/kubeconfig for
# the deploy: use it here too when the kubeconfig given does not answer.
# The probe is bounded with timeout: kubectl's --request-timeout does not bound
# the connect, which a closed loopback port on a WSL2 host leaves hanging.
cluster_answers() {
  timeout 10 kubectl ${KLUSTER_KUBE_CONTEXT:+--context "$KLUSTER_KUBE_CONTEXT"} \
    get --raw /readyz >/dev/null 2>&1
}
healed_kubeconfig="${FLAI_KLUSTER_STATE:+${FLAI_KLUSTER_STATE}/kubeconfig}"
if [[ -n "$healed_kubeconfig" && -r "$healed_kubeconfig" && "${KUBECONFIG:-}" != "$healed_kubeconfig" ]] \
  && ! cluster_answers; then
  export KUBECONFIG="$healed_kubeconfig"
  cluster_answers \
    || die "the cluster answers neither on the kubeconfig given nor on $healed_kubeconfig; run flai kluster up to write it again"
  log "the cluster does not answer on the kubeconfig given; using $healed_kubeconfig, which the deploy wrote with the API's new port"
fi

TENANT_SLUG="${TENANT_SLUG:-acme}"
# The tenant's domain: portcullis.yaml's hosts for acme sit under it, and its
# JWKS host is authstar.<domain> (ADR 0091).
TENANT_DOMAIN="${TENANT_DOMAIN:-${TENANT_SLUG}.authstar.app}"
DEX_LOGIN="${DEX_LOGIN:-admin@example.com}"
DEX_PASSWORD="${DEX_PASSWORD:-password}"

TOWER_LOCAL_PORT="${TOWER_LOCAL_PORT:-19443}"
PORTCULLIS_LOCAL_PORT="${PORTCULLIS_LOCAL_PORT:-19080}"
DEX_LOCAL_PORT="${DEX_LOCAL_PORT:-19081}"
KEEP_LOCAL_PORT="${KEEP_LOCAL_PORT:-19091}"
CHRONICLE_LOCAL_PORT="${CHRONICLE_LOCAL_PORT:-19093}"
HERALD_LOCAL_PORT="${HERALD_LOCAL_PORT:-19090}"
WS_ECHO_LOCAL_PORT="${WS_ECHO_LOCAL_PORT:-19094}"

WORKDIR="$(mktemp -d)"
# lib.sh's port_forward disowns each kubectl and keeps its PID in PF_PIDS:
# the EXIT trap stops them, on a die as well as at the end.
trap 'kill "${PF_PIDS[@]}" 2>/dev/null || true; rm -rf "$WORKDIR"' EXIT
# Any command this script does not guard that fails logs a FAIL line naming
# the step, the command, and its exit code before the script exits (I-0032).
trap_step_failure

PASS=0
FAIL=0
SKIP=0
pass() { log "PASS: $1"; PASS=$((PASS + 1)); }
fail() { log "FAIL: $1"; FAIL=$((FAIL + 1)); }
skip() { log "SKIP: $1"; SKIP=$((SKIP + 1)); }

# set_urls writes each service's local URL from its port.
set_urls() {
  TOWER_URL="https://localhost:${TOWER_LOCAL_PORT}"
  PORTCULLIS_URL="http://localhost:${PORTCULLIS_LOCAL_PORT}"
  DEX_URL="http://localhost:${DEX_LOCAL_PORT}"
  KEEP_URL="http://localhost:${KEEP_LOCAL_PORT}"
  CHRONICLE_URL="http://localhost:${CHRONICLE_LOCAL_PORT}"
  HERALD_URL="http://localhost:${HERALD_LOCAL_PORT}"
  WS_ECHO_URL="http://localhost:${WS_ECHO_LOCAL_PORT}"
}

# restart_since prints the time, RFC 3339 in UTC, that wait_for_signet_restart
# reads the restart-lock line from.
restart_since() { date -u +%Y-%m-%dT%H:%M:%SZ; }

# tower_operator METHOD PATH [BODY] calls tower's operator tree with the
# operator token, and prints the body, then the HTTP status on a line of its
# own.
tower_operator() {
  local method="$1" path="$2" body="${3:-}"
  if [[ -n "$body" ]]; then
    curl -sk -X "$method" "${TOWER_URL}/operator/tenants/${TENANT_SLUG}${path}" \
      -H "Authorization: Bearer ${TOWER_OPERATOR_TOKEN}" -H "X-Operator-Actor: scenario-script" \
      -H "Content-Type: application/json" -d "$body" -w '\n%{http_code}'
  else
    curl -sk -X "$method" "${TOWER_URL}/operator/tenants/${TENANT_SLUG}${path}" \
      -H "Authorization: Bearer ${TOWER_OPERATOR_TOKEN}" -H "X-Operator-Actor: scenario-script" -w '\n%{http_code}'
  fi
}

log "starting port-forwards"
port_forward tower TOWER_LOCAL_PORT 8080
port_forward portcullis PORTCULLIS_LOCAL_PORT 3710
port_forward dex DEX_LOCAL_PORT 5556 dex
port_forward keep KEEP_LOCAL_PORT 8080
port_forward chronicle CHRONICLE_LOCAL_PORT 3000
port_forward ws-echo WS_ECHO_LOCAL_PORT 8080

TOWER_OPERATOR_TOKEN="${TOWER_OPERATOR_TOKEN:-dev-placeholder-nWvzdBisvYWVX4ZqZ4iE3k7jC-dmh5nbrU_9DcI536A}"

##############################################################################
step "1/6: tenant provisioning (tower, real, idempotent)"
##############################################################################
# Provisioning pushes the tenant's keys to portcullis's signet bundle and its
# contact-hash pepper to tower's (tower/src/routes/provisioning.ts). Each then
# restarts under signet's restart lock, so mark both before the step and wait
# for their restarts after it (I-0035).
provision_since="$(restart_since)"
tower_mark="$(restart_mark "$AUTHSTAR_NAMESPACE" tower)"
portcullis_mark="$(restart_mark "$AUTHSTAR_NAMESPACE" portcullis)"
provision_response="$(curl -sk -X POST "${TOWER_URL}/tenants" \
  -H "Authorization: Bearer ${TOWER_OPERATOR_TOKEN}" \
  -H "Content-Type: application/json" \
  -d "{\"slug\":\"${TENANT_SLUG}\",\"name\":\"Acme Corp\",\"domain\":\"${TENANT_DOMAIN}\",\"adminEmail\":\"${DEX_LOGIN}\"}" \
  -w '\n%{http_code}')"
provision_status="$(echo "$provision_response" | tail -1)"
if [[ "$provision_status" == "201" || "$provision_status" == "200" ]]; then
  pass "tenant provisioning ($provision_status)"
else
  fail "tenant provisioning (HTTP $provision_status): $(echo "$provision_response" | head -1)"
fi

# tenant_domain prints the domain tower answers for the tenant, empty when it
# has none. GET /tenants/:tenantSlug has no permission gate (tower's
# routes/tenants.ts); the operator bearer is sent all the same.
tenant_domain() {
  curl -sk "${TOWER_URL}/tenants/${TENANT_SLUG}" \
    -H "Authorization: Bearer ${TOWER_OPERATOR_TOKEN}" \
    | python3 -c 'import json,sys; d=json.load(sys.stdin); print(d.get("domain") or "")' 2>/dev/null || true
}

# A tenant made before by a run without a domain keeps none through a second
# POST, so give it the domain through ADR 0093's own route.
answered_domain="$(tenant_domain)"
if [[ -z "$answered_domain" ]]; then
  domain_response="$(curl -sk -X PATCH "${TOWER_URL}/tenants/${TENANT_SLUG}/domain" \
    -H "Authorization: Bearer ${TOWER_OPERATOR_TOKEN}" \
    -H "Content-Type: application/json" \
    -d "{\"domain\":\"${TENANT_DOMAIN}\"}" \
    -w '\n%{http_code}')"
  log "PATCH /tenants/${TENANT_SLUG}/domain answered HTTP $(echo "$domain_response" | tail -1)"
  answered_domain="$(tenant_domain)"
fi
if [[ "$answered_domain" == "$TENANT_DOMAIN" ]]; then
  pass "tower answers ${TENANT_SLUG}'s domain ${TENANT_DOMAIN}"
else
  fail "tower answers ${TENANT_SLUG}'s domain as '${answered_domain}', expected ${TENANT_DOMAIN}"
fi

# Step 2 logs in through portcullis, whose callback resolves the identity at
# tower: wait for both restarts step 1 set off before it begins.
wait_for_signet_restart "$AUTHSTAR_NAMESPACE" tower "$tower_mark" "$provision_since"
wait_for_signet_restart "$AUTHSTAR_NAMESPACE" portcullis "$portcullis_mark" "$provision_since"
refresh_port_forward tower TOWER_LOCAL_PORT 8080
refresh_port_forward portcullis PORTCULLIS_LOCAL_PORT 3710

##############################################################################
step "2/6: portcullis + Dex login (real OAuth2/PKCE, no browser)"
##############################################################################
# The first-admin invite tower issued when step 1 set the domain carries the
# tenant's permissions (analytics:read among them, which step 6 needs).
# Redeeming it at login is how an account gets them (ADR 0092): portcullis
# keeps ?invite= in the authstar-pending-invite cookie and hands it to tower
# from the callback. Its token is tower's createInviteToken
# (routes/provisioning.ts): the first 40 hex characters of
# sha256("<slug>:<contactId>:admin-invite"). A run after the first finds it
# redeemed already, so the login grants nothing, and an account whose first
# login got none of its grants would keep none (I-0076). So once the login
# passes, ensure_admin_grants (lib-admin-grants.sh) reads the invite through
# tower's operator API and, when it is accepted, grants the login's account
# each permission and role it carries that the account lacks. A pending
# invite gets nothing: that is this login's own redemption failing (I-0054),
# which step 6 must still report.
invite_contact_id="$(kube exec -n postgres statefulset/postgresql -- env PGPASSWORD=postgres psql -U postgres -d "${DB_PREFIX}tower" -tA -c \
  "select id from contacts where tenant = '${TENANT_SLUG}' and email = '${DEX_LOGIN}' limit 1;" 2>/dev/null || echo "")"
invite_query=""
if [[ -n "$invite_contact_id" ]]; then
  invite_token="$(printf '%s' "${TENANT_SLUG}:${invite_contact_id}:admin-invite" | openssl dgst -sha256 | sed 's/^.* //' | cut -c1-40)"
  invite_query="?invite=${invite_token}"
else
  log "no bootstrap contact for ${DEX_LOGIN} in ${DB_PREFIX}tower; logging in without the first-admin invite"
fi

login_headers="$WORKDIR/login-headers.txt"
curl -s -D "$login_headers" -o /dev/null \
  "${PORTCULLIS_URL}/oauth2/dex/login${invite_query}" -H "Host: ${TENANT_SLUG}.authstar.app"

location="$(grep -i '^location:' "$login_headers" | sed 's/^[Ll]ocation: //' | tr -d '\r')"
query="$(echo "$location" | sed 's|.*/auth?||')"
oauth_state="$(grep -i 'oauth2-state=' "$login_headers" | sed -E 's/.*oauth2-state=([^;]+);.*/\1/')"
pkce_verifier="$(grep -i 'oauth2-pkce-verifier=' "$login_headers" | sed -E 's/.*oauth2-pkce-verifier=([^;]+);.*/\1/')"
pending_invite="$(grep -i 'authstar-pending-invite=' "$login_headers" | sed -E 's/.*authstar-pending-invite=([^;]+);.*/\1/' | tr -d '\r' || true)"
invite_cookie=""
[[ -z "$pending_invite" ]] || invite_cookie="; authstar-pending-invite=${pending_invite}"

if [[ -z "$oauth_state" || -z "$pkce_verifier" ]]; then
  diagnose_failure "$AUTHSTAR_NAMESPACE" portcullis
  fail "login step 1 (portcullis /oauth2/dex/login) -- no state/PKCE cookies returned"
else
  step2_headers="$WORKDIR/step2-headers.txt"
  curl -s -D "$step2_headers" -o /dev/null "${DEX_URL}/auth?${query}"
  loc2="$(grep -i '^location:' "$step2_headers" | sed 's/^[Ll]ocation: //' | tr -d '\r')"

  step3_headers="$WORKDIR/step3-headers.txt"
  curl -s -D "$step3_headers" -o /dev/null "${DEX_URL}${loc2}"
  loc3="$(grep -i '^location:' "$step3_headers" | sed 's/^[Ll]ocation: //' | tr -d '\r')"
  dex_state="$(echo "$loc3" | sed -E 's/.*state=([^&]+).*/\1/')"

  step5_headers="$WORKDIR/step5-headers.txt"
  curl -s -D "$step5_headers" -o /dev/null -X POST \
    "${DEX_URL}/auth/local/login?back=&state=${dex_state}" \
    --data-urlencode "login=${DEX_LOGIN}" \
    --data-urlencode "password=${DEX_PASSWORD}"
  loc5="$(grep -i '^location:' "$step5_headers" | sed 's/^[Ll]ocation: //' | tr -d '\r')"
  code="$(echo "$loc5" | sed -E 's/.*code=([^&]+).*/\1/')"
  callback_state="$(echo "$loc5" | sed -E 's/.*state=([^&]+).*/\1/')"

  if [[ -z "$code" ]]; then
    fail "login step 5 (Dex local login) -- no authorization code returned"
  else
    callback_headers="$WORKDIR/callback-headers.txt"
    curl -s -D "$callback_headers" -o /dev/null \
      "${PORTCULLIS_URL}/oauth2/dex/callback?code=${code}&state=${callback_state}" \
      -H "Host: ${TENANT_SLUG}.authstar.app" \
      -H "Cookie: oauth2-state=${oauth_state}; oauth2-pkce-verifier=${pkce_verifier}${invite_cookie}"

    if grep -qi '^set-cookie: jwt=' "$callback_headers"; then
      pass "portcullis + Dex login -- real jwt session cookie issued"
      session_jwt="$(grep -i '^set-cookie: jwt=' "$callback_headers" | sed -E 's/^[Ss]et-[Cc]ookie: jwt=([^;]+);.*/\1/' | tr -d '\r')"
    else
      callback_status="$(grep -i '^HTTP/' "$callback_headers" | tail -1)"
      # The callback resolves the identity at tower (I-0051, I-0084): print
      # both services' logs and Postgres's state before the step fails.
      diagnose_failure "$AUTHSTAR_NAMESPACE" portcullis tower
      fail "login step 6 (portcullis callback, $callback_status) -- no jwt cookie in response"
    fi
  fi
fi

# The grant top-up (I-0076), once the login has passed with the first-admin
# invite: the login's account is the one whose contact is DEX_LOGIN.
if [[ -n "${session_jwt:-}" && -n "${invite_token:-}" ]]; then
  if ! admin_account="$(login_account_id "$DEX_LOGIN")"; then
    fail "admin grant top-up -- could not find the login's account in tower"
  elif ensure_admin_grants "$invite_token" "$admin_account"; then
    pass "admin grant top-up -- ${ADMIN_GRANTS_MADE} grant(s) made from the first-admin invite"
  else
    fail "admin grant top-up -- tower refused a read or a grant (see the line above)"
  fi
fi

##############################################################################
step "2b: WebSocket through portcullis -> ws-echo, which verifies the internal JWT (S-0058)"
##############################################################################
# Tenant acme's wsecho application (config/authstar/portcullis.yaml) on its own
# host routes to ws-echo (manifests/18-ws-echo.yaml), which verifies the ES256
# internal JWT portcullis forwards on the handshake against acme's JWKS and
# answers 401 to one that does not verify. With step 2's session cookie and
# the application's cors.origin as Origin, the handshake gets its 101, ws-echo
# sends its hello frame unprompted with the token's sub, and echoes a message.
# The session's sub is the login's email, and so is the internal JWT's
# (portcullis's jwt/session.rs and jwt/internal.rs), so the hello's sub must be
# the session's. Two handshakes portcullis must refuse itself follow: no
# session (the gate redirects to the application's loginUrl) and a foreign
# Origin (403 from cors.rs, before the gate). ws-echo's /stats counts every
# handshake it saw, so unchanged counts show neither reached it.
WS_CLIENT="$(dirname "${BASH_SOURCE[0]}")/ws-client.mjs"
WS_HOST="ws.${TENANT_DOMAIN}"
WS_ORIGIN="https://${TENANT_DOMAIN}"
WS_FOREIGN_ORIGIN="https://evil.example"

# ws_client runs ws-client.mjs in mode $1 against portcullis on the wsecho host,
# with the session JWT $2 (empty for none) in its environment, never argv.
ws_client() {
  local mode="$1" jwt="$2"
  shift 2
  WS_SESSION_JWT="$jwt" node "$WS_CLIENT" "$mode" --port "$PORTCULLIS_LOCAL_PORT" --host "$WS_HOST" "$@"
}
# ws_stats prints ws-echo's /stats answer, empty when it gives none.
ws_stats() { curl -s --max-time 5 "${WS_ECHO_URL}/stats" || true; }
# json_field prints field $2 of the JSON object $1, empty when it has none.
json_field() { printf '%s' "$1" | python3 -c "import json,sys; print(json.load(sys.stdin).get('$2', ''))" 2>/dev/null || true; }

if [[ -z "${session_jwt:-}" ]]; then
  fail "WebSocket through portcullis -- no session cookie from the login step to open it with"
else
  session_sub="$(printf '%s' "$session_jwt" | python3 -c 'import base64,json,sys; p=sys.stdin.read().split(".")[1]; p+="="*(-len(p)%4); print(json.loads(base64.urlsafe_b64decode(p))["sub"])' 2>/dev/null || true)"
  ws_err="$WORKDIR/ws-client.err"

  stats_before_open="$(ws_stats)"
  if ws_open="$(ws_client open "$session_jwt" --origin "$WS_ORIGIN" 2>"$ws_err")"; then
    pass "WebSocket through portcullis with the session and Origin ${WS_ORIGIN}: 101, and the echo of a message came back"
    ws_sub="$(json_field "$ws_open" sub)"
    if [[ -n "$ws_sub" && "$ws_sub" == "$session_sub" ]]; then
      pass "ws-echo sent its hello unprompted, with the sub of the internal JWT it verified (${ws_sub}), the session's"
    else
      fail "ws-echo's hello carries sub '${ws_sub}', expected the session's '${session_sub}': $ws_open"
    fi
  else
    fail "WebSocket through portcullis with the session and Origin ${WS_ORIGIN}: expected a 101, the hello, and the echo: $(cat "$ws_err")"
  fi

  stats_before="$(ws_stats)"
  accepted_before="$(json_field "$stats_before_open" accepted)"
  accepted_after="$(json_field "$stats_before" accepted)"
  if [[ -n "$accepted_before" && -n "$accepted_after" ]] && (( accepted_after == accepted_before + 1 )); then
    pass "ws-echo counts the session's handshake as accepted (${accepted_before} -> ${accepted_after})"
  else
    fail "ws-echo's accepted handshakes went '${accepted_before}' -> '${accepted_after}', expected one more (/stats: '${stats_before_open}' -> '${stats_before}')"
  fi

  if ws_refused="$(ws_client refuse "" --origin "$WS_ORIGIN" 2>"$ws_err")"; then
    pass "portcullis refuses a WebSocket handshake with no session (HTTP $(json_field "$ws_refused" status), Location '$(json_field "$ws_refused" location)')"
  else
    fail "WebSocket handshake with no session: expected portcullis to refuse it with no 101: $(cat "$ws_err")"
  fi

  if ws_refused="$(ws_client refuse "$session_jwt" --origin "$WS_FOREIGN_ORIGIN" 2>"$ws_err")"; then
    ws_refused_status="$(json_field "$ws_refused" status)"
    if [[ "$ws_refused_status" == "403" ]]; then
      pass "portcullis refuses a WebSocket handshake from Origin ${WS_FOREIGN_ORIGIN}, outside cors.origin (HTTP 403)"
    else
      fail "WebSocket handshake from Origin ${WS_FOREIGN_ORIGIN}: refused with HTTP ${ws_refused_status}, expected 403 from cors.origin"
    fi
  else
    fail "WebSocket handshake from Origin ${WS_FOREIGN_ORIGIN}: expected portcullis to refuse it with 403: $(cat "$ws_err")"
  fi

  stats_after="$(ws_stats)"
  if [[ -n "$stats_before" && "$stats_before" == "$stats_after" ]]; then
    pass "ws-echo saw neither refused handshake (/stats ${stats_after})"
  else
    fail "ws-echo's /stats went '${stats_before}' -> '${stats_after}', expected no change: a refused handshake reached the upstream"
  fi
fi

##############################################################################
step "3/6: verify tower actually resolved/created the account"
##############################################################################
accounts_response="$(curl -sk "${TOWER_URL}/operator/tenants/${TENANT_SLUG}/accounts" \
  -H "Authorization: Bearer ${TOWER_OPERATOR_TOKEN}" \
  -H "X-Operator-Actor: scenario-script" \
  -w '\n%{http_code}')"
accounts_status="$(echo "$accounts_response" | tail -1)"
accounts_body="$(echo "$accounts_response" | sed '$d')"
if [[ "$accounts_status" == "200" ]] && echo "$accounts_body" | python3 -c 'import json,sys; d=json.load(sys.stdin); sys.exit(0 if len(d) > 0 else 1)' 2>/dev/null; then
  pass "tower resolved a real account via the login flow"
else
  fail "tower account verification (HTTP $accounts_status): $accounts_body"
fi

##############################################################################
step "4/6: keep billing -- real Stripe-signature-verified webhook"
##############################################################################
KEEP_WEBHOOK_SECRET="${KEEP_WEBHOOK_SECRET:-whsec_PlaceholderAcmeDevWebhookSigningSecret0000}"
payload='{"id":"evt_scenario","type":"customer.subscription.created","data":{"object":{"id":"sub_scenario","customer":"cus_scenario","status":"active","current_period_end":1999999999,"items":{"data":[{"price":{"id":"price_scenario"}}]}}}}'
ts="$(date +%s)"
sig="$(printf '%s.%s' "$ts" "$payload" | openssl dgst -sha256 -hmac "$KEEP_WEBHOOK_SECRET" | sed 's/^.* //')"
webhook_response="$(curl -s -X POST "${KEEP_URL}/_authstar/webhooks/stripe" \
  -H "x-authstar-tenant-slug: ${TENANT_SLUG}" \
  -H "stripe-signature: t=${ts},v1=${sig}" \
  -H "Content-Type: application/json" \
  -d "$payload" \
  -w '\n%{http_code}')"
webhook_status="$(echo "$webhook_response" | tail -1)"
if [[ "$webhook_status" == "200" ]]; then
  pass "keep billing webhook (real Stripe HMAC signature verified)"
else
  fail "keep billing webhook (HTTP $webhook_status): $(echo "$webhook_response" | head -1)"
fi

##############################################################################
step "4b: self-service widget route -- portcullis /_authstar/me/subscription -> keep (S-0006, ADR 0071)"
##############################################################################
# Through portcullis with the real session cookie from step 2, so the gate mints the
# internal JWT keep verifies. The account from step 3 has no subscription (step 4's
# webhook is scoped to cus_scenario, not this login), so the contract is the
# all-null shape, not a 404 (design/stories/keep/006).
if [[ -z "${session_jwt:-}" ]]; then
  fail "me/subscription -- no session cookie from the login step to call it with"
else
  me_response="$(curl -s "${PORTCULLIS_URL}/_authstar/me/subscription" \
    -H "Host: ${TENANT_SLUG}.authstar.app" \
    -H "Cookie: jwt=${session_jwt}" \
    -w '\n%{http_code}')"
  me_status="$(echo "$me_response" | tail -1)"
  me_body="$(echo "$me_response" | head -1)"
  if [[ "$me_status" == "200" ]] && echo "$me_body" | python3 -c 'import json,sys; d=json.load(sys.stdin); sys.exit(0 if set(d)=={"status","planName","currentPeriodEnd"} else 1)' 2>/dev/null; then
    pass "me/subscription through portcullis (gate -> internal JWT -> keep): $me_body"
  elif [[ "$me_status" == "503" ]]; then
    # Keep answers 503 only for a degraded internal JWT: portcullis could not reach
    # tower and failed open (ADR 0003, I-0038). That is tower's fault, not authorization's.
    fail "me/subscription through portcullis (HTTP 503): keep saw a degraded token, so portcullis could not reach tower -- read tower's pod restarts and portcullis's 'enrichment unreachable, failing open' warning: $me_body"
  else
    fail "me/subscription through portcullis (HTTP $me_status): $me_body"
  fi
fi

##############################################################################
step "4c: hosted upgrade page -- portcullis /_authstar/upgrade -> web -> keep -> Stripe test mode (S-0007, ADR 0065)"
##############################################################################
# Through portcullis on the tenant's host with step 2's session cookie, so the
# gate mints the internal JWT web verifies at the tenant's JWKS host
# (web's tls-front in integration/values/kluster.yaml). Web's form actions are posted with the
# Origin the browser would send, the tenant's https host: web takes its own
# origin from portcullis's X-Forwarded-Host (HOST_HEADER), so SvelteKit's CSRF
# check compares the two.
#
# The Stripe half needs a test-mode key in STRIPE_LIVE_TEST_SECRET_KEY
# (sk_test_ or rk_test_; exported, so this script sees it). Without one, keep's
# stripe-secret-key-acme stays lib-secrets.sh's placeholder, which Stripe
# refuses, and the checks that call Stripe are skipped. The key is never
# printed: it reaches curl through files under $WORKDIR, never argv.
#
# Paying on Stripe's hosted page needs a browser. So once web has answered
# with the real test-mode Checkout session keep created, this step makes a
# subscription for the same price and customer through Stripe's API, then
# delivers the checkout.session.completed Stripe would send, naming that
# session and subscription, signed with the tenant's webhook secret. Keep
# fetches the subscription back from Stripe (routes/webhooks.ts), records it,
# which /_authstar/me/subscription then answers, and grants the plan's role,
# which tower's account then holds. The plan's role is an application role
# tower defines through its operator tree, on the application portcullis.yaml
# fronts as chronicle, which keep accepts once its reference cache has
# learned it (ADR 0047). Cleaning up, the step cancels the subscription at
# Stripe and delivers the customer.subscription.deleted Stripe would send,
# so keep revokes the role again and the next run sees it granted afresh.
UPGRADE_HOST="${TENANT_SLUG}.authstar.app"
UPGRADE_ORIGIN="https://${UPGRADE_HOST}"
UPGRADE_PLAN_NAME="${UPGRADE_PLAN_NAME:-Golden path pro}"
UPGRADE_PRICE_LOOKUP_KEY="${UPGRADE_PRICE_LOOKUP_KEY:-authstar-golden-path-monthly}"
UPGRADE_ROLE="${UPGRADE_ROLE:-golden-path-pro}"
UPGRADE_ROLE_APPLICATION="${UPGRADE_ROLE_APPLICATION:-chronicle}"
# How long keep's reference cache may take to accept the role, and tower to
# grant or revoke it, before the check fails.
UPGRADE_ROLE_WAIT_SECONDS="${UPGRADE_ROLE_WAIT_SECONDS:-90}"
# Stripe redelivers an event its endpoint answered with a 5xx; step 4c does
# the same for a 500 (keep's per-call bound or whole-request deadline, I-0069):
# at most this many more tries, this long apart, none begun once the window
# since the first 500 has passed.
STRIPE_REDELIVERY_TRIES="${STRIPE_REDELIVERY_TRIES:-3}"
STRIPE_REDELIVERY_PAUSE_SECONDS="${STRIPE_REDELIVERY_PAUSE_SECONDS:-5}"
STRIPE_REDELIVERY_WINDOW_SECONDS="${STRIPE_REDELIVERY_WINDOW_SECONDS:-60}"

# web_page PATH prints the body of GET PATH through portcullis, then its HTTP
# status on a line of its own.
web_page() {
  curl -s "${PORTCULLIS_URL}$1" -H "Host: ${UPGRADE_HOST}" -H "Cookie: jwt=${session_jwt}" -w '\n%{http_code}'
}

# web_action PATH ARGS... posts a form to the SvelteKit action at PATH as
# use:enhance does, and prints SvelteKit's JSON action result (type success,
# failure, or redirect), then the HTTP status on a line of its own. ARGS are
# curl --data-urlencode arguments.
web_action() {
  local path="$1"
  shift
  curl -s -X POST "${PORTCULLIS_URL}${path}" -H "Host: ${UPGRADE_HOST}" -H "Cookie: jwt=${session_jwt}" \
    -H "Origin: ${UPGRADE_ORIGIN}" -H "Accept: application/json" -H "x-sveltekit-action: true" \
    "$@" -w '\n%{http_code}'
}

# stripe_api METHOD PATH ARGS... calls Stripe's API with the test-mode key from
# the curl config file, and prints the JSON body. ARGS are curl -d arguments.
stripe_api() {
  local method="$1" path="$2"
  shift 2
  curl -s -K "$WORKDIR/stripe-curl.conf" -X "$method" "https://api.stripe.com/v1${path}" "$@"
}

# json_field EXPR prints EXPR evaluated in Python against the JSON on stdin as
# d, empty when the JSON or the field is missing.
json_field() {
  python3 -c "import json,sys
try:
    d=json.load(sys.stdin); v=$1
    print('' if v is None else v)
except Exception:
    print('')"
}

# account_holds_role ACCOUNT exits 0 when tower's account ACCOUNT holds
# UPGRADE_ROLE on UPGRADE_ROLE_APPLICATION in grantedRoles. Keep publishes the
# role's scope as the bare application slug, tower's own grants as
# {application}: either counts.
account_holds_role() {
  tower_operator GET "/accounts/$1" | sed '$d' | ROLE="$UPGRADE_ROLE" APP="$UPGRADE_ROLE_APPLICATION" python3 -c '
import json, os, sys
try:
    roles = json.load(sys.stdin).get("grantedRoles") or []
except Exception:
    sys.exit(1)
app = os.environ["APP"]
held = any(r.get("name") == os.environ["ROLE"] and (r.get("scope") == app or (isinstance(r.get("scope"), dict) and r["scope"].get("application") == app)) for r in roles)
sys.exit(0 if held else 1)'
}

# wait_for_role ACCOUNT WANT waits, at most UPGRADE_ROLE_WAIT_SECONDS, until
# tower's account ACCOUNT holds the plan's role (WANT held) or does not (WANT
# absent), and exits 1 on the timeout.
wait_for_role() {
  local deadline=$((SECONDS + UPGRADE_ROLE_WAIT_SECONDS))
  while (( SECONDS < deadline )); do
    if account_holds_role "$1"; then
      [[ "$2" == "held" ]] && return 0
    else
      [[ "$2" == "absent" ]] && return 0
    fi
    sleep 2
  done
  return 1
}

# deliver_stripe_event PAYLOAD posts PAYLOAD to portcullis's webhook route on
# the tenant's host, signed with the tenant's webhook secret as Stripe signs,
# and prints the body, then the HTTP status on a line of its own.
deliver_stripe_event() {
  local ts sig
  ts="$(date +%s)"
  sig="$(printf '%s.%s' "$ts" "$1" | openssl dgst -sha256 -hmac "$KEEP_WEBHOOK_SECRET" | sed 's/^.* //')"
  curl -s -X POST "${PORTCULLIS_URL}/_authstar/webhooks/stripe" \
    -H "Host: ${UPGRADE_HOST}" \
    -H "stripe-signature: t=${ts},v1=${sig}" \
    -H "Content-Type: application/json" \
    -d "$1" \
    -w '\n%{http_code}'
}

# upgrade_plan_id prints the id of the plan the upgrade page body on stdin
# lists under UPGRADE_PLAN_NAME, empty when it lists none.
upgrade_plan_id() {
  python3 -c '
import re, sys
html, name = sys.stdin.read(), sys.argv[1]
for m in re.finditer(r"data-testid=\"upgrade-plan-([^\"]+)\"(.*?)</li>", html, re.S):
    if name in m.group(2):
        print(m.group(1)); break
' "$UPGRADE_PLAN_NAME"
}

# upgrade_plan_html ID prints the list item of plan ID from the upgrade page
# body on stdin.
upgrade_plan_html() {
  python3 -c '
import re, sys
html, plan = sys.stdin.read(), sys.argv[1]
m = re.search(r"data-testid=\"upgrade-plan-" + re.escape(plan) + r"\"(.*?)</li>", html, re.S)
print(m.group(1) if m else "")
' "$1"
}

if [[ -z "${session_jwt:-}" ]]; then
  fail "upgrade page -- no session cookie from the login step to open it with"
else
  upgrade_response="$(web_page /_authstar/upgrade)"
  upgrade_status="$(echo "$upgrade_response" | tail -1)"
  upgrade_body="$(echo "$upgrade_response" | sed '$d')"
  if [[ "$upgrade_status" == "200" ]] && grep -q 'Choose a plan' <<<"$upgrade_body" \
    && ! grep -q 'data-testid="upgrade-notice"' <<<"$upgrade_body"; then
    pass "upgrade page through portcullis (gate -> internal JWT -> web verifies at the JWKS host -> keep lists plans)"
  else
    fail "upgrade page through portcullis (HTTP $upgrade_status): web refused the forwarded token or could not list keep's plans: $(head -c 300 <<<"$upgrade_body")"
  fi

  for page in success cancelled; do
    page_response="$(web_page "/_authstar/upgrade/${page}")"
    page_status="$(echo "$page_response" | tail -1)"
    if [[ "$page_status" == "200" ]] && grep -q "data-testid=\"upgrade-${page}\"" <<<"$page_response"; then
      pass "upgrade ${page} page renders through portcullis"
    else
      fail "upgrade ${page} page through portcullis (HTTP $page_status)"
    fi
  done

  stripe_key="${STRIPE_LIVE_TEST_SECRET_KEY:-}"
  case "$stripe_key" in
    sk_test_*|rk_test_*) stripe_ready=1 ;;
    *) stripe_ready="" ;;
  esac

  if [[ -z "$stripe_ready" ]]; then
    skip "upgrade checkout, webhook, and subscription -- STRIPE_LIVE_TEST_SECRET_KEY is not an exported sk_test_/rk_test_ key, so keep's stripe-secret-key-acme stays the placeholder Stripe refuses (README.md, golden-path step 4c)"
  else
    (umask 077 && printf 'user = "%s:"\n' "$stripe_key" > "$WORKDIR/stripe-curl.conf" \
      && printf '%s' "$stripe_key" > "$WORKDIR/stripe-key")
    unset stripe_key

    # Keep takes the key through web's billing settings form, as an admin
    # sets it. Keep checks it against Stripe, pushes it to its own signet
    # bundle at secrets/<namespace>/keep/ (I-0048), and restarts under
    # signet's restart lock: wait for that before the plan mapping and checkout.
    keep_since="$(restart_since)"
    keep_mark="$(restart_mark "$AUTHSTAR_NAMESPACE" keep)"
    config_response="$(web_action /billing/stripe-config \
      --data-urlencode "secretKey@${WORKDIR}/stripe-key" \
      --data-urlencode "webhookSecret=${KEEP_WEBHOOK_SECRET}")"
    rm -f "$WORKDIR/stripe-key"
    config_result="$(echo "$config_response" | sed '$d' | json_field 'd.get("type")')"
    if [[ "$config_result" == "success" ]]; then
      pass "keep takes the test-mode Stripe key through web's billing settings (keep validated it with Stripe and pushed it to its signet bundle)"
    else
      fail "keep's Stripe key through web's billing settings (HTTP $(echo "$config_response" | tail -1)): $(echo "$config_response" | sed '$d' | head -c 300)"
    fi
    wait_for_signet_restart "$AUTHSTAR_NAMESPACE" keep "$keep_mark" "$keep_since"
    refresh_port_forward keep KEEP_LOCAL_PORT 8080

    # A test-mode recurring price, found by its lookup key, else made once.
    price_id="$(stripe_api GET /prices -G --data-urlencode "lookup_keys[]=${UPGRADE_PRICE_LOOKUP_KEY}" -d active=true \
      | json_field 'd["data"][0]["id"] if d["data"] else None')"
    if [[ -z "$price_id" ]]; then
      product_id="$(stripe_api POST /products -d "name=authstar golden path" -d "metadata[authstar]=golden-path" | json_field 'd.get("id")')"
      price_id="$(stripe_api POST /prices -d "product=${product_id}" -d unit_amount=1000 -d currency=usd \
        -d "recurring[interval]=month" -d "lookup_key=${UPGRADE_PRICE_LOOKUP_KEY}" | json_field 'd.get("id")')"
      log "made test-mode price ${price_id} (lookup key ${UPGRADE_PRICE_LOOKUP_KEY})"
    fi
    price_json="$(stripe_api GET "/prices/${price_id}")"
    expected_price="$(echo "$price_json" | json_field '"$%.2f" % (d["unit_amount"] / 100) if d.get("currency") == "usd" else None')"

    # The plan's role: an application role tower defines, on the application
    # portcullis.yaml fronts as chronicle. Tower holds no application actor
    # for it until one is made, so the step makes it through the operator
    # tree once (tower's create pushes nothing to portcullis; it publishes
    # application.created, which keep's reference cache consumes).
    app_response="$(tower_operator GET "/applications/${UPGRADE_ROLE_APPLICATION}")"
    if [[ "$(echo "$app_response" | tail -1)" != "200" ]]; then
      app_body="$(SLUG="$UPGRADE_ROLE_APPLICATION" HOST="${UPGRADE_ROLE_APPLICATION}.${TENANT_DOMAIN}" python3 -c '
import json, os
print(json.dumps({"slug": os.environ["SLUG"], "name": os.environ["SLUG"], "hosts": [os.environ["HOST"]], "publicUrl": "https://" + os.environ["HOST"]}))')"
      app_response="$(tower_operator POST /applications "$app_body")"
      log "tower: made application ${UPGRADE_ROLE_APPLICATION} (HTTP $(echo "$app_response" | tail -1))"
    fi
    role_defined="$(tower_operator GET "/role-definitions?scope=${UPGRADE_ROLE_APPLICATION}&status=active" | sed '$d' \
      | ROLE="$UPGRADE_ROLE" python3 -c 'import json,os,sys; print("yes" if any(r.get("name") == os.environ["ROLE"] for r in json.load(sys.stdin)) else "")' 2>/dev/null || true)"
    if [[ -z "$role_defined" ]]; then
      role_body="$(ROLE="$UPGRADE_ROLE" APP="$UPGRADE_ROLE_APPLICATION" python3 -c '
import json, os
print(json.dumps({"name": os.environ["ROLE"], "scope": {"application": os.environ["APP"]}, "description": "Granted by the golden path plan"}))')"
      role_response="$(tower_operator POST /role-definitions "$role_body")"
      role_status="$(echo "$role_response" | tail -1)"
      if [[ "$role_status" == "201" || "$role_status" == "409" ]]; then
        pass "tower defines application role ${UPGRADE_ROLE} on ${UPGRADE_ROLE_APPLICATION} through its operator tree (HTTP $role_status)"
      else
        fail "tower role definition ${UPGRADE_ROLE} on ${UPGRADE_ROLE_APPLICATION} (HTTP $role_status): $(echo "$role_response" | sed '$d' | head -c 300)"
      fi
    else
      pass "tower defines application role ${UPGRADE_ROLE} on ${UPGRADE_ROLE_APPLICATION} (from an earlier run)"
    fi

    # The tenant's active plan mapping on that price, granting that role,
    # made through web's plan-mapping form when the upgrade page lists none
    # by its name. Keep refuses the role until its reference cache has
    # learned it from tower, so the create is tried again until it is taken.
    plan_id="$(web_page /_authstar/upgrade | sed '$d' | upgrade_plan_id)"
    if [[ -z "$plan_id" ]]; then
      mapping_deadline=$((SECONDS + UPGRADE_ROLE_WAIT_SECONDS))
      mapping_tries=0
      while :; do
        mapping_tries=$((mapping_tries + 1))
        mapping_response="$(web_action /billing/plan-mappings/new \
          --data-urlencode "stripePriceId=${price_id}" --data-urlencode "name=${UPGRADE_PLAN_NAME}" \
          --data-urlencode "grantedRoles=${UPGRADE_ROLE_APPLICATION}:${UPGRADE_ROLE}")"
        mapping_location="$(echo "$mapping_response" | sed '$d' | json_field 'd.get("location") if d.get("type") == "redirect" else None')"
        [[ -n "$mapping_location" ]] && break
        (( SECONDS < mapping_deadline )) || break
        sleep 3
      done
      plan_id="${mapping_location##*#}"
      if [[ -n "$mapping_location" && -n "$plan_id" ]]; then
        pass "plan mapping ${plan_id} granting ${UPGRADE_ROLE_APPLICATION}:${UPGRADE_ROLE} made through web's plan-mapping form on test-mode price ${price_id} (keep took the role on try ${mapping_tries})"
      else
        fail "plan mapping through web's plan-mapping form: keep did not take role ${UPGRADE_ROLE_APPLICATION}:${UPGRADE_ROLE} within ${UPGRADE_ROLE_WAIT_SECONDS}s (${mapping_tries} tries; last HTTP $(echo "$mapping_response" | tail -1)): $(echo "$mapping_response" | sed '$d' | head -c 300)"
      fi
    else
      log "plan mapping ${plan_id} ('${UPGRADE_PLAN_NAME}') exists from an earlier run"
    fi

    plan_html="$(web_page /_authstar/upgrade | sed '$d' | upgrade_plan_html "$plan_id")"
    if [[ -n "$plan_id" && -n "$plan_html" ]] && { [[ -z "$expected_price" ]] || grep -qF "$expected_price" <<<"$plan_html"; }; then
      pass "upgrade page lists plan '${UPGRADE_PLAN_NAME}' with its price ${expected_price:-(not usd, not compared)}"
    else
      fail "upgrade page does not list plan '${UPGRADE_PLAN_NAME}' (${plan_id:-no id}) with its price ${expected_price}"
    fi

    # Choosing the plan: a plain form POST, so web answers the 303 a browser
    # follows to Stripe's hosted Checkout. It accepts text/html as a browser
    # does: with curl's */* SvelteKit answers the action as JSON (200).
    choose_headers="$WORKDIR/upgrade-choose-headers.txt"
    choose_status="$(curl -s -D "$choose_headers" -o /dev/null -w '%{http_code}' -X POST "${PORTCULLIS_URL}/_authstar/upgrade" \
      -H "Host: ${UPGRADE_HOST}" -H "Cookie: jwt=${session_jwt}" -H "Origin: ${UPGRADE_ORIGIN}" \
      -H "Accept: text/html,application/xhtml+xml" \
      --data-urlencode "planMappingId=${plan_id}" || true)"
    # No Location header must fail the check below, not stop the script.
    checkout_url="$({ grep -i '^location:' "$choose_headers" || true; } | sed 's/^[Ll]ocation: //' | tr -d '\r')"
    checkout_session="$(grep -oE 'cs_test_[A-Za-z0-9]+' <<<"$checkout_url" | head -1 || true)"
    if [[ "$choose_status" == "303" && "$checkout_url" == https://checkout.stripe.com/* && -n "$checkout_session" ]]; then
      pass "choosing the plan redirects (303) to Stripe test-mode Checkout session ${checkout_session}"
    else
      fail "choosing the plan answered HTTP $choose_status, location '${checkout_url%%#*}', not a 303 to a test-mode checkout.stripe.com session"
    fi

    if [[ -n "$checkout_session" ]]; then
      session_json="$(stripe_api GET "/checkout/sessions/${checkout_session}")"
      session_scope="$(echo "$session_json" | json_field 'd["metadata"]["scope"]')"
      session_customer="$(echo "$session_json" | json_field 'd.get("customer")')"
      session_account="$(echo "$session_scope" | json_field 'd.get("account")')"
      session_success="$(echo "$session_json" | json_field 'd.get("success_url")')"
      if [[ -n "$session_account" && "$session_success" == "${UPGRADE_ORIGIN}/_authstar/upgrade/success" ]]; then
        pass "Stripe's session is for account ${session_account} and returns to ${session_success}"
      else
        fail "Stripe's session ${checkout_session}: scope '${session_scope}', success_url '${session_success}'"
      fi

      # The payment the hosted page would take: Stripe's test card, on the
      # session's customer, or a new one on a first purchase.
      if [[ -z "$session_customer" ]]; then
        session_customer="$(stripe_api POST /customers -d "email=${DEX_LOGIN}" -d "metadata[authstar]=golden-path" | json_field 'd.get("id")')"
      fi
      payment_method="$(stripe_api POST /payment_methods/pm_card_visa/attach -d "customer=${session_customer}" | json_field 'd.get("id")')"
      sub_json="$(stripe_api POST /subscriptions -d "customer=${session_customer}" -d "items[0][price]=${price_id}" \
        -d "default_payment_method=${payment_method}" --data-urlencode "metadata[scope]=${session_scope}")"
      sub_id="$(echo "$sub_json" | json_field 'd.get("id")')"
      sub_status="$(echo "$sub_json" | json_field 'd.get("status")')"
      sub_period_end="$(echo "$sub_json" | json_field 'd["items"]["data"][0].get("current_period_end") or d.get("current_period_end")')"
      if [[ "$sub_status" == "active" ]]; then
        pass "Stripe test mode made active subscription ${sub_id} for ${session_customer} on ${price_id}"
      else
        fail "Stripe test-mode subscription for ${session_customer}: status '${sub_status}': $(echo "$sub_json" | json_field 'd.get("error", {}).get("message")')"
      fi

      # A run that stopped before its cleanup leaves the role granted: say
      # so, since the grant check below cannot then tell this run's grant.
      if [[ -n "$session_account" ]] && account_holds_role "$session_account"; then
        log "tower's account ${session_account} holds ${UPGRADE_ROLE} before this run's webhook (an earlier run's grant was not revoked)"
      fi

      # checkout.session.completed, through portcullis's webhook route. The
      # event id is Stripe-shaped (evt_ and 24 characters), derived from the
      # session so a rerun is idempotent: keep keys events by id in a
      # character(42) column, which a real session id (66 characters) overflows.
      completed_payload="$(CS="$checkout_session" CUS="$session_customer" SUB="$sub_id" SCOPE="$session_scope" python3 -c '
import hashlib, json, os
print(json.dumps({"id": "evt_" + hashlib.sha256(("completed:" + os.environ["CS"]).encode()).hexdigest()[:24], "object": "event", "type": "checkout.session.completed",
  "data": {"object": {"id": os.environ["CS"], "object": "checkout.session", "mode": "subscription",
    "customer": os.environ["CUS"], "subscription": os.environ["SUB"], "metadata": {"scope": os.environ["SCOPE"]}}}}, separators=(",", ":")))')"
      # A 500 is redelivered, as Stripe does, with the same event, re-signed:
      # keep records an event only once its handler succeeds, so a redelivery
      # runs the handler again and completes a grant the failure cut off
      # (I-0069). Every 500 is logged as a NOTE, so the stall stays visible.
      # Any other answer, a 502 included, is not redelivered.
      completed_response="$(deliver_stripe_event "$completed_payload")"
      completed_status="$(echo "$completed_response" | tail -1)"
      completed_try=1
      redelivery_deadline=$((SECONDS + STRIPE_REDELIVERY_WINDOW_SECONDS))
      while [[ "$completed_status" == "500" ]] && ((completed_try <= STRIPE_REDELIVERY_TRIES)) && ((SECONDS < redelivery_deadline)); do
        log "NOTE: checkout.session.completed try ${completed_try} answered HTTP 500: $(echo "$completed_response" | head -1); redelivering in ${STRIPE_REDELIVERY_PAUSE_SECONDS}s, as Stripe does"
        sleep "$STRIPE_REDELIVERY_PAUSE_SECONDS"
        completed_try=$((completed_try + 1))
        completed_response="$(deliver_stripe_event "$completed_payload")"
        completed_status="$(echo "$completed_response" | tail -1)"
      done
      # The first try's duplicate means an earlier run handled this session's
      # event; a redelivery's means the handler the 500 abandoned finished and
      # recorded it, so tower's role check below decides.
      if [[ "$completed_status" == "200" ]] && { ((completed_try > 1)) || ! grep -q '"duplicate"' <<<"$completed_response"; }; then
        pass "checkout.session.completed for ${checkout_session} through portcullis's webhook route (signature verified, handled on try ${completed_try})"
      else
        fail "checkout.session.completed through portcullis (HTTP $completed_status on try ${completed_try}): $(echo "$completed_response" | head -1)"
      fi

      # Keep recorded this run's subscription for the account: the widget
      # route answers it as active, on the plan, ending when Stripe's does.
      expected_end="$(SEC="${sub_period_end:-0}" python3 -c 'import datetime,os; print(datetime.datetime.fromtimestamp(int(os.environ["SEC"]), datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S"))')"
      activated=""
      for _ in $(seq 1 10); do
        me_body="$(curl -s "${PORTCULLIS_URL}/_authstar/me/subscription" -H "Host: ${UPGRADE_HOST}" -H "Cookie: jwt=${session_jwt}")"
        if [[ "$(echo "$me_body" | json_field 'd.get("status")')" == "active" \
          && "$(echo "$me_body" | json_field 'd.get("planName")')" == "$UPGRADE_PLAN_NAME" \
          && "$(echo "$me_body" | json_field 'd.get("currentPeriodEnd")')" == "${expected_end}"* ]]; then
          activated=1
          break
        fi
        sleep 1
      done
      if [[ -n "$activated" ]]; then
        pass "keep activated the account's subscription from the webhook: $me_body"
      else
        fail "keep did not activate ${sub_id} for the account (me/subscription: ${me_body}, expected active '${UPGRADE_PLAN_NAME}' ending ${expected_end})"
      fi
      # Keep's role-granted event reaches tower over RabbitMQ.
      if [[ -n "$session_account" ]] && wait_for_role "$session_account" held; then
        pass "tower's account ${session_account} holds the plan's role ${UPGRADE_ROLE_APPLICATION}:${UPGRADE_ROLE} in grantedRoles"
      else
        fail "tower's account ${session_account:-(none)} does not hold ${UPGRADE_ROLE_APPLICATION}:${UPGRADE_ROLE} within ${UPGRADE_ROLE_WAIT_SECONDS}s of the webhook"
      fi

      # Leave the test-mode account as it was: cancel the subscription at
      # Stripe, then deliver the customer.subscription.deleted Stripe would
      # send, so keep degrades it and tower drops the role again.
      if [[ -n "$sub_id" ]]; then
        canceled_json="$(stripe_api DELETE "/subscriptions/${sub_id}")"
        cancel_status="$(echo "$canceled_json" | json_field 'd.get("status")')"
        log "cancelled test-mode subscription ${sub_id} at Stripe (status ${cancel_status:-unknown})"
        deleted_payload="$(echo "$canceled_json" | SUB="$sub_id" python3 -c '
import hashlib, json, os, sys
sub = json.load(sys.stdin)
print(json.dumps({"id": "evt_" + hashlib.sha256(("deleted:" + os.environ["SUB"]).encode()).hexdigest()[:24], "object": "event", "type": "customer.subscription.deleted",
  "data": {"object": sub}}, separators=(",", ":")))')"
        deleted_status="$(deliver_stripe_event "$deleted_payload" | tail -1)"
        if [[ "$deleted_status" == "200" && "$cancel_status" == "canceled" ]] \
          && [[ -n "$session_account" ]] && wait_for_role "$session_account" absent; then
          pass "customer.subscription.deleted for ${sub_id}: keep degraded it and tower's account no longer holds ${UPGRADE_ROLE}"
        else
          fail "cleanup of ${sub_id}: Stripe status '${cancel_status}', webhook HTTP ${deleted_status}, or tower's account still holds ${UPGRADE_ROLE} after ${UPGRADE_ROLE_WAIT_SECONDS}s"
        fi
      fi
    fi
    rm -f "$WORKDIR/stripe-curl.conf"
  fi
fi

##############################################################################
step "5/6: herald -- full send-and-verify (real rotation, real invite, real decrypt)"
##############################################################################
HERALD_OPERATOR_TOKEN="${HERALD_OPERATOR_TOKEN:-dev-placeholder-LKL0D3M7tKg2ZpRXgB3c29lviezj-cRFBUTSYEWJV7w}"
port_forward herald HERALD_LOCAL_PORT 8080

# The rotation pushes herald's new key generations to herald's own signet
# bundle and its payload public key to tower's
# (herald/src/routes/operator-rotate-keys.ts). Both then restart under
# signet's restart lock, so mark both before it (I-0035).
rotate_since="$(restart_since)"
herald_mark="$(restart_mark "$AUTHSTAR_NAMESPACE" herald)"
tower_mark="$(restart_mark "$AUTHSTAR_NAMESPACE" tower)"
rotate_response="$(curl -s -X POST "${HERALD_URL}/operator/rotate-keys" \
  -H "Authorization: Bearer ${HERALD_OPERATOR_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"keys":["payload-encryption","unsubscribe-signing"]}' \
  -w '\n%{http_code}')"
rotate_status="$(echo "$rotate_response" | tail -1)"
if [[ "$rotate_status" == "200" ]]; then
  pass "herald operator key-rotation API (real signet admin push)"
  # Wait for both restarts before the invite: tower then encrypts it with
  # the rotated key it reloads, not the one it booted with, and step 6's
  # report, which chronicle resolves at tower, starts once tower is back.
  # Every rotation makes new keys, so both bundles change and both restarts
  # are certain: require them. Going on when tower's restart had not begun
  # within the settle window let the invite be encrypted with tower's
  # boot-time key, which herald could not decrypt (I-0027).
  wait_for_signet_restart "$AUTHSTAR_NAMESPACE" herald "$herald_mark" "$rotate_since" required
  wait_for_signet_restart "$AUTHSTAR_NAMESPACE" tower "$tower_mark" "$rotate_since" required
  refresh_port_forward herald HERALD_LOCAL_PORT 8080
  refresh_port_forward tower TOWER_LOCAL_PORT 8080
else
  fail "herald key rotation (HTTP $rotate_status): $(echo "$rotate_response" | head -1)"
fi

# GET /tenants/:tenantSlug/contacts is gated on a portcullis-enriched JWT
# (request.authstar, populated by portcullis's own header injection --
# permissions.ts's own comment) -- calling tower directly with the operator
# bearer token (as every other step here does) can never populate that, so
# this route isn't reachable from this script. Step 1's tenant provisioning
# already created the bootstrap admin contact via contactStore.upsert(slug,
# adminEmail) (provisioning.ts) into tower's own `contacts` table -- query
# it directly instead, same technique step 5's own herald verification uses
# below.
contact_id="$(kube exec -n postgres statefulset/postgresql -- env PGPASSWORD=postgres psql -U postgres -d "${DB_PREFIX}tower" -tA -c \
  "select id from contacts where tenant = '${TENANT_SLUG}' and email = '${DEX_LOGIN}' limit 1;" 2>/dev/null || echo "")"

if [[ -z "$contact_id" ]]; then
  fail "herald send-and-verify -- could not resolve bootstrap contact in tower's own contacts table"
else
  before_ts="$(date -u +'%Y-%m-%dT%H:%M:%SZ')"
  invite_response="$(curl -sk -X POST "${TOWER_URL}/operator/tenants/${TENANT_SLUG}/invites" \
    -H "Authorization: Bearer ${TOWER_OPERATOR_TOKEN}" \
    -H "X-Operator-Actor: scenario-script" \
    -H "Content-Type: application/json" \
    -d "{\"contactId\":\"${contact_id}\"}" \
    -w '\n%{http_code}')"
  invite_status="$(echo "$invite_response" | tail -1)"

  if [[ "$invite_status" != "201" ]]; then
    fail "herald send-and-verify -- invite creation failed (HTTP $invite_status): $(echo "$invite_response" | head -1)"
  else
    # Query herald's own communication_event table directly rather than
    # trusting the invite's 201 alone -- that only proves tower accepted
    # and published the request, not that herald could decrypt/send it.
    # "no send adapter configured" is the one expected terminal failure in
    # this dev cluster (build-app.ts's deliberate no-op adapter); any other
    # communication.failed reason (a decrypt/key-generation error) means
    # the SOPS/keyring fix regressed.
    # Only this invite's outcome counts: step 1's domain makes tower issue the
    # first-admin invite before this step rotates herald's key, and herald's
    # retries of that one fail to decrypt after before_ts too (S-0017). A
    # communication's events share its id; its created event names the
    # idempotency key tower sent, invite:<token>:sent.
    step5_token="$(echo "$invite_response" | sed '$d' | python3 -c 'import json,sys; print(json.load(sys.stdin)["token"])' 2>/dev/null || echo "")"
    sql="select content->>'type', content->>'error' from communication_event where created_on > '${before_ts}' and content->>'type' in ('communication.sent','communication.failed') and system_id = (select system_id from communication_event where content->>'idempotencyKey' = 'invite:${step5_token}:sent' limit 1) order by created_on desc limit 1;"
    outcome_type=""
    outcome_error=""
    for _ in $(seq 1 10); do
      row="$(kube exec -n postgres statefulset/postgresql -- env PGPASSWORD=postgres psql -U postgres -d "${DB_PREFIX}herald" -tA -F'|' -c "$sql" 2>/dev/null || echo "")"
      if [[ -n "$row" ]]; then
        outcome_type="${row%%|*}"
        outcome_error="${row#*|}"
        break
      fi
      sleep 1
    done

    if [[ "$outcome_type" == "communication.sent" ]]; then
      pass "herald send-and-verify -- real invite decrypted and sent"
    elif [[ "$outcome_type" == "communication.failed" && "$outcome_error" == "no send adapter configured" ]]; then
      pass "herald send-and-verify -- real invite decrypted successfully (expected terminal failure: no send adapter configured in this dev cluster)"
    elif [[ -z "$outcome_type" ]]; then
      fail "herald send-and-verify -- no communication.sent/communication.failed event appeared within 10s"
    else
      fail "herald send-and-verify -- unexpected outcome ($outcome_type): $outcome_error"
    fi
  fi
fi

##############################################################################
step "6/6: chronicle analytics -- portcullis's own auth events -> lookout -> ClickHouse -> report"
##############################################################################
# Chronicle accepts only the ES256 internal JWT portcullis mints. Without
# one it must refuse the report: a 401 proves chronicle is up and enforces
# its verification rather than serving tenant data unauthenticated.
report_from="$(date -u -v-1d +%Y-%m-%d 2>/dev/null || date -u -d '1 day ago' +%Y-%m-%d)"
report_to="$(date -u -v+1d +%Y-%m-%d 2>/dev/null || date -u -d '1 day' +%Y-%m-%d)"
unauth_status="$(curl -s -o /dev/null -w '%{http_code}' \
  "${CHRONICLE_URL}/tenants/${TENANT_SLUG}/analytics/reports/auth-funnel?from=${report_from}&to=${report_to}")"
if [[ "$unauth_status" == "401" ]]; then
  pass "chronicle refuses the auth-funnel report without an internal JWT (401)"
else
  fail "chronicle auth-funnel report without an internal JWT answered $unauth_status, expected 401"
fi

# Chronicle fetches the tenant's JWKS from https://authstar.<domain>, which
# inside its pod is the TLS front (integration/values/kluster.yaml). Fetch it
# from chronicle's own container with NODE_TLS_REJECT_UNAUTHORIZED unset,
# so only the harness CA in NODE_EXTRA_CA_CERTS can make the cert trusted.
jwks_url="https://authstar.${TENANT_DOMAIN}/.well-known/jwks.json"
# shellcheck disable=SC2016 # JavaScript for node, not shell
trust_check='fetch(process.argv[1]).then(async (r) => {
  const body = await r.json().catch(() => ({}))
  if (r.ok && Array.isArray(body.keys) && body.keys.length > 0) {
    console.log(`HTTP ${r.status} with ${body.keys.length} key(s)`)
    process.exit(0)
  }
  console.log(`HTTP ${r.status}: ${JSON.stringify(body)}`)
  process.exit(1)
}, (err) => {
  console.log(String(err.cause ?? err))
  process.exit(1)
})'
if trust_output="$(kube exec -n "$AUTHSTAR_NAMESPACE" deploy/chronicle -c chronicle -- \
  env -u NODE_TLS_REJECT_UNAUTHORIZED node -e "$trust_check" "$jwks_url" 2>&1)"; then
  pass "chronicle trusts the TLS front's cert for ${jwks_url} through the harness CA alone (${trust_output})"
else
  fail "chronicle cannot fetch ${jwks_url} with the harness CA alone: ${trust_output}"
fi

# The report through portcullis's chronicle application with step 2's
# session cookie: the gate mints the ES256 internal JWT, chronicle verifies
# it against that JWKS, and the invite step 2 redeemed grants analytics:read.
# The counts must come from step 2's login alone: nothing in this script
# posts an event, so a login counted for dex is one portcullis emitted
# (S-0010). The events reach ClickHouse asynchronously through RabbitMQ, so
# the read is repeated for up to 30s before the counts are judged.
# shellcheck disable=SC2016 # Python for python3, not shell
funnel_check='import json, sys
d = json.load(sys.stdin)
shape = isinstance(d.get("byProvider"), list) and isinstance(d.get("failureReasons"), list) and isinstance(d.get("signupConversion"), dict) and isinstance(d.get("inviteRedemptions"), dict)
if not shape:
    sys.exit(2)
dex = sum(p.get("succeeded", 0) for p in d["byProvider"] if p.get("idp") == "dex")
logins = d["signupConversion"].get("logins", 0)
signups = d["signupConversion"].get("signups", 0)
print(f"logins={logins} dex_succeeded={dex} signups={signups}")
sys.exit(0 if logins > 0 and dex > 0 else 1)'
if [[ -z "${session_jwt:-}" ]]; then
  fail "chronicle report read through portcullis -- no session cookie from the login step to read it with"
else
  funnel_rc=2
  report_status=""
  report_body=""
  funnel_counts=""
  for _ in $(seq 1 15); do
    report_response="$(curl -s \
      "${PORTCULLIS_URL}/tenants/${TENANT_SLUG}/analytics/reports/auth-funnel?from=${report_from}&to=${report_to}" \
      -H "Host: chronicle.${TENANT_DOMAIN}" \
      -H "Cookie: jwt=${session_jwt}" \
      -w '\n%{http_code}')"
    report_status="$(echo "$report_response" | tail -1)"
    report_body="$(echo "$report_response" | sed '$d')"
    funnel_rc=2
    if [[ "$report_status" == "200" ]]; then
      # chronicle's AuthFunnelResult (chronicle/src/lib/types.ts).
      funnel_rc=0
      funnel_counts="$(echo "$report_body" | python3 -c "$funnel_check" 2>/dev/null)" || funnel_rc=$?
    fi
    [[ "$funnel_rc" -eq 1 ]] || break
    sleep 2
  done
  if [[ "$funnel_rc" -eq 2 ]]; then
    fail "chronicle auth-funnel report through portcullis (HTTP $report_status): $report_body"
  else
    pass "chronicle auth-funnel report read through portcullis with a portcullis-forwarded ES256 token"
    if [[ "$funnel_rc" -eq 0 ]]; then
      pass "chronicle's auth funnel counts step 2's dex login, emitted by portcullis (${funnel_counts})"
    else
      fail "chronicle's auth funnel counts no dex login after 30s (${funnel_counts}): is lookoutUpstream in portcullis's bundle, and does lookout accept its auth.* events?"
    fi
  fi
fi

##############################################################################
step "6b: tower rotates the tenant's identity-hash key and prunes with no config read (S-0029, I-0025)"
##############################################################################
# Tower's rotate-keys used to read portcullis's config with GetServiceConfig
# to decide what to prune. Signet refuses that RPC on the workload listener
# tower dials, so every prune failed and was logged and swallowed (I-0025).
# Tower now prunes from the record its tenant actor keeps (ADR 0116). The
# first rotation after provisioning prunes nothing, since generation 1 is
# inside its retention window, so the 200 alone proves little: tower's log
# since the call is the regression guard. Identity-hash only: it is the one
# generations array provisioning writes. The rotation pushes a new secret and
# generation to portcullis's bundle, so portcullis should restart under
# signet's restart lock; it is the last step, and it waits for that restart
# so a rerun starts on a settled portcullis. The wait is required: the
# rotation always changes portcullis's bundle. Before signet-client 0.7.2,
# portcullis never took the restart lock and began no restart (I-0061).
rotate_hash_since="$(restart_since)"
portcullis_mark="$(restart_mark "$AUTHSTAR_NAMESPACE" portcullis)"
refresh_port_forward tower TOWER_LOCAL_PORT 8080
rotate_hash_response="$(curl -sk -X POST "${TOWER_URL}/operator/tenants/${TENANT_SLUG}/rotate-keys" \
  -H "Authorization: Bearer ${TOWER_OPERATOR_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"keys":["identity-hash"]}' \
  -w '\n%{http_code}')" || true
rotate_hash_status="$(echo "$rotate_hash_response" | tail -1)"
rotate_hash_body="$(echo "$rotate_hash_response" | sed '$d')"
# tower's routes/rotate-keys.ts answers { rotated: [{ key, version,
# effectiveFrom }], failed: [{ key, error }] }.
rotated_keys="$(echo "$rotate_hash_body" \
  | python3 -c 'import json,sys; print(" ".join(r.get("key","") for r in json.load(sys.stdin).get("rotated",[])))' 2>/dev/null || true)"
if [[ "$rotate_hash_status" == "200" && " ${rotated_keys} " == *" identity-hash "* ]]; then
  pass "tower rotated ${TENANT_SLUG}'s identity-hash key (200, rotated: ${rotated_keys})"
  tower_rotate_log="$(kube logs -n "$AUTHSTAR_NAMESPACE" -l app=tower --all-containers=true --tail=-1 \
    --since-time="$rotate_hash_since" 2>/dev/null || true)"
  if echo "$tower_rotate_log" | grep -qF 'pruning past-retention key generations failed'; then
    fail "tower's log since the rotation holds 'pruning past-retention key generations failed' (I-0025): $(echo "$tower_rotate_log" | grep -F 'pruning past-retention' | head -1)"
  elif echo "$tower_rotate_log" | grep -qF 'GetServiceConfig'; then
    fail "tower's log since the rotation names GetServiceConfig (I-0025): $(echo "$tower_rotate_log" | grep -F 'GetServiceConfig' | head -1)"
  else
    pass "tower's log since the rotation holds no prune failure and no GetServiceConfig"
  fi
  wait_for_signet_restart "$AUTHSTAR_NAMESPACE" portcullis "$portcullis_mark" "$rotate_hash_since" required
else
  fail "tower identity-hash rotation (HTTP ${rotate_hash_status}, rotated: '${rotated_keys}'): $(echo "$rotate_hash_body" | head -c 300)"
fi

##############################################################################
step "6c: a config pushed with signet bundle push --config-path reaches the running portcullis (S-0118)"
##############################################################################
# A consumer such as BroadKeep registers its applications by pushing a
# portcullis.yaml into portcullis's bundle with the signet CLI while portcullis
# runs. Portcullis's bundle watch should see the change and restart in its
# container under signet's restart lock, so the new application's host is
# routed with no rollout. BroadKeep's host answered portcullis's unknown-host
# 404 until the deployment was restarted (S-0118). This step pushes as
# BroadKeep did: it reads the config portcullis's bundle holds now, with what
# tower wrote in it, adds one application on PUSHED_HOST, and pushes the whole
# document with `signet bundle push --config-path`. It is the last step, after
# 6b, so the restart it waits for disturbs no earlier step.
#
# Signet merges a pushed config three ways against the last push's content
# (signet#45). On a namespace that was pushed to before, tower's step 6b patch
# to portcullis's key generations since that push touches a path the pushed
# document also changes, so signet reports a conflict and applies nothing. The
# step therefore runs on the first checks run after a fresh deploy, and skips,
# saying why, when PUSHED_HOST is routed already or signet reports the conflict.
PUSHED_APP="${PUSHED_APP:-pushed}"
PUSHED_HOST="${PUSHED_HOST:-pushed.${TENANT_DOMAIN}}"

# pushed_host_answer prints portcullis's answer to GET / on PUSHED_HOST: the
# HTTP status, a space, and the body's first 200 bytes on one line.
pushed_host_answer() {
  local out
  out="$(curl -s -m 10 "${PORTCULLIS_URL}/" -H "Host: ${PUSHED_HOST}" -w '\n%{http_code}' 2>/dev/null)" || true
  printf '%s %s' "$(tail -1 <<<"$out")" "$(sed '$d' <<<"$out" | tr -d '\n' | head -c 200)"
}

# unknown_host_answer <answer> succeeds when the answer is portcullis's
# unknown-host 404, {"error":"not found"}.
unknown_host_answer() {
  case "$1" in
    '404 '*'"error":"not found"'*) return 0 ;;
    *) return 1 ;;
  esac
}

# pushed_config_step runs step 6c; it returns at the first pass, fail, or skip
# that ends it.
pushed_config_step() {
  local before answer signet_ns signet_svc push_out push_status=0 configs push_since mark
  if ! command -v signet >/dev/null 2>&1 || ! command -v git >/dev/null 2>&1; then
    fail "step 6c needs the signet CLI (v0.12.0 or later) and git on PATH, to push portcullis's config as a consumer does"
    return 0
  fi
  log "signet CLI: $(signet --version 2>&1 | head -1)"

  refresh_port_forward portcullis PORTCULLIS_LOCAL_PORT 3710
  before="$(pushed_host_answer)"
  if [[ "$before" == "000 "* || "$before" == " "* ]]; then
    fail "portcullis did not answer GET / on ${PUSHED_HOST} before the push (${before})"
    return 0
  fi
  if ! unknown_host_answer "$before"; then
    skip "${PUSHED_HOST} is routed before the push (${before%% *}), as after an earlier run's push on this namespace; deploy fresh to run step 6c again"
    return 0
  fi

  # What the chart gave portcullis's container, so the push names the bundle
  # portcullis watches.
  signet_ns="$(kube get deploy portcullis -n "$AUTHSTAR_NAMESPACE" \
    -o jsonpath='{.spec.template.spec.containers[*].env[?(@.name=="SIGNET_NAMESPACE")].value}' 2>/dev/null \
    | awk '{print $1}')" || signet_ns=""
  signet_svc="$(kube get deploy portcullis -n "$AUTHSTAR_NAMESPACE" \
    -o jsonpath='{.spec.template.spec.containers[*].env[?(@.name=="SIGNET_SERVICE")].value}' 2>/dev/null \
    | awk '{print $1}')" || signet_svc=""
  if [[ -z "$signet_ns" || -z "$signet_svc" ]]; then
    fail "portcullis's deployment names no SIGNET_NAMESPACE or SIGNET_SERVICE (namespace '${signet_ns}', service '${signet_svc}')"
    return 0
  fi
  log "portcullis watches signet bundle ${signet_ns}/${signet_svc}"

  if ! signet_admin_connect; then
    fail "could not make a signet-admin token in namespace ${SIGNET_SYSTEM_NAMESPACE}"
    return 0
  fi
  if ! signet_service_config "$signet_ns" "$signet_svc" >"$WORKDIR/portcullis-config.json"; then
    fail "could not read portcullis's config ${signet_ns}/${signet_svc} from signet's admin API"
    return 0
  fi
  # The new application copies web's, on PUSHED_HOST alone, so it passes
  # portcullis's bundle validation as web does.
  if ! python3 -I -c '
import json, sys
src, dst, tenant, app, host = sys.argv[1:]
doc = json.load(open(src))
apps = doc["tenants"][tenant]["applications"]
new = json.loads(json.dumps(apps["web"]))
new["hosts"] = [host]
new.setdefault("server", {})["publicUrl"] = "https://" + host
if isinstance(new.get("cors"), dict):
    new["cors"]["origin"] = "https://" + host
apps[app] = new
json.dump(doc, open(dst, "w"), indent=2)
' "$WORKDIR/portcullis-config.json" "$WORKDIR/portcullis-pushed.json" "$TENANT_SLUG" "$PUSHED_APP" "$PUSHED_HOST"; then
    fail "could not add application ${PUSHED_APP} to portcullis's config (does it hold tenants.${TENANT_SLUG}.applications.web?)"
    return 0
  fi

  push_since="$(restart_since)"
  mark="$(restart_mark "$AUTHSTAR_NAMESPACE" portcullis)"
  push_out="$(signet_push_config "$signet_ns" "$signet_svc" "$WORKDIR/portcullis-pushed.json")" || push_status=$?
  log "signet bundle push --config-path config/ (exit ${push_status}): $(tr '\n' ' ' <<<"$push_out")"
  configs="$(sed -n 's/^ *configs: *\([0-9][0-9]*\).*/\1/p' <<<"$push_out" | head -1)"
  if (( push_status != 0 )); then
    fail "signet bundle push --config-path failed (exit ${push_status})"
    return 0
  fi
  if grep -q 'conflicted' <<<"$push_out"; then
    skip "signet applied no config: its three-way merge found a conflict with a change since this namespace's last push; deploy fresh to run step 6c again"
    return 0
  fi
  if [[ "$configs" != "1" ]] || grep -q '^Errors:' <<<"$push_out"; then
    fail "signet bundle push applied ${configs:-no} config(s), not 1, for ${signet_ns}/${signet_svc}"
    return 0
  fi
  pass "signet bundle push --config-path applied portcullis's config with application ${PUSHED_APP} on ${PUSHED_HOST}"

  wait_for_signet_restart "$AUTHSTAR_NAMESPACE" portcullis "$mark" "$push_since" required
  refresh_port_forward portcullis PORTCULLIS_LOCAL_PORT 3710
  answer="$(pushed_host_answer)"
  if unknown_host_answer "$answer"; then
    fail "portcullis answers ${PUSHED_HOST} with its unknown-host 404 after the push (${answer})"
    log "portcullis's log since the push:"
    kube logs -n "$AUTHSTAR_NAMESPACE" -l app=portcullis --all-containers=true --tail=-1 --since-time="$push_since" 2>&1 \
      | tail -n "${DIAG_LOG_LINES:-60}" >&2 || true
    return 0
  fi
  pass "the running portcullis routes ${PUSHED_HOST} after the push (${answer%% *}), with no rollout"
}
pushed_config_step

##############################################################################
log "golden path complete: ${PASS} passed, ${FAIL} failed, ${SKIP} skipped"
##############################################################################
[[ "$FAIL" -eq 0 ]] || exit 1
