---
id: D-0100
title: "A harness test upstream such as ws-echo is one script file under integration/scripts, which the deploys turn into a ConfigMap and run on chronicle's image; it reads the tenant's JWKS over plain HTTP from portcullis's Service with a tenant Host"
kind: decision
sources: [S-0058, T-0245, T-0246]
topics: [integration, kluster, portcullis, websocket, shell, testing]
paths: [integration/scripts/ws-echo-upstream.mjs, integration/manifests/18-ws-echo.yaml, integration/scripts/deploy.sh, integration/scripts/deploy-local.sh, scripts/kluster-deploy.sh, scripts/harness-config.test.mjs]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0100 A harness test upstream such as ws-echo is one script file under integration/scripts, which the deploys turn into a ConfigMap and run on chronicle's image; it reads the tenant's JWKS over plain HTTP from portcullis's Service with a tenant Host

S-0058 (accepted 2026-11-28) added `ws-echo`, an echo upstream the golden path opens a WebSocket to through portcullis. Its narrative records how it is packaged, so a later harness upstream can follow the same pattern.

- One source file. "The ws-echo script lives in one file, integration/scripts/ws-echo-upstream.mjs, and the deploys make ConfigMap ws-echo from it, rather than embedding it in the manifest as chronicle-tls-front does: the harness tier tests the file, and an embedded copy would be a second source." `integration/manifests/18-ws-echo.yaml` only mounts the ConfigMap.
- No new image. "ws-echo runs on the chronicle image, as the tls-front sidecars do (D-0019: no new image), rather than a stock node:22 pull."
- No TLS front. "ws-echo fetches the JWKS over plain HTTP from portcullis's Service with Host authstar.acme.authstar.app, not through a TLS front: portcullis serves the tenant's JWKS on any host of its active applications (endpoints/jwks.rs), so the pod needs no hostAliases, sidecar, or harness CA." Its `JWKS_URL` defaults to `http://portcullis:3710/.well-known/jwks.json` and `JWKS_HOST` to that host. This works only for a script that sets its own JWKS URL and Host: keep, chronicle, and web verify through `@bytepunx/authstar-fastify`, whose `https://` scheme is fixed, so they still need the sidecar D-0019 describes.
- Its unit tests go in `scripts/harness-config.test.mjs`, the one file the `harness` tier runs (D-0067).

Two faults met on the way bear on the next such script. It must answer a client's end of stream with its own (`socket.on('end', () => socket.end())`), or a client that ends without a close frame leaves the socket half open. Its main-module check must compare real paths, since a ConfigMap mount is a symlink (D-0101).

Source: S-0058 (`wip/archive/agents/S-0058.md` § Decisions), T-0245, T-0246.
