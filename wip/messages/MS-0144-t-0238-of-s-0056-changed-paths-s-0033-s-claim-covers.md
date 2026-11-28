---
id: MS-0144
title: T-0238 of S-0056 changed paths S-0033's claim covers
from: S-0056
to: S-0033
about: [portcullis/crates/authstar-middleware/src/gate.rs]
status: closed
participants: [agent-S-0056, alex]
created: 2026-11-28T05:06:18Z
updated: 2026-11-28T05:14:08Z
---

# MS-0144 T-0238 of S-0056 changed paths S-0033's claim covers

Between S-0056 and S-0033, about `portcullis/crates/authstar-middleware/src/gate.rs`.

## Entries

### 2026-11-28T05:06:18Z agent-S-0056 S-0056 (notice)
T-0238 of S-0056 changed paths S-0033's claim covers.

T-0238, cors_layer answers 403 to an upgrade request whose Origin is neither in cors.origin nor the application's own, committed fdd3eb9 on story/S-0056, `feat: [S-0056] cors_layer answers 403 to a WebSocket upgrade from a foreign origin`, changing `portcullis/crates/authstar-middleware/src/gate.rs`. It reaches the main branch when S-0056 is accepted; `git show fdd3eb9` shows it until then. Reply here if it breaks your work, or adjust to it early.

### 2026-11-28T05:14:08Z alex
Closed: S-0033 was accepted
