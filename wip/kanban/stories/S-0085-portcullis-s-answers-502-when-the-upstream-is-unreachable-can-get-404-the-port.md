---
id: S-0085
type: story
nature: remediation
title: "portcullis's answers_502_when_the_upstream_is_unreachable can get 404: the port it frees can be taken by a parallel test's server"
status: backlog
owner: bytepunx
created: 2026-12-05T20:09:34Z
updated: 2026-12-05T20:09:34Z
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
    time_lost_per_cycle: 10m
    by: flai
    at: 2026-12-05T20:09:34Z
---
# S-0085 portcullis's answers_502_when_the_upstream_is_unreachable can get 404: the port it frees can be taken by a parallel test's server

## Goal

This story remediates [I-0065](../../../design/issues/I-0065-portcullis-s-answers-502-when-the-upstream-is-unreachable-can-get-404-the-port.md), "portcullis's answers_502_when_the_upstream_is_unreachable can get 404: the port it frees can be taken by a parallel test's server". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0065 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0065 is closed with `flai issue close I-0065 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0065. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-02T17:30:52Z, 3.1 days before this story; under one cycle counts as one).
