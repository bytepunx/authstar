---
id: S-0093
type: story
nature: improvement
title: flai test has no time limit, so a harness test that leaves a socket open holds the call until the MCP tool times out
status: backlog
owner: bytepunx
created: 2026-12-05T23:39:35Z
updated: 2026-12-05T23:39:35Z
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
    time_lost_per_cycle: 30m
    by: flai
    at: 2026-12-05T23:39:35Z
---
# S-0093 flai test has no time limit, so a harness test that leaves a socket open holds the call until the MCP tool times out

## Goal

This story remediates [I-0058](../../../design/issues/I-0058-flai-test-has-no-time-limit-so-a-harness-test-that-leaves-a-socket-open-holds.md), "flai test has no time limit, so a harness test that leaves a socket open holds the call until the MCP tool times out". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0058 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0058 is closed with `flai issue close I-0058 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0058. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T22:53:19Z, 7 days before this story).
