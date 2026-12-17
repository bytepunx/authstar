---
id: S-0118
type: story
nature: remediation
title: portcullis does not pick up a config pushed into its signet bundle while it runs, so new application hosts answer 404 until it restarts
status: done
owner: alex
created: 2026-12-11T19:50:15Z
updated: 2026-12-17T13:05:47Z
transitions:
  - to: ready
    at: 2026-12-16T02:49:45Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-17T09:10:27Z
    by: agent-S-0118
  - to: review
    at: 2026-12-17T12:49:26Z
    by: agent-S-0118
  - to: done
    at: 2026-12-17T13:05:47Z
    by: bytepunx
tags: [portcullis]
topics: [portcullis, signet, configuration, integration]
touches: [portcullis, portcullis/crates/authstar-config/src/client.rs, portcullis/crates/authstar-proxy/src/main.rs, portcullis/crates/authstar-config/Cargo.toml, portcullis/Cargo.lock, portcullis/TESTING.md, integration/scripts/scenario-golden-path.sh, integration/scripts/lib.sh, integration/README.md, docs/operators/install.md, design/system/overview.md, design/tech/tech-stack.md, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md, design/issues/I-0112-flai-check-finds-manifest-roles-outside-the-story-at-close-out.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 13163
  priced_by: harness
  empty_wakes: 1
  turns:
    - day: 2026-12-17
      ceremony: 7
      empty_wakes: 1
      hand_edits: 2
      work: 130
  subagents:
    - type: fork
      runs: 4
      calls: 105
      cost: 7.0482
      last: 2026-12-17T10:02:15Z
  models:
    - model: claude-opus-5-5
      input: 518
      output: 143102
      cache_read: 54465448
      cache_write: 640228
      cost: 17.8791
  strategic:
    - kind: planner
      seconds: 434
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 92
          output: 32936
          cache_read: 6169289
          cache_write: 167934
          cost: 3.2364
    - kind: orchestrator
      seconds: 70
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 22
          output: 194
          cache_read: 519410
          cache_write: 149068
          cost: 0.7196
cost_of_delay:
  inputs:
    time_lost_per_cycle: 20m
    by: orchestrator
    at: 2026-12-16T02:46:01Z
  value: 50
  by: planner-S-0118
  at: 2026-12-16T02:47:19Z
forecast:
  duration: 2h
  delivery: 2026-12-18T00:38:00Z
  basis: "Its own forecast of 2h; 1st in the pull order with an in-progress limit of 2, behind S-0111 and S-0112."
  by: flai
  at: 2026-12-17T08:24:51Z
---
# S-0118 portcullis does not pick up a config pushed into its signet bundle while it runs, so new application hosts answer 404 until it restarts

## Goal

When a consumer pushes a changed portcullis configuration into signet, the running portcullis loads it without a restart, so the applications that configuration registers are routed at once.

## Acceptance criteria
- [x] A running portcullis that is sent a changed `portcullis.yaml` with `signet bundle push --config-path` serves the hosts it adds without a pod restart, within the bundle watch's debounce
- [x] An integration spec pushes a config adding an application to a running portcullis and asserts that the new host is answered, not given the unknown-host 404
- [x] When the watch gets no change event, or gets one and does not apply it, portcullis's log says which of the two happened, with the bundle's namespace and service

## Tasks
- T-0493 portcullis logs each stage of its bundle watch with the namespace and service, so its log tells a push it never saw from one it saw and did not apply
- T-0494 The golden path pushes a portcullis.yaml that adds an application with signet bundle push --config-path, and asserts the running portcullis routes the new host
- T-0495 portcullis acts on a config pushed into its bundle while it runs, whatever kept its watch from seeing or applying BroadKeep's push
- T-0496 The operators guide and the overview say how portcullis picks up a pushed config, and which log lines show a push it missed

## Notes

Reported from BroadKeep (`virago/broadkeep`, I-0012, S-0003, TH-0026), filed here following that project's rule that a change it needs in a sibling tool becomes a story in that tool's project.

What happened, 2026-12-11, on BroadKeep's local cluster (authstar as kluster v1.4.0 seeds it, signet CLI v0.12.0 or newer):

- BroadKeep's `make up` ran `signet bundle push <bundle> --secrets-path secrets/ --config-path config/`. The config included `authstar/portcullis.yaml`, which registers the `broadkeep` and `broadkeep-admin` applications.
- portcullis had been running for 74 minutes with no restarts. A direct request with `Host: broadkeep.acme.authstar.app` got `404 {"error":"not found"}`, portcullis's unknown-host answer.
- After a restart of the portcullis deployment, the same host was routed and BroadKeep's smoke test passed.

portcullis is meant to pick up the change itself: `crates/authstar-config/src/client.rs` watches the service bundle (`WatchServiceBundle`), debounces, and then restarts. So either the watch never saw BroadKeep's push (a different namespace or service, a stream that ended and wasn't reopened, or the event type being filtered out), or it saw the push and didn't reload. The first step is to find out which.

BroadKeep's workaround, to be removed once this ships: `scripts/up.sh` stamps the portcullis deployment's pod template with the sha256 of the committed `portcullis.yaml`, so a changed config forces one rollout (BroadKeep T-0080). BroadKeep's S-0011 carries the same restart in its kluster deploy and teardown (T-0258).

A likely first suspect: S-0099 (in progress) found that the TypeScript services' bundle-read clients are dialed once at startup and may fail after their workload SVID expires (I-0077, TH-0153). portcullis's watch in `authstar-config` may have the same flaw. It had been running for 74 minutes when the push was missed, long enough for its first SVID to have expired. S-0099 doesn't cover portcullis, so check this first.

Tell BroadKeep's operator which release carries the fix, so BroadKeep can drop the workaround and close I-0012.

### Planning

What the code shows before any run:

- `client.rs` already reopens a watch stream that ends or breaks, with backoff from 1 s to 30 s, and logs each end, the change notice, and the wait for the lock (I-0061). It logs nothing when a stream opens. It drops an event that is not `EVENT_TYPE_CHANGED` without a line. A stream that stays open but delivers nothing is never reopened.
- S-0099, now done, left portcullis out: the Rust `signet-client` 0.7.2's `dial_workload` backs its channel with a renewing `spiffe::X509Source` (`design/system/overview.md`, Service identity row). That is read from the crate's code, not tested past an SVID's expiry. T-0495 tests it first.
- The golden path checks portcullis's restart only after tower's `SyncBundle` writes, minutes after start (steps 1 and 6b). It never pushes with the signet CLI.

Tasks and layers:

| Layer | Task | Waits for | Why |
|-------|------|-----------|-----|
| 1 | T-0493 watch log lines | none | Criterion 3, needed to read the diagnosis |
| 1 | T-0494 golden-path push step | none | Criterion 2, reproduces the report; shares no file with T-0493 |
| 2 | T-0495 cause and fix | T-0493, T-0494 | Reads their lines and their run; shares `client.rs`, `main.rs`, and `TESTING.md` with T-0493 |
| 3 | T-0496 operators guide and overview | T-0495 | Describes what T-0495 found |

Touches:

| Touch | Source | Why |
|-------|--------|-----|
| `portcullis` | declared | Kept as the operator declared it. It is a folder touch, kept because the fix may need a file under `portcullis/` that no task can name until T-0495 finds the cause, such as a new module beside `client.rs`. |
| `portcullis/crates/authstar-config/src/client.rs` | design (Notes) | The bundle watch, its log lines, and its unit tests |
| `portcullis/crates/authstar-proxy/src/main.rs` | layout | Where the restart wait runs and its failure is logged |
| `portcullis/crates/authstar-config/Cargo.toml`, `portcullis/Cargo.lock` | layout | Only if a newer `signet-client` carries the fix |
| `portcullis/TESTING.md` | layout | Where portcullis records its signet findings (I-0061) |
| `integration/scripts/scenario-golden-path.sh`, `integration/scripts/lib.sh`, `integration/README.md` | criterion 2 | The integration spec is a golden-path step, run by `kluster_checks` |
| `docs/operators/install.md` | layout | Its passage on portcullis's restart log lines |
| `design/system/overview.md` | design | Its Service identity row says portcullis's channel renews its SVID |

`flai touches suggest S-0118`, from the declared `portcullis` touch, listed `design/tech/tech-stack.md` (10%), old design stories under `design/stories/proxy/` (3–7%), `docs/contributors/index.md` (3%), and `keep/TESTING.md` (3%). All were left out: the fix adds no dependency to the tech stack unless `signet-client` moves, and none of the others bear on the bundle watch. No `after`: S-0118 reads nothing that an open story writes.

Figures:

- Forecast: 2h, delivery 2026-12-16T10:49:00Z. `flai forecast` gave 10m: 140 s per unit of size over 49 done remediation stories, at size 4, with the one declared touch. Raised to 2h because the cause is unknown until it is diagnosed in a cluster, and the story needs at least two `kluster_deploy` and `kluster_checks` rounds, one before the fix and one after. The delivery is flai's, moved by the 1h50m added.
- Cost of delay: 50 USD a week, as `flai cod` works it out from the input set on TH-0237, `time_lost_per_cycle: 20m`: 20m lost per 168h cycle at 150 USD an hour, one cycle a week. It stands unadjusted: BroadKeep has a workaround, so the time lost is the rollout it forces and the hand restarts other consumers need, not lost revenue.

### Findings

Runs in namespace `s-0118`:

| When | Commit | What it showed |
|------|--------|----------------|
| Checks run of 2026-12-17T09:31:50Z, fresh namespace | 30dcba4, before the fix | Step 6c passed: the push applied, portcullis restarted in its container 6 s into the wait, Ready at 7 s, 302 on the new host. The push alone, on a portcullis a few minutes old, does not trigger the fault. |
| 09:33Z to 10:36Z, the same namespace | 30dcba4 | portcullis logged no watch end and no reopen in 65 minutes. |
| Checks run of 2026-12-17T11:10:01Z, fresh namespace | cd18e24, the fix | 37 passed, 0 failed, 0 skipped. Step 6c restarted portcullis 5 s into the wait, Ready at 6 s, 302 on the new host, pod `RESTARTS` 0. The fetched revision equals the watch's opening revision, so no restart loop. |
| 11:11Z to 12:23Z, the same namespace | cd18e24 | No watch end and no reopen in 72 minutes. |

Cause fixed (T-0495, `portcullis/TESTING.md`): portcullis's own watch composition (D-0156) dropped the revision signet sends when a watch opens, so the catch-up signet gave its own clients in its S-0074 (signet ADR-0006, I-0048) never reached portcullis. A change made while the watch was closed, or between portcullis's fetch and its first open (signet I-0052), was lost until the next restart. signet's server ends every workload connection at the client SVID's expiry (signet ADR-0004), which makes such a window once per SVID lifetime. The unit tests that reproduce it failed before the fix. signet-client moved to 0.7.6, which also ends a connection from the client side one second before either certificate expires (signet ADR-0009).

Not reproduced here: BroadKeep's miss at 74 minutes. In this cluster neither build's watch ended within 72 minutes, so its SVIDs outlive that. The shared cluster's SPIRE TTL cannot be read from the agent's namespace, and the agent's guard keeps the namespace's operator token out of a trigger it could send by hand. If BroadKeep's cluster issues SVIDs for an hour, its watch reconnected at about 60 minutes. A push that landed while that watch was closed, or a connection the old client never saw cut, would give what BroadKeep saw; the fix covers both, but neither is shown to be what happened there. Ask BroadKeep to drop its rollout stamp on the release that carries this, and to read the watch lines `docs/operators/install.md` lists if a push is missed again.
