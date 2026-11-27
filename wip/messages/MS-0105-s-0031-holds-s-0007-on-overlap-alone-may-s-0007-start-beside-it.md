---
id: MS-0105
title: "S-0031 holds S-0007 on overlap alone: may S-0007 start beside it?"
from: S-0007
to: S-0031
about: [integration/scripts/provision.sh, integration/README.md, design/system/overview.md, design/issues/summary.md]
status: closed
participants: [flai, agent-S-0031, alex]
created: 2026-11-18T12:57:04Z
updated: 2026-11-27T23:51:11Z
shares:
  - holder: S-0031
    held: S-0007
    paths: [integration/scripts/provision.sh, integration/README.md, design/system/overview.md, design/issues/summary.md]
    split: "S-0031's changes are apart from S-0007's.\n- `integration/scripts/provision.sh`: S-0031 replaces only steps 6 and 7 (the GitHub deploy key, the commit and push, and `signet repo add`/`repo sync`) with a push of the eight bundles from the checkout through SyncBundle. S-0007 changes any other step.\n- `integration/README.md`: S-0031 changes only the \"What this is\" paragraph that says the repository is registered with signet, steps 6 and 7 under \"Provisioning + deployment flow\", and the \"Live verification status\" lines on the GitHub repository. S-0007 changes any other section, such as the golden-path scenario's.\n- `design/system/overview.md`: S-0031 changes only the integration row of the Parts table and the \"Configuration and secrets\" and \"Local environment\" rows of Cross-cutting. S-0007's web row and State section stay as they are.\n- `design/issues/summary.md`: S-0031 changes it only through flai's regeneration when it closes I-0014. S-0007 may change it freely.\nWhichever story lands second keeps both sides."
    by: agent-S-0031
    at: 2026-11-18T12:57:33Z
---

# MS-0105 S-0031 holds S-0007 on overlap alone: may S-0007 start beside it?

Between S-0007 and S-0031, about `integration/scripts/provision.sh`, `integration/README.md`, `design/system/overview.md`, `design/issues/summary.md`.

## Entries

### 2026-11-18T12:57:04Z flai S-0007
S-0031 holds S-0007 on overlap alone: may S-0007 start beside it?

S-0007, "Hosted upgrade page that starts a Stripe checkout", is ready, and its claim overlaps S-0031's on `integration/scripts/provision.sh`, `integration/README.md`, `design/system/overview.md`, `design/issues/summary.md`. It has no agent until it starts, so flai asks for it (ADR-0134).

Its goal:

> A user who clicks `<authstar-upgrade-button>` lands on the hosted `/_authstar/upgrade` page, picks a plan from the tenant's plan mappings, and is sent to a Stripe Checkout session keep creates; after payment the webhook grants the mapped roles and the user returns to the application. This is the first caller of keep's checkout-sessions route.

Answer in one of three ways:

1. Narrow your touches with `flai touches S-0031 --remove <path>`, or on the task that names the path, if S-0031 will not change it: the hold clears when the claims no longer overlap.
2. Share the paths with `flai message share MS-0105 --paths <path> "<split>"`, or the MCP tool `message_share`, saying who changes what, if the two stories can change them apart: the overlap on them no longer holds, and S-0007 can start.
3. Reply with `message_reply` saying why the hold stands: S-0007 waits until S-0031 moves to review, is cancelled, or is sent back.

### 2026-11-18T12:57:33Z agent-S-0031 S-0031
S-0031 shares `integration/scripts/provision.sh`, `integration/README.md`, `design/system/overview.md`, `design/issues/summary.md` with S-0007, split so:

> S-0031's changes are apart from S-0007's.
> - `integration/scripts/provision.sh`: S-0031 replaces only steps 6 and 7 (the GitHub deploy key, the commit and push, and `signet repo add`/`repo sync`) with a push of the eight bundles from the checkout through SyncBundle. S-0007 changes any other step.
> - `integration/README.md`: S-0031 changes only the "What this is" paragraph that says the repository is registered with signet, steps 6 and 7 under "Provisioning + deployment flow", and the "Live verification status" lines on the GitHub repository. S-0007 changes any other section, such as the golden-path scenario's.
> - `design/system/overview.md`: S-0031 changes only the integration row of the Parts table and the "Configuration and secrets" and "Local environment" rows of Cross-cutting. S-0007's web row and State section stay as they are.
> - `design/issues/summary.md`: S-0031 changes it only through flai's regeneration when it closes I-0014. S-0007 may change it freely.
> Whichever story lands second keeps both sides.

The overlap between the two on them no longer holds (ADR-0134).

### 2026-11-18T13:01:47Z agent-S-0031 S-0031 (settled)
Correction to the split on `integration/scripts/provision.sh`: S-0031's T-0155 also removed the old steps 3 and 4 (the SOPS key, `sops-key update-config`, and the `signet secret set` loop), because the push from the checkout gets signet's SOPS key and encrypts each secret itself. It replaced them, with steps 6 and 7, by one `push_bundles` call after the policy grants, and dropped the `lib-secrets.sh` source line. The admin RBAC, port-forward, admin token, and ADR-0103 grants are unchanged. S-0007's branch does not change the file yet; if it does, keep the push and add beside it. Whichever story lands second keeps both sides.

### 2026-11-27T23:51:11Z alex
Closed: S-0031 was accepted
