---
id: S-0100
type: story
nature: improvement
title: chronicle's and keep's RabbitMQ integration specs connect at once, as herald's did before S-0087
status: backlog
owner: alex
created: 2026-12-07T01:31:37Z
updated: 2026-12-07T01:31:37Z
transitions: []
tags: []
after: [S-0087]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
---
# S-0100 chronicle's and keep's RabbitMQ integration specs connect at once, as herald's did before S-0087

## Goal

S-0087 makes herald's RabbitMQ integration spec wait until the broker accepts a handshake before it uses the broker (I-0067). chronicle's and keep's RabbitMQ specs use the same connect-at-once pattern (TH-0152), so they can fail the same way. Apply the cause S-0087 confirms and the fix it builds to both.

## Acceptance criteria
- [ ] chronicle's and keep's RabbitMQ integration specs wait as herald's does after S-0087, with the reproduction S-0087 used where it fits
- [ ] the chronicle and keep tiers pass

## Tasks

## Notes

Raised by the operator on TH-0152. Waits for S-0087, whose T-0362 confirms the cause.
