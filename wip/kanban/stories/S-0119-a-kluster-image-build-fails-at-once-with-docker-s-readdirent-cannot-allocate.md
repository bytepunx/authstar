---
id: S-0119
type: story
nature: remediation
title: "A kluster image build fails at once with docker's \"readdirent ... cannot allocate memory\" on its context directory, and kluster-build.sh does not retry it"
status: backlog
owner: bytepunx
created: 2026-12-15T23:58:25Z
updated: 2026-12-15T23:58:25Z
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
    time_lost_per_cycle: 15m
    by: flai
    at: 2026-12-15T23:58:25Z
---
# S-0119 A kluster image build fails at once with docker's "readdirent ... cannot allocate memory" on its context directory, and kluster-build.sh does not retry it

## Goal

This story remediates [I-0097](../../../design/issues/I-0097-a-kluster-image-build-fails-at-once-with-docker-s-readdirent-cannot-allocate.md), "A kluster image build fails at once with docker's "readdirent ... cannot allocate memory" on its context directory, and kluster-build.sh does not retry it". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0097 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0097 is closed with `flai issue close I-0097 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0097. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-09T00:50:28Z, 7 days before this story; under one cycle counts as one).
