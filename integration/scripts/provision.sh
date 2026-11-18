#!/usr/bin/env bash
# Provisions signet itself for authstar's integration harness: admin RBAC,
# four ADR 0103 cross-service policy grants, and the eight services' bundles,
# pushed from this checkout through signet's SyncBundle (push_bundles in
# lib.sh, with scripts/kluster-signet-push.mjs, as a story namespace's deploy
# does). No git repository is registered with signet: each config comes from
# config/authstar/<service>.yaml and each secret from lib-secrets.sh as the
# checkout holds them, so a branch's change reaches the cluster on the next
# run (I-0014). Idempotent — safe to re-run against an already-provisioned
# cluster. Adapted from signet-smoke-test/scripts/provision.sh's pattern,
# generalized from one toy "echo" service to 8 real authstar services.
#
# Unlike signet-smoke-test, this script does not create a policy for a
# shared *secret* (smoke-test needs one for smoke-shared/common, a genuinely
# cross-namespace secret read by every language's echo workload). Authstar's
# services each read only their own namespace/service bundle (single shared
# "authstar" namespace, one scope per service, per ADR 0014) — signet's
# convention-first automatic-access rule already covers that with no policy
# needed, same reasoning signet-smoke-test's own README documents for its
# per-language scopes. What DOES need policies here: ADR 0103's cross-
# service *writes* — herald pushing its payload public key into tower's,
# keep's, and portcullis's bundles, and tower authoring portcullis's bundle
# on its behalf (ADR 0011). Those four grants are provisioned below, once
# signet's own convention-first rule (which only covers a caller's own
# namespace/service) plainly does not apply.
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

require_cmd kubectl
require_cmd signet
require_cmd node

cd "$REPO_ROOT" || die "cannot cd to $REPO_ROOT"

log "applying admin RBAC fix"
kubectl apply -f manifests/admin-rbac.yaml

log "starting admin port-forward"
# The Service intentionally does not expose 8444 (admin is loopback-only by
# design — see deploy/helm/signet/templates/service.yaml's own comment).
# Forward to the Deployment directly instead, which reaches the container
# port regardless of what the Service exposes.
kubectl port-forward -n "$SIGNET_NAMESPACE" deploy/signet 8444:8444 >/tmp/authstar-integration-portforward.log 2>&1 &
PF_PID=$!
trap 'kill "$PF_PID" 2>/dev/null || true' EXIT
for _ in $(seq 1 20); do
  nc -z localhost 8444 2>/dev/null && break
  sleep 0.5
done

signet config set server localhost:8444
TOKEN="$(admin_token)"

log "signet status"
signet status --token "$TOKEN"

log "provisioning ADR 0103 cross-service policy grants (herald, tower)"
# Per ADR 0103 (design/adrs/0103-spiffe-scoped-signet-writes-retire-
# admin-tokens.md) and herald/008, tower/017: herald and tower now write
# into another service's bundle using their own SPIFFE workload identity
# instead of a signetAdminToken admin bearer token, which needs a one-time
# CreatePolicy grant per cross-service write (signet's convention-first
# auto-access only covers a caller's own namespace/service). keep needs none
# — it only ever writes its own bundle (keep/009).
#
# 'signet policy create' has no server-side dedup (plain SQL INSERT, see
# signet/internal/store/policies.go's PutPolicy — no ON CONFLICT), so unlike
# the bundle push below this is NOT naturally idempotent: re-running it
# unconditionally would pile up duplicate policy rows on every provision.sh
# rerun. Match this script's own idempotent style anyway by checking
# 'signet policy list' first and skipping any (spiffe_id, pattern) pair
# that's already there.
POLICY_GRANTS=(
  "spiffe://${TRUST_DOMAIN}/ns/${AUTHSTAR_NAMESPACE}/sa/herald tower"
  "spiffe://${TRUST_DOMAIN}/ns/${AUTHSTAR_NAMESPACE}/sa/herald keep"
  "spiffe://${TRUST_DOMAIN}/ns/${AUTHSTAR_NAMESPACE}/sa/herald portcullis"
  "spiffe://${TRUST_DOMAIN}/ns/${AUTHSTAR_NAMESPACE}/sa/tower portcullis"
)
for grant in "${POLICY_GRANTS[@]}"; do
  spiffe_id="${grant% *}"
  target_service="${grant#* }"
  pattern="${AUTHSTAR_NAMESPACE}/${target_service}/*"
  if signet policy list --token "$TOKEN" \
    | awk -v id="$spiffe_id" -v pat="$pattern" '$2==id && $4==pat {found=1} END{exit !found}'; then
    log "policy grant already exists: $spiffe_id -> put on $pattern"
    continue
  fi
  log "creating policy grant: $spiffe_id -> put on $pattern"
  signet policy create \
    --spiffe-id "$spiffe_id" \
    --namespace "$AUTHSTAR_NAMESPACE" \
    --service "$target_service" \
    --permission put \
    --token "$TOKEN"
done

log "pushing the ${#SERVICES[@]} services' bundles from this checkout"
# The push takes signet's SOPS public key, rotating to make the first one
# when there is none, and encrypts each secret to it before it leaves the
# process; nothing is written to the checkout. SyncBundle adds or updates and
# never deletes, so a secret a service wrote at runtime, such as herald's
# payloadKeyGenerations, stays as it is.
TOKEN_FILE="$(mktemp)"
trap 'kill "$PF_PID" 2>/dev/null || true; rm -f "$TOKEN_FILE"' EXIT
printf '%s\n' "$TOKEN" > "$TOKEN_FILE"
push_bundles localhost:8444 "$TOKEN_FILE"

log "provisioning complete."
log "verify: the push above printed, per bundle, the secrets signet added or updated and"
log "the configs it synced. There is no 'signet secret get'-equivalent CLI command (by"
log "design — signetd never hands decrypted secret content to anything but an"
log "authenticated workload over mTLS); the strongest further check is deploying a real"
log "workload and reading its fetched bundle, which is scripts/deploy.sh's job."
log "when finished, run scripts/down.sh — do not leave the cluster running"
