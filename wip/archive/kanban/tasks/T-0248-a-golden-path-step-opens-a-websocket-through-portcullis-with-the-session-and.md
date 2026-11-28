---
id: T-0248
type: task
nature: feature
title: A golden-path step opens a WebSocket through portcullis with the session, and shows the refused handshakes
status: done
parent: S-0058
owner: bytepunx
created: 2026-11-28T04:47:57Z
updated: 2026-11-28T22:51:57Z
transitions:
  - to: ready
    at: 2026-11-28T22:15:42Z
    by: agent-S-0058
  - to: in-progress
    at: 2026-11-28T22:15:42Z
    by: agent-S-0058
  - to: done
    at: 2026-11-28T22:51:57Z
    by: agent-S-0058
stream: S-0058
tags: [portcullis, integration]
touches: [integration/scripts/scenario-golden-path.sh, integration/scripts/ws-client.mjs, integration/scripts/ws-echo-upstream.mjs, scripts/harness-config.test.mjs]
after: [T-0245, T-0246, T-0247]
usage:
  source: log
  seconds: 2175
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 44
      output: 245
      cache_read: 3916419
      cache_write: 248032
      cost: 1.6061
---
# T-0248 A golden-path step opens a WebSocket through portcullis with the session, and shows the refused handshakes

## Work

Add a step to `integration/scripts/scenario-golden-path.sh`, after step 2's login, that runs a small client, `integration/scripts/ws-client.mjs` (Node 22's built-in `WebSocket`, or a raw-socket handshake if it cannot set `Cookie` and `Origin`), against `ws.acme.authstar.app` through portcullis. With step 2's session cookie and `Origin: https://acme.authstar.app` it receives the upstream's first frame and checks the `sub` in it, sends a message, and checks the echo. Then it tries a handshake with no cookie and one with `Origin: https://evil.example`, checks each is refused with no `101` (`401`, `403`), and reads `ws-echo`'s `/stats` to check that neither reached it. Each failure prints a `FAIL` line naming what was expected, as the other steps do.

Waits for T-0245 (the upstream), T-0246 (its deploy), and T-0247 (the application portcullis routes to it).

## Done when

- The step passes against a kluster namespace deployed from the story branch, with the run's output in the task's Notes
- The harness tier passes with `flai test` on the paths changed

## Notes
