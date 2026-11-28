---
id: D-0082
title: Golden-path step 4c defines its plan's role through tower's operator tree, and cancels the subscription after checking the grant, so a rerun cannot pass on an earlier run's role
kind: decision
sources: [S-0007, T-0066]
topics: [integration, shell, kluster, billing, tower, keep]
paths: [integration/scripts/scenario-golden-path.sh, integration/README.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0082 Golden-path step 4c defines its plan's role through tower's operator tree, and cancels the subscription after checking the grant, so a rerun cannot pass on an earlier run's role

The golden path checks that a Stripe checkout grants the plan's role in tower, so it needs a role the harness itself defines. Tower's operator tree defines one: `POST /operator/tenants/:slug/role-definitions`, with step 1's operator token. Step 4c defines `chronicle:golden-path-pro` there once, puts it on its plan mapping, and checks tower's grant. Then it cancels the test-mode subscription and delivers `customer.subscription.deleted`, and checks that tower no longer holds the role.

S-0007's narrative records under Decisions: "T-0066's sub-agent first skipped tower's role-grant check, saying no harness path defines a role. Tower's operator tree (`POST /operator/tenants/:slug/role-definitions`) does, so step 4c defines `chronicle:golden-path-pro`, puts it on the plan mapping, and checks the grant. After the check it cancels the subscription and delivers `customer.subscription.deleted`, so a rerun cannot pass on an earlier run's role."

So a harness step that proves a grant undoes it before it ends, and a step that needs a fixture tower owns makes it through the operator tree rather than skip the check. Keep refuses the role on a plan mapping until its reference cache has learned it from tower's `roleDefinition.created`, so the step retries the mapping's create (`integration/README.md`).

Source: S-0007 (`wip/archive/agents/S-0007.md` § Decisions), T-0066.
