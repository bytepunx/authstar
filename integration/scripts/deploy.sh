#!/usr/bin/env bash
# Deploys all 8 authstar services, and the ws-echo WebSocket upstream the
# golden path opens a WebSocket to, into the "authstar" namespace. Run after
# scripts/provision.sh (services fetch their config/secrets from signet at
# startup — deploying before provisioning just means every pod crashloops on
# a bundle fetch failure until it's run).
#
# Requires DOCKERHUB_USERNAME / DOCKERHUB_TOKEN in the environment (a token
# with at least pull access to the private bytepunx/authstar-* repos) — used
# to create the imagePullSecret every Deployment references. Never committed
# to this repo as a manifest: a docker-registry Secret embeds the raw
# credential in its data, so it's created here from env vars instead, same
# reasoning as CI's own DOCKERHUB_USERNAME/DOCKERHUB_TOKEN secrets.
#
# Idempotent — safe to re-run (kubectl apply throughout; the imagePullSecret
# is deleted and recreated rather than patched, since `kubectl create secret`
# has no built-in upsert).
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

require_cmd kubectl

: "${DOCKERHUB_USERNAME:?set DOCKERHUB_USERNAME to a DockerHub account with pull access to bytepunx/authstar-*}"
: "${DOCKERHUB_TOKEN:?set DOCKERHUB_TOKEN to that accounts access token}"

log "applying namespace + service accounts"
kubectl apply -f "$REPO_ROOT/manifests/00-namespace.yaml"

log "creating dockerhub-pull imagePullSecret"
kubectl delete secret dockerhub-pull -n "$AUTHSTAR_NAMESPACE" --ignore-not-found
kubectl create secret docker-registry dockerhub-pull \
  -n "$AUTHSTAR_NAMESPACE" \
  --docker-server=https://index.docker.io/v1/ \
  --docker-username="$DOCKERHUB_USERNAME" \
  --docker-password="$DOCKERHUB_TOKEN"

log "running db-init Job (per-service Postgres databases + chronicle's ClickHouse database)"
kubectl apply -f "$REPO_ROOT/manifests/01-db-init-job.yaml"
kubectl wait --for=condition=complete job/authstar-db-init -n "$AUTHSTAR_NAMESPACE" --timeout=120s

# The in-pod TLS front (manifests/14-chronicle.yaml) serves the tenant's JWKS
# host, https://authstar.acme.authstar.app, with this Secret's cert, and
# chronicle trusts its CA. An existing Secret is kept, so a re-run changes
# nothing; delete it and restart chronicle to make a new CA. The keys live
# only in a temporary directory and the Secret, never in this repository.
if kubectl get secret authstar-tls -n "$AUTHSTAR_NAMESPACE" >/dev/null 2>&1; then
  log "authstar-tls Secret exists; kept"
else
  require_cmd openssl
  log "creating authstar-tls Secret (harness CA + cert for authstar.acme.authstar.app)"
  tls_dir="$(mktemp -d)"
  trap 'rm -rf "$tls_dir"' EXIT
  "$REPO_ROOT/scripts/harness-tls.sh" "$tls_dir"
  kubectl create secret generic authstar-tls \
    -n "$AUTHSTAR_NAMESPACE" \
    --from-file=ca.crt="$tls_dir/ca.crt" \
    --from-file=tls.crt="$tls_dir/tls.crt" \
    --from-file=tls.key="$tls_dir/tls.key"
  rm -rf "$tls_dir"
  trap - EXIT
fi

# The WebSocket echo upstream (manifests/18-ws-echo.yaml) runs this script from
# ConfigMap ws-echo, so the script file is its one source.
require_cmd openssl
ws_echo_script="$REPO_ROOT/scripts/ws-echo-upstream.mjs"
log "applying ws-echo ConfigMap from scripts/ws-echo-upstream.mjs"
kubectl create configmap ws-echo -n "$AUTHSTAR_NAMESPACE" \
  --from-file=ws-echo-upstream.mjs="$ws_echo_script" \
  --dry-run=client -o yaml | kubectl apply -f -

log "applying the 8 service Deployments + Services and ws-echo's"
for f in "$REPO_ROOT"/manifests/1[0-8]-*.yaml; do
  kubectl apply -f "$f"
done
# A pod reads its ConfigMap only when it starts: the script's hash on the pod
# template rolls ws-echo out again when the script changes.
ws_echo_sha="$(openssl dgst -sha256 < "$ws_echo_script" | sed 's/^.* //')"
kubectl patch deployment ws-echo -n "$AUTHSTAR_NAMESPACE" --type merge \
  -p "{\"spec\":{\"template\":{\"metadata\":{\"annotations\":{\"authstar.dev/ws-echo-script-sha256\":\"$ws_echo_sha\"}}}}}"

log "waiting for rollouts"
# ws-echo is not in SERVICES: it has no image or signet bundle of its own.
for svc in "${SERVICES[@]}" ws-echo; do
  kubectl rollout status deployment/"$svc" -n "$AUTHSTAR_NAMESPACE" --timeout=120s
done

log "all 8 services and ws-echo deployed and ready."
