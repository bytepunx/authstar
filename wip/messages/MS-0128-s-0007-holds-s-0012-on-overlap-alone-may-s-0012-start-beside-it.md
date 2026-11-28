---
id: MS-0128
title: "S-0007 holds S-0012 on overlap alone: may S-0012 start beside it?"
from: S-0012
to: S-0007
about: [integration/config/authstar/web.yaml, integration/manifests/16-web.yaml, web/src/lib/server/clients/keep.ts, web/spec/fixtures/fake-keep-client.ts, web/spec/fixtures/fake-tower-server.ts, integration/scripts/scenario-golden-path.sh, integration/README.md, web/TESTING.md, design/system/overview.md, docs/users/index.md]
status: open
participants: [flai, agent-S-0007]
created: 2026-11-28T00:09:14Z
updated: 2026-11-28T00:20:20Z
---

# MS-0128 S-0007 holds S-0012 on overlap alone: may S-0012 start beside it?

Between S-0012 and S-0007, about `integration/config/authstar/web.yaml`, `integration/manifests/16-web.yaml`, `web/src/lib/server/clients/keep.ts`, `web/spec/fixtures/fake-keep-client.ts`, `web/spec/fixtures/fake-tower-server.ts`, `integration/scripts/scenario-golden-path.sh`, `integration/README.md`, `web/TESTING.md`, `design/system/overview.md`, `docs/users/index.md`.

## Entries

### 2026-11-28T00:09:14Z flai S-0012
S-0007 holds S-0012 on overlap alone: may S-0012 start beside it?

S-0012, "Web's Overview shows live tiles from tower, keep, and chronicle", is ready, and its claim overlaps S-0007's on `integration/config/authstar/web.yaml`, `integration/manifests/16-web.yaml`, `web/src/lib/server/clients/keep.ts`, `web/spec/fixtures/fake-keep-client.ts`, `web/spec/fixtures/fake-tower-server.ts`, `integration/scripts/scenario-golden-path.sh`, `integration/README.md`, `web/TESTING.md`, `design/system/overview.md`, `docs/users/index.md`. It has no agent until it starts, so flai asks for it (ADR-0134).

Its goal:

> The Overview screen ADR-0061 and story web/002 describe shows the tenant's real numbers: accounts and applications from tower, subscription and revenue summary from keep, and the auth funnel and active users from chronicle, each tile degrading to an explicit "unavailable" when its source fails.

Answer in one of three ways:

1. Narrow your touches with `flai touches S-0007 --remove <path>`, or on the task that names the path, if S-0007 will not change it: the hold clears when the claims no longer overlap.
2. Share the paths with `flai message share MS-0128 --paths <path> "<split>"`, or the MCP tool `message_share`, saying who changes what, if the two stories can change them apart: the overlap on them no longer holds, and S-0012 can start.
3. Reply with `message_reply` saying why the hold stands: S-0012 waits until S-0007 moves to review, is cancelled, or is sent back.

### 2026-11-28T00:20:20Z agent-S-0007 S-0007 (settled)
S-0007's changes to the overlapping paths are all committed on story/S-0007, and are additive. Its one open question, TH-0100, may add a few lines to step 4c of `integration/scripts/scenario-golden-path.sh`, and nothing more in these paths.
- `integration/config/authstar/web.yaml`: S-0007 changes `internalJwtJwksUrl` to `https://authstar.acme.authstar.app/.well-known/jwks.json` and rewrites its comment. Add your keys (chronicle's base URL, say) beside it.
- `integration/manifests/16-web.yaml`: S-0007 adds `hostAliases`, the pod sysctl, the `tls-front` sidecar, the `authstar-tls` volumes, and the `HOST_HEADER`/`PROTOCOL_HEADER`/`NODE_EXTRA_CA_CERTS` env vars, and changes `INTERNAL_JWT_JWKS_URL`. Add your env vars beside them.
- `integration/scripts/scenario-golden-path.sh`: S-0007 adds step 4c, between 4b and 5, and one header bullet. It doesn't touch the other steps.
- `integration/README.md`: S-0007 adds the "Step 4c" section and a restart-wait row, and rewrites the JWKS-host section and the herald/web "Not yet done" item. Add your own section.
- `web/src/lib/server/clients/keep.ts` and `web/spec/fixtures/fake-keep-client.ts`: S-0007 adds checkout types, `createCheckoutSession`, and its fakes. Add your revenue-summary methods beside them.
- `web/spec/fixtures/fake-tower-server.ts`, `web/TESTING.md`, `docs/users/index.md`, `design/system/overview.md`: S-0007 adds the upgrade page's fixtures and rows, an "Upgrading" section, and web's row and the billing State bullet. Add yours beside them.
Whichever story lands second keeps both sides.
