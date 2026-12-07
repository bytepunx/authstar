---
id: TH-0179
title: flai serve could not promote main into the kluster's default namespace
anchor:
  path: system-flow.yaml
status: resolved
participants: [flai serve]
created: 2026-12-07T20:10:19Z
updated: 2026-12-07T21:59:05Z
---

# TH-0179 flai serve could not promote main into the kluster's default namespace

On system-flow.yaml.

## Entries

### 2026-12-07T20:10:19Z flai serve
flai serve's promotion of main into the default namespace `authstar` at f835c50abb3482ad5051303f12b7a087dd7fcbda failed at the build-web step, with exit code 1. Its log is `/home/alex/git/bytepunx/authstar/.flai-cache/kluster/logs/authstar/build-web.log`.

```text
the build-web step for the namespace authstar failed with exit code 1: exit status 1; read its log /home/alex/git/bytepunx/authstar/.flai-cache/kluster/logs/authstar/build-web.log, fix the cause, and run it again
```

The default namespace keeps what the failed promotion left, and flai serve moves nothing. The next acceptance promotes again, and flai kluster promote does from a shell; this thread is resolved once a promotion passes.

### 2026-12-07T21:59:05Z flai serve
Resolved: flai serve promoted main into the default namespace authstar at 0afe50526b55.
