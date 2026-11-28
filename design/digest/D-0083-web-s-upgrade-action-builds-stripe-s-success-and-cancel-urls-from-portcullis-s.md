---
id: D-0083
title: Web's upgrade action builds Stripe's success and cancel URLs from portcullis's X-Forwarded-Host and X-Forwarded-Proto, and allows its 303 only to Stripe's checkout.stripe.com origin
kind: decision
sources: [S-0007, T-0061]
topics: [web, sveltekit, billing, portcullis]
paths: [web/src/routes/(hosted)/_authstar/upgrade/+page.server.ts, integration/manifests/16-web.yaml, design/adrs/0065-portal-upgrade-flow.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0083 Web's upgrade action builds Stripe's success and cancel URLs from portcullis's X-Forwarded-Host and X-Forwarded-Proto, and allows its 303 only to Stripe's checkout.stripe.com origin

The hosted upgrade page's choose-plan action in `web/src/routes/(hosted)/_authstar/upgrade/+page.server.ts` takes the origin of the `success_url` and `cancel_url` it gives keep's checkout session from `X-Forwarded-Host` and `X-Forwarded-Proto`. It falls back to the request's own origin when they are absent. The header is safe to trust because portcullis overwrites any `X-Forwarded-Host` the client sent. The action allows its 303 only to `https://checkout.stripe.com`.

S-0007's narrative records under Decisions, for T-0061: "the return origin is `X-Forwarded-Host` (portcullis overwrites any value the client sent) with `X-Forwarded-Proto`, falling back to the request's origin. The 303 is allowed only to `https://checkout.stripe.com`. No `customerEmail` is sent, because the session's email is the provider's `sub`."

ADR-0065 says Stripe returns to `/_authstar/upgrade/success` or `/_authstar/upgrade/cancelled` on the same host, and web redirects straight to Stripe's Checkout. It does not say where web learns the tenant's host, since web sits behind portcullis on its own upstream address. In the harness, `integration/manifests/16-web.yaml` sets `HOST_HEADER` and `PROTOCOL_HEADER` so adapter-node takes web's own origin from the same two headers.

Source: S-0007 (`wip/archive/agents/S-0007.md` § Decisions), T-0061.
