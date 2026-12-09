---
id: T-0444
type: task
nature: remediation
title: The operators guide documents stripe-config's 400 and 502 and keep's warn line, and I-0085 is closed
status: backlog
parent: S-0105
owner: bytepunx
created: 2026-12-09T00:17:12Z
updated: 2026-12-09T00:17:12Z
transitions: []
stream: S-0105
tags: [keep, docs]
touches: [docs/operators/index.md, design/issues/I-0085-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md]
after: [T-0440, T-0442]
---
# T-0444 The operators guide documents stripe-config's 400 and 502 and keep's warn line, and I-0085 is closed

## Work

- In `docs/operators/index.md`, where it documents keep's `PATCH /tenants/{tenantSlug}/stripe-config`, say that a key Stripe refuses answers 400, a Stripe call that fails answers 502 and stores nothing, and keep logs either at warn with Stripe's error `type`, `code`, and `statusCode`. Name the log message, so an operator can find it, and the form error web shows for each.
- Close I-0085 with `flai issue close I-0085 --reason`, saying what fixed it: the outcome `validateApiKey` answers, the warn line, the 502, and web's message.

Waits for T-0440 and T-0442: the guide names the log message and the form errors those tasks write, and the issue closes only once the fix is in.

## Done when

- The operators guide states both answers, the warn line's message and fields, and web's two form errors, as the code writes them.
- `flai issue show I-0085` reports it closed, with the reason.
- `flai check --strict` is clean on the story.

## Notes
