---
id: I-0046
title: Tower crashes on an unhandled pg 'error' event when the shared Postgres drops its connection, so a golden-path login gets 500
class: defect
status: open
count: 1
cost: 25m
first_reported: 2026-11-18T13:28:57Z
last_reported: 2026-11-18T13:28:57Z
updated: 2026-11-27T23:29:07Z
---

# I-0046 Tower crashes on an unhandled pg 'error' event when the shared Postgres drops its connection, so a golden-path login gets 500

## Description
Tower crashes on an unhandled pg 'error' event when the shared Postgres drops its connection, so a golden-path login gets 500

## Instances

### 2026-11-18T13:28:57Z
Story: S-0031.
flai serve's checks of S-0031 at 7cd8c52 (13:14:44Z) failed at golden-path step 2: "FAIL: login step 6 (portcullis callback, HTTP/1.1 500)". S-0031 changes no service. In s-0031, tower's signet-coordinated restart after tenant provisioning ran cleanly (13:15:14 to 13:15:22). Its first POST /identities/resolve from portcullis then arrived at 13:16:08 and was never answered; portcullis logged "identity resolution failed: error sending request" at 13:16:13. At 13:17:37 tower died with "Error: Connection terminated unexpectedly" from pg/lib/client.js, "Unhandled 'error' event", exit 1, and Kubernetes restarted it. No bundle change came between: the second restart was this crash. The flai-agent account cannot read the shared Postgres pod, so why the server dropped the connection is unknown; other namespaces' database work (S-0028's live teardown, S-0027/S-0028 deploys) ran around then. A redeploy at the same head passed the golden path 11/0 at 13:28:44Z. Two defects: tower's first query hangs about 90 s on a dead connection, and tower exits on a pg Client 'error' event instead of handling it (logging.md: a recoverable error should not exit).

## Remediation

Story S-0049 remediates this issue, created from it at 2026-11-27T23:29:07Z.
