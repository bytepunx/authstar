---
id: S-0102
type: story
nature: remediation
title: "Herald's PATCH communications route is gated by communications:read, so a read grant can change a communication"
status: backlog
owner: alex
created: 2026-12-07T04:40:05Z
updated: 2026-12-07T04:40:05Z
transitions: []
tags: []
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
---
# S-0102 Herald's PATCH communications route is gated by communications:read, so a read grant can change a communication

## Goal

S-0098's planner noticed that `herald/src/routes/communications.ts` (about line 178) gates its `PATCH` route with `communications:read`, so a token holding only a read grant can change a communication (TH-0176). Gate the write route with the write grant the rest of herald's write routes use, or record why the read grant is intended.

## Acceptance criteria
- [ ] herald's PATCH communications route answers 403 to a token holding only `communications:read`, with a behavior spec, or the story records why the read grant is intended
- [ ] the herald tier passes

## Tasks

## Notes

Raised by the operator on TH-0176.
