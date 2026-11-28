---
id: T-0194
type: task
nature: remediation
title: Keep's /me/subscription answers 503 for a degraded token and logs why it refuses
status: done
parent: S-0033
owner: bytepunx
created: 2026-11-27T23:38:10Z
updated: 2026-11-28T04:25:37Z
transitions:
  - to: ready
    at: 2026-11-28T04:21:04Z
    by: agent-S-0033
  - to: in-progress
    at: 2026-11-28T04:21:04Z
    by: agent-S-0033
  - to: done
    at: 2026-11-28T04:25:37Z
    by: agent-S-0033
stream: S-0033
tags: [keep]
touches: [keep/src/routes/me.ts, keep/spec/behavior/me.spec.ts, keep/TESTING.md, design/stories/keep/006-self-service-config-and-activity.md, docs/users/index.md]
usage:
  source: log
  seconds: 273
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 47
      output: 10694
      cache_read: 2973664
      cache_write: 70597
      cost: 1.3095
---
# T-0194 Keep's /me/subscription answers 503 for a degraded token and logs why it refuses

## Work

`keep/src/routes/me.ts` answers one generic 403 for three different cases: no verified token, a degraded token, and a token with no account. A degraded token means portcullis could not reach tower, so ADR-0003 says the application must treat it as "unknown", not "denied". Keep treats it as denied. That is the 403 I-0038 saw while tower was restarting.

- Answer a token whose `enrichmentStatus` is `degraded` with 503, a generic body such as `{"error":"unavailable"}`, and a `Retry-After` header.
- Keep the 403 `{"error":"forbidden"}` for no verified token and for a token with no account.
- Log each refusal with `request.log` at info, naming the case (`no_token`, `degraded`, `no_account`) and the tenant. Log no claim values beyond the tenant.
- Add cases to `keep/spec/behavior/me.spec.ts`: a degraded token gets 503 with `Retry-After`, and each refusal logs its case. Change the existing degraded-token 403 assertion.
- Update `keep/TESTING.md` (the 403 line for `/me/subscription`) and the response table in `design/stories/keep/006-self-service-config-and-activity.md`.
- In `docs/users/index.md`, the widget error sentence already covers "the service is unavailable"; reword it only if it no longer fits.

Waits for no task: it is the first layer.

## Done when

- A degraded token on `GET /me/subscription` gets 503 with `Retry-After`, and a missing or account-less token still gets 403. Both are shown by `keep/spec/behavior/me.spec.ts`.
- Each refusal writes one log line naming its case.
- `flai test keep/src/routes/me.ts keep/spec/behavior/me.spec.ts` passes.
- `keep/TESTING.md` and `design/stories/keep/006-self-service-config-and-activity.md` describe the 503.

## Notes

The `required: false` Authstar plugin swallows verification failures without a log (`clients/typescript/fastify/src/plugin.ts`), but keep takes it from npm as `@bytepunx/authstar-fastify`, so changing it needs a release of that package. Here keep logs `no_token` itself, which covers a failed verification too.
