---
title: Active streams
updated: 2026-11-28T22:55:58Z
---

# Active streams

| Stream | Title | Status | Last agent | Updated |
|--------|-------|--------|------------|---------|
| [S-0058](S-0058.md) | The integration harness opens a WebSocket through portcullis to an echo upstream that verifies the internal JWT | in-progress | agent-S-0058 | 2026-11-28T22:53:26Z |
| [S-0060](S-0060.md) | Tower's redeemInvite accepts the invite before it grants its roles and permissions, so a failed grant loses the first admin's permissions for good | in-progress | agent-S-0060 | 2026-11-28T22:51:31Z |
| [S-0061](S-0061.md) | Keep's Stripe webhook handler never answers checkout.session.completed right after keep's signet-coordinated restart, so portcullis answers 502 and golden-path step 4c fails | in-progress | agent-S-0061 | 2026-11-28T22:55:00Z |
| [S-0063](S-0063.md) | Keep's stripe-config set() pushes the secret key and the webhook secret as two separate signet syncs, so one PATCH can change keep's bundle twice | in-progress | agent-S-0063 | 2026-11-28T22:55:54Z |

## Strategic agents

| Agent | Activities | Cost | Seconds | Last run |
|-------|------------|------|---------|----------|
| [planner](planner.md) | 40 | 109.2353 USD | 19283 | 2026-11-28T22:12:08Z |
| [orchestrator](orchestrator.md) | 598 | 191.4493 USD | 11217 | 2026-11-28T22:53:01Z |
| [curator](curator.md) | 39 | 53.6326 USD | 6078 | 2026-11-28T22:53:01Z |
