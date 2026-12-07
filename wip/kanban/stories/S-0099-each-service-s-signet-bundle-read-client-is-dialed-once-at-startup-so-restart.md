---
id: S-0099
type: story
nature: improvement
title: Each service's signet bundle-read client is dialed once at startup, so restart coordination may fail once its workload SVID expires
status: backlog
owner: alex
created: 2026-12-07T01:31:37Z
updated: 2026-12-07T01:31:37Z
transitions: []
tags: []
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
---
# S-0099 Each service's signet bundle-read client is dialed once at startup, so restart coordination may fail once its workload SVID expires

## Goal

S-0091 makes the signet write clients dial per write, because a client holding the SVID it fetched at startup fails with "bad certificate" once that SVID expires (I-0077). The bundle-read client in each service's `server.ts` is dialed once at startup too, and `waitForRestart` polls on it every 10 s. Find out whether that channel fails after its SVID expires, and if it does, make it present a current SVID (TH-0153).

## Acceptance criteria
- [ ] a spec shows whether a service's bundle-read channel keeps working after the SVID it was dialed with expires
- [ ] where it does not, the bundle-read client presents a current SVID, and the spec passes

## Tasks

## Notes

Raised by the operator on TH-0153 from S-0091's planner's proposed addition.
