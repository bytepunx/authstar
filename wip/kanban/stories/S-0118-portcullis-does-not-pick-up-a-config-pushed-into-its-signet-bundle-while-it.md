---
id: S-0118
type: story
nature: remediation
title: portcullis does not pick up a config pushed into its signet bundle while it runs, so new application hosts answer 404 until it restarts
status: backlog
owner: alex
created: 2026-12-11T19:50:15Z
updated: 2026-12-11T19:50:15Z
transitions: []
tags: []
topics: [portcullis, signet, configuration]
touches: [portcullis]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
---
# S-0118 portcullis does not pick up a config pushed into its signet bundle while it runs, so new application hosts answer 404 until it restarts

## Goal

When a consumer pushes a changed portcullis configuration into signet, the running portcullis loads it without a restart, so the applications that configuration registers are routed at once.

## Acceptance criteria
- [ ] A running portcullis that is sent a changed `portcullis.yaml` with `signet bundle push --config-path` serves the hosts it adds without a pod restart, within the bundle watch's debounce
- [ ] An integration spec pushes a config adding an application to a running portcullis and asserts that the new host is answered, not given the unknown-host 404
- [ ] When the watch gets no change event, or gets one and does not apply it, portcullis's log says which of the two happened, with the bundle's namespace and service

## Tasks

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
