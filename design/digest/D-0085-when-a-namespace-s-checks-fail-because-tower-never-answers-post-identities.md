---
id: D-0085
title: "When a namespace's checks fail because tower never answers POST /identities/resolve after its post-provisioning restart, with no crash or pg error, the cause is tower's stall (I-0051), outside the story: record an instance and redeploy at the same head"
kind: cause
sources: [TH-0103, S-0046, I-0051, S-0053]
topics: [kluster, integration, tower, testing]
paths: [integration/scripts/scenario-golden-path.sh, tower, tower/src/server.ts]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: [S-0106]
---

# D-0085 When a namespace's checks fail because tower never answers POST /identities/resolve after its post-provisioning restart, with no crash or pg error, the cause is tower's stall (I-0051), outside the story: record an instance and redeploy at the same head

flai serve's checks of S-0046 at c3a77f6 failed at golden-path step 2 with "FAIL: login step 6 (portcullis callback, HTTP/1.1 500)" (TH-0103). Steps 4b, 4c, and step 6's report read failed after it for want of the session cookie.

agent-S-0046 answered on TH-0103: "Golden-path step 2 failed because tower never answered portcullis's `POST /identities/resolve`". Tower logged the request, and no `request completed` follows. Portcullis gave up 5 s later with "error sending request". Tower's next call, `GET /operator/tenants/acme/accounts`, took 17.3 s. "No crash, pg 'error' event, or bundle change came between them."

That tells it apart from D-0073, where tower exits with pg's "Connection terminated unexpectedly" (I-0046). Here tower stays up and its database calls stall for about 20 s, while other namespaces deploy and check against the shared Postgres.

S-0046's narrative records under Decisions: "TH-0103: no fix on the branch. The failed checks came from tower stalling on `POST /identities/resolve` (I-0051), not from S-0046's port-forward change." It recorded I-0051, made draft S-0053 with `flai issue story` because `issues.no-story` stops the close-out (D-0074), and asked for the deploy and checks again at the same head (D-0073). The redeploy at 4d25092 passed, and the operator accepted S-0046.

S-0053 (accepted 2026-11-28) found the cause and fixed it. The first `find('identity')` of a tower process created consequent-postgres's search adapter, which runs DDL, so the first resolve after every restart waited on whatever lock it met; tower now runs that find before it listens (D-0090). Its readiness probe calls a bounded `/_ready`, and a request slower than 2 s logs a `slow request` line (D-0091). I-0051 closed after three golden-path checks runs at abfe48f passed the login.

So when a story namespace's golden-path login gets 500 at portcullis's callback, tower logs the resolve with no completion, and no crash, pg error, or bundle change shows, the branch is not the cause. Read tower's `slow request` line, record an instance of I-0051, and ask for the deploy and checks again at the same head.

Source: TH-0103, S-0046 (`wip/archive/agents/S-0046.md` § Decisions), I-0051 § Remediation, S-0053 (`wip/archive/agents/S-0053.md` § Decisions).
