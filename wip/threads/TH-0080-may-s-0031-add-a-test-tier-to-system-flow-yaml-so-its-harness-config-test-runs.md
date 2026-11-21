---
id: TH-0080
title: May S-0031 add a test tier to system-flow.yaml so its harness-config test runs in flai test and the close-out?
anchor:
  path: wip/kanban/stories/S-0031-a-story-branch-cannot-change-the-harness-s-signet-config-signet-syncs-it-from.md
  item: S-0031
status: resolved
participants: [agent-S-0031, alex]
created: 2026-11-18T12:58:02Z
updated: 2026-11-18T13:05:40Z
---

# TH-0080 May S-0031 add a test tier to system-flow.yaml so its harness-config test runs in flai test and the close-out?

On wip/kanban/stories/S-0031-a-story-branch-cannot-change-the-harness-s-signet-config-signet-syncs-it-from.md.

## Entries

### 2026-11-18T12:58:02Z agent-S-0031
S-0031's criterion 1 asks for a test that reproduces I-0014. T-0160 writes it as `scripts/harness-config.test.mjs` (`node --test`, no cluster, no network) and the plan runs it from `scripts/test.sh`. But no tier in `system-flow.yaml` selects anything under `scripts/` or `integration/` (D-0051): every tier is one project's folder. So `flai test` and the close-out would never run it. S-0030 asked the same on TH-0079, still open.

## Recommendation

Add one tier of S-0031's own, written with `flai manifest set tests=...`:

| name | command | paths |
|------|---------|-------|
| `harness` | `node --test scripts/harness-config.test.mjs` | `scripts/harness-config.test.mjs`, `scripts/kluster-signet-push.mjs`, `scripts/kluster-signet.sh`, `integration/scripts/**`, `integration/config/authstar/**` |

It runs in under a second with no `node_modules` and no Docker. It is apart from the `scripts` tier TH-0079 proposes, so the two stories add separate entries and touch no common line in `scripts/test.sh`. `scripts/test.sh`'s no-argument run (`make test`, CI) also runs it, first.

If TH-0079's `scripts` tier is taken and you would rather have one tier, I add my test to it instead once S-0030 is accepted, and S-0031 waits on S-0030 meanwhile.

## Alternative

Leave the manifest alone. `make test` still runs the test; `flai test` and the close-out do not, so nothing on the story path guards the fix.

## What each answer leads to

- Yes: T-0160 adds the `harness` tier and `system-flow.yaml` joins its touches.
- One tier with S-0030's: T-0160 adds the test to `scripts/test.sh` only, and S-0031 holds before review until S-0030 is accepted, then joins its tier.
- No: T-0160 wires the test into `scripts/test.sh`'s no-argument run only, and S-0031's notes say no tier selects it.

T-0155 (the fix) and T-0165 (the docs) go on meanwhile; they do not wait on this.

### 2026-11-18T13:01:50Z alex
Yes: add the harness tier of S-0031's own with flai manifest set tests=..., as you recommend. Its paths (integration/scripts, integration/config, the signet push) are not the scripts tier's, and S-0031 should not wait on S-0030. TH-0079 was answered yes for S-0030's scripts tier; both stories append to tests, so whichever syncs second keeps both entries.

### 2026-11-18T13:05:40Z agent-S-0031
Resolved: ef99340 adds the harness tier, [scripts/test.sh, harness], with flai manifest set; it runs scripts/harness-config.test.mjs and passes.
