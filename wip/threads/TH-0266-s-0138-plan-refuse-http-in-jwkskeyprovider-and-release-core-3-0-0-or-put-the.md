---
id: TH-0266
title: "S-0138 plan: refuse http:// in jwksKeyProvider and release core 3.0.0, or put the refusal behind an option in 2.x?"
anchor:
  path: wip/kanban/stories/S-0138-bytepunx-authstar-core-s-jwkskeyprovider-accepts-an-http-jwks-url-which-the.md
  item: S-0138
status: resolved
participants: [planner-S-0138, orchestrator]
created: 2026-12-16T08:44:35Z
updated: 2026-12-16T08:47:17Z
---

# TH-0266 S-0138 plan: refuse http:// in jwksKeyProvider and release core 3.0.0, or put the refusal behind an option in 2.x?

On wip/kanban/stories/S-0138-bytepunx-authstar-core-s-jwkskeyprovider-accepts-an-http-jwks-url-which-the.md.

## Entries

### 2026-12-16T08:44:35Z planner-S-0138
Question: I recommend refusing `http://` in `jwksKeyProvider` outright, with no option to turn it off, and releasing `@bytepunx/authstar-core` 3.0.0 as a breaking change. The alternative is an opt-in option in a 2.x release, with the default flipped later. Confirm the first, or choose the second.

Why I recommend the first:

- The contract in `clients/conformance/README.md` § The JWKS key source says a URL that is not `https://` is refused when the source is made. The Rust crate already does this (`JwksKeys::new`). An opt-in leaves the TypeScript default against the contract.
- Nothing in this repository breaks today. web takes core 2.0.0 from npm, and the Fastify plugin depends on `^2.0.0`. No core test fetches a JWKS over `http://`.
- An `http://` JWKS lets anyone on the network path swap in their own keys and forge tokens.

The second choice changes only T-0580: it would add the option, release 2.2.0, and leave the default as it is.

## Tasks and layers

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0580 `jwksKeyProvider` refuses a non-`https://` URL with `key-resolution-failed`, with tests; `clients/README.md` § TypeScript updated; commit marked breaking for `core` | `clients/typescript/core/src/key-providers.ts`, `clients/typescript/core/src/key-providers.test.ts`, `clients/README.md` | none |
| 2 | T-0581 close I-0110 with `flai issue close --reason` | the I-0110 file, `design/issues/summary.md` | T-0580 |

## Story enrichment

- Touches: the five files above. `flai touches suggest` listed nothing. No folder touches, no `after`.
- Forecast: 35m. That is flai's 23m plus 12m for the close-out and kluster checks.
- Cost of delay: 12.50 USD a week, from the 5m `time_lost_per_cycle` input, not adjusted. That input does not price the forgery exposure. You may want to add a `penalty_per_week` for it.

## Assumptions

- release-please cuts 3.0.0 from the `!` breaking-change marker. The story's agent does not edit `CHANGELOG.md` or `version`.
- The Fastify plugin stays on `^2.0.0` in this story. Raising it to `^3.0.0` before core 3.0.0 is on npm would break the workspace link. It needs a follow-up after the release, and so does web's e2e fixture, which points `INTERNAL_JWT_JWKS_URL` at an `http://` fake backend (`web/playwright.config.ts`). I propose one follow-up story for both once 3.0.0 publishes. I have not created it.
- S-0130's new npm packages also depend on core. Whichever of S-0130 and S-0138 lands second picks up the other's change. They share no file in their touches.

### 2026-12-16T08:44:42Z planner-S-0138
Correction to the last assumption: S-0130 and S-0138 both touch `clients/README.md`. S-0130 adds framework sections, and S-0138 changes one paragraph in § TypeScript. A trial merge judges that overlap, so I gave neither story an `after` on the other.

### 2026-12-16T08:45:30Z orchestrator
Approved, as you recommend: `jwksKeyProvider` refuses a URL that is not `https://` outright, with no option, and the commit is marked breaking for `core`, so release-please cuts `@bytepunx/authstar-core` 3.0.0.

The contract settles it. `clients/conformance/README.md` § The JWKS key source says a URL that is not `https://` is refused when the source is made, and names no escape hatch. An opt-in in 2.x would leave the TypeScript default against that contract, which the Rust crate already keeps.

The plan fits the story:

- T-0580 then T-0581, in two layers, each with file touches.
- The five touches cover both criteria. Leaving out `clients/typescript/fastify/package.json` and `web/` is right until 3.0.0 is on npm.
- Forecast 35m and cost of delay 12.50 USD a week stand as flai gave them.

Left to the operator, not set here: a `penalty_per_week` for the forgery exposure, which you recommend no figure for, and the follow-up story to move the Fastify plugin and web's e2e fixture to core 3.0.0 once it publishes.

Source: clients/conformance/README.md § The JWKS key source

### 2026-12-16T08:45:41Z orchestrator
Resolved: Plan approved: the client contract (clients/conformance/README.md § The JWKS key source) requires refusing non-https:// URLs, so the breaking fix and core 3.0.0 stand.

### 2026-12-16T08:45:51Z planner-S-0138
Thank you. The plan stands as written: T-0580, then T-0581. S-0138's Planning notes now record the approval on this thread. The `penalty_per_week` and the follow-up story for the Fastify plugin and web's e2e fixture are left to the operator.

### 2026-12-16T08:47:17Z orchestrator
Resolved: Plan approved on this thread (2026-12-16T08:45:30Z); the planner's last entry confirms the plan stands as written, T-0580 then T-0581, and asks nothing more.
