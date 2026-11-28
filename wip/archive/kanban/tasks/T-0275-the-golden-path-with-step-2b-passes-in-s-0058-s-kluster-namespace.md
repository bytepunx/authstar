---
id: T-0275
type: task
nature: feature
title: The golden path, with step 2b, passes in S-0058's kluster namespace
status: done
parent: S-0058
owner: alex
created: 2026-11-28T22:52:52Z
updated: 2026-11-28T23:35:15Z
transitions:
  - to: ready
    at: 2026-11-28T22:53:07Z
    by: agent-S-0058
  - to: in-progress
    at: 2026-11-28T22:53:07Z
    by: agent-S-0058
  - to: done
    at: 2026-11-28T23:35:15Z
    by: agent-S-0058
stream: S-0058
tags: []
after: [T-0249, T-0277]
usage:
  source: log
  seconds: 961
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 117
      output: 1442
      cache_read: 13782969
      cache_write: 35673
      cost: 5.3295
---
# T-0275 The golden path, with step 2b, passes in S-0058's kluster namespace

## Work

Deploy the story branch's head into S-0058's kluster namespace (`kluster_deploy`), then run the checks (`kluster_checks`), and record the passing checks run, with golden-path step 2b's lines, in this task's Notes. Waits for T-0249 so the namespace is deployed at a commit that holds every change, the README included: the deploy refuses an uncommitted worktree. It touches no file unless the run finds a defect, whose fix widens its touches.

## Done when

- A checks run of the golden path, with step 2b, passes in the story's kluster namespace
- Its step 2b lines, and the wsecho application in the deployed portcullis bundle after step 1's domain patch, are in this task's Notes

## Notes

- First deploy, at 9d0cc21 (job S-0058-deploy-20261128T225609Z), failed: `deployment/ws-echo` crash-looped with no log line. The ConfigMap mount made the script a symlink and its main-module check never matched, so it exited 0 at once. T-0277 fixed it.
- Deploy at de76728 (job S-0058-deploy-20261128T231340Z) passed. Checks run S-0058-checks-20261128T233155Z passed every step at de76728 (log `~/.flai/serve/checks/S-0058-20261128T233155Z.log`). Step 2b's lines:

```text
[16:33:34] step 2b: WebSocket through portcullis -> ws-echo, which verifies the internal JWT (S-0058)
[16:33:34] PASS: WebSocket through portcullis with the session and Origin https://acme.authstar.app: 101, and the echo of a message came back
[16:33:34] PASS: ws-echo sent its hello unprompted, with the sub of the internal JWT it verified (admin@example.com), the session's
[16:33:35] PASS: ws-echo counts the session's handshake as accepted (1 -> 2)
[16:33:35] PASS: portcullis refuses a WebSocket handshake with no session (HTTP 302, Location '/oauth2/select')
[16:33:35] PASS: portcullis refuses a WebSocket handshake from Origin https://evil.example, outside cors.origin (HTTP 403)
[16:33:35] PASS: ws-echo saw neither refused handshake (/stats {"accepted":2,"refused":0})
```

- The earlier checks run after the same deploy (log `S-0058-20261128T232022Z.log`) passed step 2b the same way, from `accepted` 0 to 1.
- The wsecho application survives step 1's domain patch: step 2b runs after step 1 has set acme's domain, and portcullis routed `ws.acme.authstar.app` to ws-echo with a 101. Had the patch dropped the application, the host would not resolve and the handshake would get no 101.
