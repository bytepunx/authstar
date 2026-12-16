---
id: S-0138
type: story
nature: remediation
title: "@bytepunx/authstar-core's jwksKeyProvider accepts an http:// JWKS URL, which the client contract's HTTPS-only rule forbids"
status: backlog
owner: bytepunx
created: 2026-12-16T08:40:59Z
updated: 2026-12-16T08:44:24Z
transitions: []
tags: [clients, typescript]
topics: [jwt, security, release]
touches: [clients/typescript/core/src/key-providers.ts, clients/typescript/core/src/key-providers.test.ts, clients/README.md, design/issues/I-0110-bytepunx-authstar-core-s-jwkskeyprovider-accepts-an-http-jwks-url-which-the.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
cost_of_delay:
  inputs:
    time_lost_per_cycle: 5m
    by: flai
    at: 2026-12-16T08:40:59Z
  value: 12.5
  by: planner-S-0138
  at: 2026-12-16T08:43:52Z
forecast:
  duration: 35m
  delivery: 2026-12-17T01:48:00Z
  basis: "Its own forecast of 35m; 24th in the pull order with an in-progress limit of 2, behind S-0109, S-0111, S-0112, S-0118, S-0119, S-0121, S-0122, S-0124, S-0125, S-0130, S-0131, S-0132, S-0110, S-0114, S-0120, S-0123, S-0126, S-0128, S-0129, S-0133, S-0134, S-0135, S-0136 and S-0137."
  by: flai
  at: 2026-12-16T08:44:24Z
---
# S-0138 @bytepunx/authstar-core's jwksKeyProvider accepts an http:// JWKS URL, which the client contract's HTTPS-only rule forbids

## Goal

This story remediates [I-0110](../../../design/issues/I-0110-bytepunx-authstar-core-s-jwkskeyprovider-accepts-an-http-jwks-url-which-the.md), "@bytepunx/authstar-core's jwksKeyProvider accepts an http:// JWKS URL, which the client contract's HTTPS-only rule forbids". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0110 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0110 is closed with `flai issue close I-0110 --reason` saying what fixed it

## Tasks
- T-0580 jwksKeyProvider refuses a JWKS URL that is not https:// when it is made, with a test, and clients/README.md says so
- T-0581 I-0110 is closed with a reason naming the https:// refusal in jwksKeyProvider

## Notes

Cost of delay inputs set by flai from I-0110. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-16T07:06:53Z, 0.1 days before this story; under one cycle counts as one).

### Planning

Proposed remedy, from I-0110's one instance: `jwksKeyProvider` in `clients/typescript/core/src/key-providers.ts` refuses a URL that is not `https://` when the provider is made. It throws `AuthstarJwtError` with reason `key-resolution-failed` before any fetch, as the Rust crate's `JwksKeys::new` does (`clients/rust/src/jwks.rs`) and as the contract in `clients/conformance/README.md` § The JWKS key source says. There is no escape hatch: the contract names none, and a test can use `staticKeyProvider`. This is a breaking change, so the commit is marked breaking for the `core` component and release-please cuts `@bytepunx/authstar-core` 3.0.0. The plan's thread asks the operator to confirm this choice over an opt-in option in a 2.x release.

Touches, and where each came from (`flai touches suggest` listed nothing, since the story declared no touches):

| Touch | Source | Why |
|-------|--------|-----|
| `clients/typescript/core/src/key-providers.ts` | design | I-0110 and `clients/README.md` § TypeScript name `jwksKeyProvider`, defined here |
| `clients/typescript/core/src/key-providers.test.ts` | layout | the provider's tests live beside it; criterion 1 asks for a test |
| `clients/README.md` | design | § TypeScript says `jwksKeyProvider` still accepts `http://`, which the fix makes untrue |
| `design/issues/I-0110-bytepunx-authstar-core-s-jwkskeyprovider-accepts-an-http-jwks-url-which-the.md` | design | criterion 2, `flai issue close` |
| `design/issues/summary.md` | co-change | `flai issue close` rewrites it |

Left out on purpose:

- `clients/typescript/fastify/package.json`: its dependency stays `^2.0.0`. Raising it to `^3.0.0` before core 3.0.0 is published would break the npm workspace link, so fastify follows once core 3.0.0 is on npm.
- `web/`: it takes core 2.0.0 from npm and is not affected until it upgrades. Its e2e fixture's `http://` `INTERNAL_JWT_JWKS_URL` (`web/playwright.config.ts`) will need changing then.

No folder touches, and no `after`: the story reads nothing that another open story writes.

Figures:

- Forecast 35m: flai forecast gave 23m from size 7 (2 criteria, 5 touches). I added 12m for the close-out and the kluster checks, which took 5 to 7 minutes each on S-0127. Delivery moves by the same 12m from flai's 2026-12-17T00:53:00Z.
- Cost of delay 12.50 USD a week, as flai cod works it out from the one input, 5m lost per 168h cycle. I did not adjust it. The input counts only the time lost. It does not price the exposure: a JWKS fetched over `http://` lets anyone on the path swap in their own keys and forge tokens. The operator may add `penalty_per_week` for that.
