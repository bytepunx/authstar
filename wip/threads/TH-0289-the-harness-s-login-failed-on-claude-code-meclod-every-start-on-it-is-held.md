---
id: TH-0289
title: "The harness's login failed on claude-code meclod: every start on it is held until the login is renewed"
anchor:
  path: system-flow.yaml
status: resolved
participants: [flai serve]
created: 2026-12-20T12:18:03Z
updated: 2026-12-20T12:38:11Z
---

# TH-0289 The harness's login failed on claude-code meclod: every start on it is held until the login is renewed

On system-flow.yaml.

## Entries

### 2026-12-20T12:18:03Z flai serve
flai serve holds every start on `claude-code meclod`, in every project this host serves: a run on it ended on the harness's failed login (authentication_failed), and the hold was set at 2026-12-20T12:17:09Z by orchestrator's run started at 2026-12-20T12:17:06Z in /home/alex/git/bytepunx/system-flow.

Renew the harness's login on the host, such as with `claude /login` for Claude Code. flai serve lets one start through as a probe each time the hold's backoff passes, from 5 minutes doubling up to 60; the next probe after the login is renewed ends clean, clears the hold, and resolves this thread.

To lift the hold by hand, run `flai serve budget clear 'claude-code meclod'` in a shell on the host.

### 2026-12-20T12:38:11Z flai serve
Resolved: The login hold on `claude-code meclod` cleared outside this flai serve: by hand, with `flai serve budget clear`, or by a change of the harness's program, arguments, or login. Starts on it go again.
