#!/usr/bin/env bash
# Local-build variant of deploy.sh, for developers without DOCKERHUB_USERNAME/
# DOCKERHUB_TOKEN (or who just want a fully offline loop): builds all 8
# service images from their own repos' Dockerfiles, imports them directly
# into the k3d server node's containerd (bypassing DockerHub entirely, same
# `ctr -n k8s.io images import` mechanism kluster's own rabbitmq-kickr addon
# already documents for exactly this class of problem — see kluster-lib/
# addon/rabbitmq.go's header comment), then applies the same manifests
# deploy.sh does with every `imagePullPolicy: Always` rewritten to
# `IfNotPresent` on the fly (sed, into a scratch copy — the committed
# manifests themselves stay `Always`, correct for the real DockerHub-backed
# CI/prod path). No imagePullSecret is created: with the image already
# present and IfNotPresent set, the kubelet never attempts a pull, so the
# manifests' own `imagePullSecrets: [{name: dockerhub-pull}]` reference is
# simply never resolved -- harmless to leave unsatisfied.
#
# Expects each service repo to be a sibling of this one's own parent
# directory (~/git/authstar/<service>), matching every other authstar repo's
# actual on-disk layout -- not configurable, since this script is dev-loop
# tooling, not something CI ever runs (CI uses deploy.sh against real
# published images).
#
# Idempotent — safe to re-run (kubectl apply throughout; a re-run after
# rebuilding an image needs `kubectl rollout restart` since the tag never
# changes, same ":latest is mutable" caveat as deploy.sh's own images).
source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

require_cmd kubectl
require_cmd docker

SERVICE_REPOS_ROOT="$(cd "$REPO_ROOT/.." && pwd)"
K3D_SERVER_CONTAINER="k3d-${CLUSTER_NAME}-server-0"

docker ps --format '{{.Names}}' | grep -qx "$K3D_SERVER_CONTAINER" \
  || die "k3d server container '$K3D_SERVER_CONTAINER' not running -- run scripts/up.sh first"

log "building all 8 service images from $SERVICE_REPOS_ROOT/<service>"
for svc in "${SERVICES[@]}"; do
  log "  building bytepunx/authstar-$svc:latest"
  # Literal tag, no shell-variable-immediately-before-colon interpolation --
  # this environment has a real, reproducible shell hook bug that silently
  # corrupts a "$var:text" argument (drops ":<first-char>"), confirmed
  # against `docker build -t "bytepunx/authstar-$svc:latest"` producing
  # "bytepunx/authstar-${svc}atest:latest" instead. Building into a fixed
  # local var first and using it as a single opaque token sidesteps it.
  image="bytepunx/authstar-${svc}"
  tag="latest"
  ref="${image}:${tag}"
  (cd "$SERVICE_REPOS_ROOT/$svc" && docker build -t "$ref" .) \
    || die "docker build failed for $svc"
done

log "importing all 8 images into $K3D_SERVER_CONTAINER's containerd (k8s.io namespace)"
for svc in "${SERVICES[@]}"; do
  ref="bytepunx/authstar-${svc}:latest"
  docker save "$ref" | docker exec -i "$K3D_SERVER_CONTAINER" ctr -n k8s.io images import - \
    || die "image import failed for $svc"
done

log "applying namespace + service accounts"
kubectl apply -f "$REPO_ROOT/manifests/00-namespace.yaml"

log "running db-init Job (per-service Postgres databases + chronicle's ClickHouse database)"
kubectl apply -f "$REPO_ROOT/manifests/01-db-init-job.yaml"
kubectl wait --for=condition=complete job/authstar-db-init -n "$AUTHSTAR_NAMESPACE" --timeout=120s

# The WebSocket echo upstream (manifests/18-ws-echo.yaml) runs this script from
# ConfigMap ws-echo, on the chronicle image built above, so the script file is
# its one source.
require_cmd openssl
ws_echo_script="$REPO_ROOT/scripts/ws-echo-upstream.mjs"
log "applying ws-echo ConfigMap from scripts/ws-echo-upstream.mjs"
kubectl create configmap ws-echo -n "$AUTHSTAR_NAMESPACE" \
  --from-file=ws-echo-upstream.mjs="$ws_echo_script" \
  --dry-run=client -o yaml | kubectl apply -f -

log "applying the 8 service Deployments/Services + CronJobs and ws-echo's (imagePullPolicy: Always -> IfNotPresent)"
TMPDIR="$(mktemp -d)"
trap 'rm -rf "$TMPDIR"' EXIT
for f in "$REPO_ROOT"/manifests/1[0-8]-*.yaml; do
  out="$TMPDIR/$(basename "$f")"
  sed 's/imagePullPolicy: Always/imagePullPolicy: IfNotPresent/' "$f" > "$out"
  kubectl apply -f "$out"
done
# A pod reads its ConfigMap only when it starts: the script's hash on the pod
# template rolls ws-echo out again when the script changes.
ws_echo_sha="$(openssl dgst -sha256 < "$ws_echo_script" | sed 's/^.* //')"
kubectl patch deployment ws-echo -n "$AUTHSTAR_NAMESPACE" --type merge \
  -p "{\"spec\":{\"template\":{\"metadata\":{\"annotations\":{\"authstar.dev/ws-echo-script-sha256\":\"$ws_echo_sha\"}}}}}"

log "waiting for rollouts"
# ws-echo is not in SERVICES: it has no image or signet bundle of its own.
for svc in "${SERVICES[@]}" ws-echo; do
  kubectl rollout status deployment/"$svc" -n "$AUTHSTAR_NAMESPACE" --timeout=180s
done

log "all 8 services and ws-echo built, imported, and deployed (locally-built images, no DockerHub needed)."
