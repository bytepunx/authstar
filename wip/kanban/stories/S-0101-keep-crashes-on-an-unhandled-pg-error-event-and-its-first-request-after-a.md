---
id: S-0101
type: story
nature: remediation
title: Keep crashes on an unhandled pg 'error' event, and its first request after a signet restart hangs on Postgres, so golden-path step 4c's plan mapping gets 500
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
cost_of_delay:
  inputs:
    time_lost_per_cycle: 20m
    by: flai
    at: 2026-12-07T04:40:05Z
---
# S-0101 Keep crashes on an unhandled pg 'error' event, and its first request after a signet restart hangs on Postgres, so golden-path step 4c's plan mapping gets 500

## Goal

This story remediates [I-0079](../../../design/issues/I-0079-keep-crashes-on-an-unhandled-pg-error-event-and-its-first-request-after-a.md), "Keep crashes on an unhandled pg 'error' event, and its first request after a signet restart hangs on Postgres, so golden-path step 4c's plan mapping gets 500". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0079 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0079 is closed with `flai issue close I-0079 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0079. time_lost_per_cycle 20m: 20m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-07T01:00:11Z, 0.2 days before this story; under one cycle counts as one).
