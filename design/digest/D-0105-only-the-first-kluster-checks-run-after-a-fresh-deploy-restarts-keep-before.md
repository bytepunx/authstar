---
id: D-0105
title: "Only the first kluster checks run after a fresh deploy restarts keep before golden-path step 4c: a rerun sets the same Stripe key, so keep's bundle does not change and keep does not restart"
kind: decision
sources: [S-0061, I-0056, S-0075]
topics: [kluster, keep, testing, integration, billing, all]
paths: [integration/scripts/scenario-golden-path.sh]
date: 2026-11-29
status: active
absorbed_by: ""
asked_again: []
cited: [S-0075, T-0351]
---

# D-0105 Only the first kluster checks run after a fresh deploy restarts keep before golden-path step 4c: a rerun sets the same Stripe key, so keep's bundle does not change and keep does not restart

S-0061 (accepted 2026-11-29) met this while proving its fix for I-0056, keep's webhook that never answered right after keep's signet-coordinated restart. Its narrative records under Decisions: "The first run after the deploy restarted keep at 22:26:53Z, and its first webhook (req-5) answered 200 in 589 ms. The second run did not restart keep: step 4c set the same key, so the bundle did not change. Its webhook (req-f) answered in 196 ms. ... So I-0056 is intermittent, and only a fresh deploy's first run exercises its restart."

So a story that must show a fix on the path right after keep's restart needs a fresh deploy and its first checks run; a rerun of the checks on the same namespace does not exercise it. S-0061 closed on "two check runs after a fresh deploy at 5aad2ab", run 1 restarting keep at 07:19:35Z, and redeployed at its head after the close-out's sync rebased the branch (D-0057).

S-0075 (accepted 2026-12-05) saw the same on its fix for I-0068. Its narrative records under Decisions that the deploy's own checks run "restarted keep before the webhook: `keep began its signet-coordinated restart 11s into the wait`", and that run 2 "did not restart keep (`keep began no signet-coordinated restart within 45s`), as D-0105 says of a rerun". So the deploy's own checks run is the first run, and it is the one that proves the path after the restart.

Source: S-0061 (`wip/archive/agents/S-0061.md` § Decisions), I-0056, S-0075 (`wip/archive/agents/S-0075.md` § Decisions).
