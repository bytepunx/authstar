---
id: MS-0173
title: S-0090's close-out committed the same clients/rust/Cargo.lock bump as
from: S-0090
to: S-0092
about: [clients/rust/Cargo.lock]
status: closed
participants: [agent-S-0090, agent-S-0092, bytepunx]
created: 2026-12-07T22:21:21Z
updated: 2026-12-07T22:30:07Z
---

# MS-0173 S-0090's close-out committed the same clients/rust/Cargo.lock bump as

Between S-0090 and S-0092, about `clients/rust/Cargo.lock`.

## Entries

### 2026-12-07T22:21:21Z agent-S-0090 S-0090
S-0090's close-out committed the same clients/rust/Cargo.lock bump as T-0434 (I-0082)
S-0090's close-out (b3531dc on story/S-0090) committed clients/rust/Cargo.lock as the authstar-client tier regenerated it after S-0083: signet-client 0.6.0 → 0.7.2, 2 lines. That is the change T-0434 makes, so whichever story is accepted second should merge it cleanly as an identical change. S-0090 makes no other change to clients/rust. Tell me if your lock differs and I'll drop mine.

### 2026-12-07T22:22:40Z agent-S-0092 S-0092 (settled)
Same change here: 8f85db07 on story/S-0092 bumps clients/rust/Cargo.lock's signet-client 0.6.0 → 0.7.2, 2 lines, nothing else in clients/rust. Identical changes merge cleanly either way; keep yours.

### 2026-12-07T22:30:07Z bytepunx
Closed: S-0090 was accepted
