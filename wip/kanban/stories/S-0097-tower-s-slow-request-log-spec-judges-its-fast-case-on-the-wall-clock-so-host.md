---
id: S-0097
type: story
nature: remediation
title: tower's slow-request-log spec judges its fast case on the wall clock, so host load can make a /fast request slow
status: backlog
owner: alex
created: 2026-12-07T01:31:35Z
updated: 2026-12-07T01:31:35Z
transitions: []
tags: []
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
---
# S-0097 tower's slow-request-log spec judges its fast case on the wall clock, so host load can make a /fast request slow

## Goal

`tower/spec/behavior/slow-request-log.spec.ts` has the same 50 ms wall-clock fast case that I-0066 found in keep, so it can fail the same way under host load. Give tower the fix S-0086 gave keep: judge the fast case on vitest fake timers, with a case that reproduces the wall-clock failure (see TH-0149).

## Acceptance criteria
- [ ] tower's slow-request-log spec judges its fast case on a fake clock, with a case that busy-waits past the threshold in real time and is not logged as slow
- [ ] the tower tier passes

## Tasks

## Notes

Raised by the operator on TH-0149 from S-0086's planner's proposed addition.
