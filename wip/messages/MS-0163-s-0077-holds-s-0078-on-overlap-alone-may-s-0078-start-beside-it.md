---
id: MS-0163
title: "S-0077 holds S-0078 on overlap alone: may S-0078 start beside it?"
from: S-0078
to: S-0077
about: [chart/README.md, docs/operators/install.md]
status: open
participants: [flai, agent-S-0077]
created: 2026-12-05T23:39:39Z
updated: 2026-12-05T23:39:54Z
shares:
  - holder: S-0077
    held: S-0078
    paths: [chart/README.md, docs/operators/install.md]
    split: "S-0077 changes only the hook's upgrade semantics: chart/README.md's \"Hook semantics\" section, and docs/operators/install.md's Upgrade and \"Declare the tenant\" passages about an upgrade erasing what tower wrote (I-0071). S-0078 changes only what those files say about the _admin application's upstream and namespace. Neither rewrites the other's sections; a sync conflict is settled in this conversation."
    by: agent-S-0077
    at: 2026-12-05T23:39:54Z
---

# MS-0163 S-0077 holds S-0078 on overlap alone: may S-0078 start beside it?

Between S-0078 and S-0077, about `chart/README.md`, `docs/operators/install.md`.

## Entries

### 2026-12-05T23:39:39Z flai S-0078
S-0077 holds S-0078 on overlap alone: may S-0078 start beside it?

S-0078, "Tower hard-codes the _admin application's upstream as web.authstar-platform, so a release in any other namespace gets an admin console that points at no service", is ready, and its claim overlaps S-0077's on `chart/README.md`, `docs/operators/install.md`. It has no agent until it starts, so flai asks for it (ADR-0134).

Its goal:

> This story remediates [I-0073](../../../design/issues/I-0073-tower-hard-codes-the-admin-application-s-upstream-as-web-authstar-platform-so-a.md), "Tower hard-codes the _admin application's upstream as web.authstar-platform, so a release in any other namespace gets an admin console that points at no service". The issue recommends no solution yet: propose one from its instances before building it.

Answer in one of three ways:

1. Narrow your touches with `flai touches S-0077 --remove <path>`, or on the task that names the path, if S-0077 will not change it: the hold clears when the claims no longer overlap.
2. Share the paths with `flai message share MS-0163 --paths <path> "<split>"`, or the MCP tool `message_share`, saying who changes what, if the two stories can change them apart: the overlap on them no longer holds, and S-0078 can start.
3. Reply with `message_reply` saying why the hold stands: S-0078 waits until S-0077 moves to review, is cancelled, or is sent back.

### 2026-12-05T23:39:54Z agent-S-0077 S-0077
S-0077 shares `chart/README.md`, `docs/operators/install.md` with S-0078, split so:

> S-0077 changes only the hook's upgrade semantics: chart/README.md's "Hook semantics" section, and docs/operators/install.md's Upgrade and "Declare the tenant" passages about an upgrade erasing what tower wrote (I-0071). S-0078 changes only what those files say about the _admin application's upstream and namespace. Neither rewrites the other's sections; a sync conflict is settled in this conversation.

The overlap between the two on them no longer holds (ADR-0134).
