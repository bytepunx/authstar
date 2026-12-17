---
id: S-0127
type: story
nature: feature
title: Every authstar client passes one conformance suite, minted by portcullis's own signing code, and a new language's tier runs in a pinned Docker image
status: done
parent: E-0008
owner: bytepunx
created: 2026-12-16T05:57:03Z
updated: 2026-12-16T08:40:58Z
transitions:
  - to: ready
    at: 2026-12-16T06:12:22Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-16T06:52:24Z
    by: agent-S-0127
  - to: review
    at: 2026-12-16T07:16:34Z
    by: agent-S-0127
  - to: in-progress
    at: 2026-12-16T07:58:03Z
    by: flai
  - to: review
    at: 2026-12-16T08:21:30Z
    by: agent-S-0127
  - to: done
    at: 2026-12-16T08:40:58Z
    by: bytepunx
tags: [clients, rust, typescript, testing]
topics: [jwt, documentation, testing]
touches: [clients/conformance, clients/conformance/README.md, clients/conformance/jwks.json, clients/conformance/vectors.json, clients/rust/examples/conformance.rs, clients/rust/src/verify.rs, clients/rust/src/lib.rs, clients/rust/tests/conformance.rs, clients/typescript/core/src/verify.ts, clients/typescript/core/src/errors.ts, clients/typescript/core/src/conformance.test.ts, clients/typescript/fastify/src/plugin.ts, scripts/run-in-image.sh, scripts/run-in-image.test.sh, scripts/test.sh, scripts/README.md, system-flow.yaml, clients/README.md, ".github/workflows/ci.yml", clients/typescript/fastify/src/plugin.test.ts, design/issues/I-0110-bytepunx-authstar-core-s-jwkskeyprovider-accepts-an-http-jwks-url-which-the.md, design/issues/summary.md, design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md, design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2870
  priced_by: harness
  turns:
    - day: 2026-12-16
      ceremony: 4
      work: 69
  subagents:
    - type: fork
      runs: 5
      calls: 73
      cost: 4.7626
      last: 2026-12-16T07:04:05Z
  models:
    - model: claude-opus-5-5
      input: 328
      output: 98257
      cache_read: 26877178
      cache_write: 406563
      cost: 10.045
  strategic:
    - kind: orchestrator
      seconds: 100
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 46
          output: 309
          cache_read: 1323744
          cache_write: 282053
          cost: 1.7223
cost_of_delay:
  value: 44.82
  by: planner-E-0008
  at: 2026-12-16T06:08:59Z
forecast:
  duration: 1h30m
  delivery: 2026-12-16T10:06:00Z
  basis: "Its own forecast of 1h30m; 1st in the pull order with an in-progress limit of 2, behind S-0107 and S-0115."
  by: flai
  at: 2026-12-16T06:13:20Z
finalized:
  by: orchestrator
  at: 2026-12-16T06:12:02Z
---
# S-0127 Every authstar client passes one conformance suite, minted by portcullis's own signing code, and a new language's tier runs in a pinned Docker image

## Goal

Every client under `clients/` verifies portcullis's internal JWT the same way, whatever its language. Today the TypeScript core and the Rust crate each test against tokens of their own making, and their refusal reasons differ: the Rust crate has `wrong-tenant` and `wrong-algorithm`, the TypeScript core has neither. E-0008 adds six languages. Without one shared set of cases, each would encode the contract its own way and drift from portcullis.

This story writes the contract once, as a document and as test vectors minted by portcullis's own `sign_internal`, and makes the two existing clients pass them. It also gives a new language's test tier a pinned toolchain through Docker: the host has no .NET, Ruby, or Java, and `tooling.md` says local testing runs in Docker and no tool is installed on the host.

## Acceptance criteria

- [x] `clients/conformance/README.md` states the contract every client keeps: ES256 only; the key chosen by `kid`; `exp` enforced with 5 seconds of leeway; the protected header's `tenant` checked against the expected tenant (ADR-0089); `enrichmentStatus: "degraded"` returned as claims, never as an error; `roles` and `permissions` apart; `sub` as the email; the JWKS key source (HTTPS only, cached up to 10 minutes, fetched again on an unknown `kid` with a 30-second cooldown, a failed fetch as `key-resolution-failed`); the per-tenant key source (the `tenant` header, the caller's domain resolver, `https://authstar.<domain>/.well-known/jwks.json`, and the guard on the tenant value before it builds a URL); the middleware's answers (401 with `WWW-Authenticate: Bearer` for a missing or failing token, 503 when the keys cannot be read, a degraded token reaching the handler, a WebSocket upgrade verified as any request); and one reason code per refusal
- [x] `clients/conformance/` holds a JWKS and a vectors file. Each vector gives a token, the time to verify it at, the expected tenant, and the claims expected or the reason code. They cover at least a valid token, a degraded one, an API-key token, one with organization memberships, an expired one, one inside the leeway, a wrong tenant, an unknown `kid`, a forged signature under a known `kid`, a non-ES256 `alg`, a missing `tenant` header, and a malformed token
- [x] The vectors are minted by portcullis's `sign_internal` through a generator in `clients/rust`, and a test fails when portcullis mints a claim the vectors do not carry, so the vectors cannot drift from portcullis unnoticed
- [x] The Rust crate and the TypeScript core each pass every vector in their own test tier, verifying at the vector's time rather than the clock. Where the TypeScript core lacks a reason the contract names, it gains it without removing one it has, so the change is not breaking for `@bytepunx/authstar-core`
- [x] `scripts/run-in-image.sh` runs a command in a project directory inside a pinned Docker image, with a cache volume per image, and its test runs in the `scripts` tier
- [x] `clients/README.md` has a section on adding a language: its directory, its sub-project and test tier through `scripts/run-in-image.sh`, its CI job, the conformance vectors, its release-please entry and publish workflow, and the documents to update. The `typescript` and `authstar-client` tiers' paths, and CI's change filters, include `clients/conformance/**`

## Tasks
- T-0516 clients/conformance states the client contract and holds vectors minted by portcullis's sign_internal
- T-0517 scripts/run-in-image.sh runs a project's command in a pinned Docker image with a cache volume, tested in the scripts tier
- T-0518 The Rust crate passes every conformance vector at the vector's time, and a test fails when portcullis mints a claim the vectors lack
- T-0519 The TypeScript core passes every conformance vector, gaining the contract's reasons it lacks without removing one
- T-0520 clients/README.md says how a language is added, and the client tiers and CI filters run on clients/conformance changes

## Notes

Drafted by the planner for E-0008. Every new-language story of E-0008 builds on this one's contract, vectors, and `scripts/run-in-image.sh`.

### Planning

Tasks and layers:

| Layer | Tasks | Why |
|-------|-------|-----|
| 1 | T-0516, T-0517 | The contract and vectors; the Docker runner. No path in common |
| 2 | T-0518, T-0519 | The Rust crate and the TypeScript core pass the vectors T-0516 wrote; no path in common |
| 3 | T-0520 | The adding-a-language section names T-0517's script; the tier paths run T-0518's and T-0519's tests; it writes `system-flow.yaml` after T-0517 |

Touches, and where each came from (none was declared before this plan):

| Touch | Source |
|-------|--------|
| `clients/conformance` (folder) | design: a new directory. It is kept as a folder touch because the agent may split the vectors into more files than the tasks can name yet; no other open story touches below it |
| `clients/conformance/README.md`, `jwks.json`, `vectors.json` | criteria 1 and 2 |
| `clients/rust/examples/conformance.rs`, `clients/rust/Cargo.toml` | criterion 3: the generator lives beside the crate's existing dev-dependency on portcullis's middleware |
| `clients/rust/Cargo.lock` | co-change (5%): the generator may need a dependency the lock records |
| `clients/rust/src/verify.rs`, `src/lib.rs`, `tests/conformance.rs` | criterion 4: verifying at a given time, and the drift test |
| `clients/typescript/core/src/verify.ts`, `errors.ts`, `conformance.test.ts` | criterion 4 |
| `clients/typescript/core/src/index.ts` | co-change (4%): it exports the options type the time option joins |
| `clients/typescript/fastify/src/plugin.ts` | layout: the plugin maps each reason to an answer, so a new reason needs its status there |
| `scripts/run-in-image.sh`, `scripts/run-in-image.test.sh`, `scripts/test.sh`, `scripts/README.md` | criterion 5; `test.sh` runs the `scripts` tier's tests |
| `system-flow.yaml` | criteria 5 and 6: tier paths |
| `clients/README.md`, `.github/workflows/ci.yml` | criterion 6 |

`flai touches suggest` also listed `integration/README.md` (18%), the core's `types.ts`, `identity.ts`, `key-providers.ts` and their tests, the kluster scripts, and convention files. This story changes none of them, so they are left out.

No `after`: this story reads no other open story's output. Six stories of E-0008 name it in their `after`, so `flai check` may advise `wip.after-hub`; each of them reads its vectors and script.

Figures:

- Forecast: `flai forecast` gave 50m, the median 114 s per unit of size over 12 done large feature stories, times size 26. Raised to 1h30m. The generator builds portcullis's middleware, with `signet-client`, `tonic`, and `spiffe`, which S-0054 found slow cold and raised its own forecast for; and the story works in three toolchains, Rust, TypeScript, and shell with Docker. The delivery is flai's play-out with the 40 minutes added.
- Cost of delay: 44.82 USD a week, `flai cod`'s share of E-0008's 500 USD a week penalty, by this story's 1h30m of the epic's open forecast. Kept: the epic's input is for the suite as a whole, and nothing the operator gave sets one story's worth apart.
- 2026-12-16T07:58:03Z: moved to in-progress: flai serve's checks of S-0127 against its kluster namespace ended failed, at the check golden-path, at commit 918c7baa4478
