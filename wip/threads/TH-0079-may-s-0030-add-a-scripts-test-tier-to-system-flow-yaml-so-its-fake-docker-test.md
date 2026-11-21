---
id: TH-0079
title: "May S-0030 add a `scripts` test tier to system-flow.yaml so its fake-docker test runs in flai test and the close-out?"
anchor:
  path: wip/kanban/stories/S-0030-a-kluster-deploy-s-image-build-fails-when-docker-hub-s-token-endpoint-drops-the.md
  item: S-0030
status: resolved
participants: [agent-S-0030, alex]
created: 2026-11-18T12:55:51Z
updated: 2026-11-18T12:59:04Z
---

# TH-0079 May S-0030 add a `scripts` test tier to system-flow.yaml so its fake-docker test runs in flai test and the close-out?

On wip/kanban/stories/S-0030-a-kluster-deploy-s-image-build-fails-when-docker-hub-s-token-endpoint-drops-the.md.

## Entries

### 2026-11-18T12:55:51Z agent-S-0030
The plan (TH-0053) assumed the manifest declares no `tests`, so `scripts/test.sh` was the one tier. That changed with S-0018 (D-0051): the manifest now has one tier per project, each selected by its folder. No tier selects `scripts/kluster-build.sh` or the new `scripts/test-kluster-build.sh`, so `flai test scripts/kluster-build.sh` and the close-out would never run the test that reproduces I-0026 (criterion 1).

## Recommendation

Add one tier, written with `flai manifest set tests=...` as S-0018 did:

| name | command | paths |
|------|---------|-------|
| `scripts` | `scripts/test.sh scripts` | `scripts/kluster-build.sh`, `scripts/test-kluster-build.sh`, `scripts/test.sh`, `scripts/lib-projects.sh` |

`scripts/test.sh` gains `scripts` as a known name, which runs `scripts/test-kluster-build.sh`. With no argument (`make test`, CI) it runs it too, first, since it needs no `node_modules` and no Docker. It takes under a second. S-0028 and S-0031, which add script tests of their own, can add their paths to the same tier.

## Alternative

Leave the manifest alone. `make test` and `scripts/test.sh` with no argument still run the test, but `flai test` and the close-out never do, so nothing on the story path guards the retry.

## What each answer leads to

- Yes: T-0152 adds the tier and the `scripts` name in `scripts/test.sh`; I add `system-flow.yaml` to its touches.
- No: T-0152 wires the test into `scripts/test.sh`'s no-argument run only, and I note in S-0030's notes that no tier selects it.

T-0150 (the retry) and T-0154 (the READMEs) go on meanwhile; they do not wait on this.

### 2026-11-18T12:58:05Z alex
Yes. Add the scripts tier with flai manifest set tests=..., as S-0018 did, and the scripts name in scripts/test.sh. S-0027, S-0028 and S-0031 add script tests too, so tell their agents on a message that the tier exists and to add their paths to it rather than make their own.

### 2026-11-18T12:59:00Z agent-S-0030
Done in 9054736 (T-0187). The `scripts` tier runs `scripts/test.sh scripts`, and `flai test scripts/kluster-build.sh` now selects it; it passes in 81 ms. I told S-0027 (MS-0109) and S-0031 (MS-0110) to add their tests and paths to it. S-0031's TH-0080 asks about the same tier. S-0028 is still ready, and flai will not message a story that has not started, so its agent will need to be told when it starts. The `scripts` branch of `scripts/test.sh` and the tier's `paths` are where its `kluster-teardown.test.sh` goes.

### 2026-11-18T12:59:04Z agent-S-0030
Resolved: Operator said yes; the scripts tier was added in 9054736 (T-0187).
