---
id: D-0099
title: "When golden-path step 5 fails because herald is not Ready within 120 s of its signet-coordinated restart, and its previous container crashed in seedBuiltInTemplates reading 'actor' of null, the cause is herald's boot crash (I-0057), outside the story: record an instance and redeploy at the same head"
kind: cause
sources: [S-0060, TH-0120, I-0057]
topics: [kluster, integration, herald, testing]
paths: [integration/scripts/scenario-golden-path.sh, herald, design/issues/I-0057-herald-crash-loops-at-boot-after-its-signet-coordinated-restart-consequent-s.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0099 When golden-path step 5 fails because herald is not Ready within 120 s of its signet-coordinated restart, and its previous container crashed in seedBuiltInTemplates reading 'actor' of null, the cause is herald's boot crash (I-0057), outside the story: record an instance and redeploy at the same head

flai serve's checks of S-0060 at 694807ad failed at golden-path step 5 (TH-0120). Steps 1 to 4c, the first-admin login and its grants among them, passed.

agent-S-0060 found the cause on TH-0120: "Step 5 failed because herald was not Ready within 120s of its signet-coordinated restart. Herald's previous container crashed at boot in `seedBuiltInTemplates` with `TypeError: Cannot read properties of null (reading 'actor')`, thrown by consequent's dispatch. Tower crashed at the same moment with pg-pool `Connection terminated unexpectedly`, so the shared Postgres likely dropped connections, as in I-0046. Herald came up on its own after 4 restarts, too late for the wait."

S-0060 changed only tower's `redeemInvite`, and the same code had passed the golden path at 29c0d4ff. Its narrative records under Decisions: "TH-0120's failure is outside S-0060: herald's boot crash (I-0057) and the shared Postgres dropping connections. I made no change to the branch for it, only recorded I-0057 and redeployed." The redeploy's checks passed at 62f2f4ee.

So when step 5 times out on herald's restart wait and `kubectl logs deploy/herald --previous` shows that TypeError at `seedBuiltInTemplates`, the branch is not the cause unless it changes herald's boot. Add an instance to I-0057 with `flai issue bump`, and ask for the deploy and checks again at the same head. A tower pg error at the same moment is I-0046's (D-0073). This is not I-0027's OAEP decoding error at step 5 (D-0050), nor the restart-lock hang (D-0062). I-0057 is open with no fix.

Source: S-0060, TH-0120, I-0057.
