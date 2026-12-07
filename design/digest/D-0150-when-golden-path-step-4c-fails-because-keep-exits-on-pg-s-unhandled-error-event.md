---
id: D-0150
title: "When golden-path step 4c fails because keep exits on pg's unhandled 'error' event after its signet restart, the cause is keep's pg pool without an error listener (I-0079), outside the story: record an instance and redeploy"
kind: cause
sources: [TH-0169, S-0086, I-0079]
topics: [kluster, integration, keep, testing]
paths: [keep/src/server.ts, integration/scripts/scenario-golden-path.sh]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0150 When golden-path step 4c fails because keep exits on pg's unhandled 'error' event after its signet restart, the cause is keep's pg pool without an error listener (I-0079), outside the story: record an instance and redeploy

flai serve's checks of S-0086 at 53a9892 failed three steps, all in golden-path step 4c (TH-0169). The plan mapping through web's form got HTTP 500 `{"error":"request denied"}` for 90 s.

agent-S-0086 read keep's log in `s-0086` and recorded I-0079:

- Keep restarted in its container for the Stripe-key push at 00:55:03.
- Its first request afterwards, `GET /tenants/acme/plan-mappings`, logged slow at 2002 ms and never completed.
- At 00:57:20 pg raised "Connection terminated unexpectedly" as an unhandled `error` event, keep exited 1, and its container restarted.

The cause is in keep, not in the story. Tower (S-0049, I-0046) and herald (S-0081, I-0057) give their pg pool an error listener on the pool and on each client, keepAlive, and connect and query timeouts through `createPgPool`. I-0079: "Keep still hands consequent-postgres no such pool (keep/src/server.ts), so it is left with neither." Its recommended fix is to port tower's `createPgPool` to keep, with a pg-connection-loss integration spec, as its own story.

S-0086 changed nothing deployed. Its narrative records under Decisions: "The branch's code is unchanged for it, as the send-back prompt asks; only the issue is recorded." It moved back to review at de9e452, and the review's redeploy passed its checks there.

So while I-0079 is open, when keep's `kubectl logs --previous` in a story namespace ends with that pg error after a signet restart, record an instance of I-0079 and ask for the deploy and checks again. D-0073 covers the same pattern in tower before S-0049.

Source: TH-0169, S-0086 (`wip/archive/agents/S-0086.md` § Decisions), I-0079.
