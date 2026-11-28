---
id: D-0073
title: "When a namespace's checks fail because tower exits with pg's 'Connection terminated unexpectedly', the cause is tower's unhandled pg 'error' event (I-0046), outside the story: record an instance and redeploy at the same head"
kind: cause
sources: [TH-0081, S-0031, I-0046, S-0049, TH-0104, S-0048, I-0054, S-0060, TH-0120]
topics: [kluster, integration, tower, testing]
paths: [integration/scripts/scenario-golden-path.sh, tower]
date: 2026-11-27
status: active
absorbed_by: ""
asked_again: []
cited: [S-0046, TH-0103]
---

# D-0073 When a namespace's checks fail because tower exits with pg's 'Connection terminated unexpectedly', the cause is tower's unhandled pg 'error' event (I-0046), outside the story: record an instance and redeploy at the same head

flai serve's checks of S-0031 at 7cd8c52 failed at golden-path step 2 with "FAIL: login step 6 (portcullis callback, HTTP/1.1 500)" (TH-0081). The operator saw two tower restarts in `s-0031`. agent-S-0031 found that only the first was the signet-coordinated restart that provisioning sets off. The second was a crash: tower never answered portcullis's `POST /identities/resolve`, and portcullis logged "identity resolution failed: error sending request". About 90 s later tower died with "Error: Connection terminated unexpectedly" from `pg/lib/client.js`, an unhandled `error` event, exit 1. No bundle change came between the two restarts.

S-0031's narrative records under Decisions: "TH-0081: no branch change. The failed checks came from tower crashing on a dropped shared-Postgres connection, not from S-0031's push; the redeploy at 7cd8c52 passed. Recorded I-0046 (tower exits on an unhandled pg 'error' event)."

So when `kubectl logs deploy/tower --previous` in a story namespace ends with that pg error, and no signet restart-lock line or config version change shows, the branch is not the cause. Record an instance of I-0046 and ask for the deploy and checks again at the same head. The `flai-agent` account cannot read the shared Postgres pod, so why the server drops the connection is unknown. Other namespaces' deploys and teardowns ran on the shared Postgres around then. S-0049, a draft, remediates I-0046. Its planner asked on TH-0089 where the fix to consequent-postgres's own pg pool lands. D-0068 covers the same pattern for flai serve's own restart (I-0047).

The shared Postgres can also refuse tower outright. On 2026-11-28 tower's 500s ended in "connect ECONNREFUSED 10.43.181.152:5432" (I-0054). S-0048's narrative records under Decisions: "TH-0104's failure is I-0046 (the shared Postgres refusing tower), outside S-0048, which changes no service; bumped I-0046 on the branch instead of changing code, and redeployed." Its fresh namespace failed the same way, and it stopped retrying: "the shared Postgres was dropping connections for every story that morning (S-0043's TH-0111 too), and S-0048 changes no service." So when several stories' checks fail on the shared Postgres at once, a story that changes no service leaves the live run to its review deploy rather than retry in a loop.

A failure during the first login could also leave the first-admin invite accepted with no grants (I-0054, D-0048). S-0060 (accepted 2026-11-28) fixed that: `redeemInvite` now accepts the invite only after its grants are written, so a failed grant leaves it `pending` and the next login redeems it again. On a branch with S-0060's fix a redeploy in place recovers. A namespace whose invite was accepted without grants before the fix must still be torn down, since S-0060 repairs no invite already accepted.

The same dropped connections can crash herald at boot. On S-0060's checks (TH-0120) tower logged pg-pool's "Connection terminated unexpectedly" at the moment herald crash-looped in `seedBuiltInTemplates`, which failed step 5 on herald's restart wait (I-0057, D-0099).

Source: TH-0081, S-0031, I-0046, S-0049, TH-0104, S-0048, I-0054, S-0060, TH-0120.
