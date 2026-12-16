---
id: TH-0217
title: flai serve could not promote main into the kluster's default namespace
anchor:
  path: system-flow.yaml
status: resolved
participants: [flai serve]
created: 2026-12-09T20:00:11Z
updated: 2026-12-16T00:03:28Z
---

# TH-0217 flai serve could not promote main into the kluster's default namespace

On system-flow.yaml.

## Entries

### 2026-12-09T20:00:11Z flai serve
flai serve's promotion of main into the default namespace `authstar` at 6cea732237a6f4f549a9c80089041d2aab5d15a3 failed at the deploy step, with exit code 1. Its log is `/home/alex/git/bytepunx/authstar/.flai-cache/kluster/logs/authstar/deploy.log`.

```text
the deploy step for the namespace authstar failed with exit code 1: exit status 1; read its log /home/alex/git/bytepunx/authstar/.flai-cache/kluster/logs/authstar/deploy.log, fix the cause, and run it again
```

The default namespace keeps what the failed promotion left, and flai serve moves nothing. The next acceptance promotes again, and flai kluster promote does from a shell; this thread is resolved once a promotion passes.

### 2026-12-16T00:03:28Z flai serve
Resolved: flai serve promoted main into the default namespace authstar at a8a1357998a8.
