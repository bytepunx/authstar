---
id: S-0084
type: story
nature: improvement
title: chronicle and portcullis still exit their containers on a signet restart, so the kubelet can back off a second one within minutes
status: backlog
owner: bytepunx
created: 2026-12-05T20:09:33Z
updated: 2026-12-05T20:09:33Z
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
    time_lost_per_cycle: 5m
    by: flai
    at: 2026-12-05T20:09:33Z
---
# S-0084 chronicle and portcullis still exit their containers on a signet restart, so the kubelet can back off a second one within minutes

## Goal

This story remediates [I-0062](../../../design/issues/I-0062-chronicle-and-portcullis-still-exit-their-containers-on-a-signet-restart-so-the.md), "chronicle and portcullis still exit their containers on a signet restart, so the kubelet can back off a second one within minutes". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0062 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0062 is closed with `flai issue close I-0062 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0062. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-29T12:58:39Z, 6.3 days before this story; under one cycle counts as one).
