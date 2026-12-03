---
id: S-0078
type: story
nature: remediation
title: Tower hard-codes the _admin application's upstream as web.authstar-platform, so a release in any other namespace gets an admin console that points at no service
status: backlog
owner: bytepunx
created: 2026-12-03T23:27:37Z
updated: 2026-12-03T23:27:37Z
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
    at: 2026-12-03T23:27:37Z
---
# S-0078 Tower hard-codes the _admin application's upstream as web.authstar-platform, so a release in any other namespace gets an admin console that points at no service

## Goal

This story remediates [I-0073](../../../design/issues/I-0073-tower-hard-codes-the-admin-application-s-upstream-as-web-authstar-platform-so-a.md), "Tower hard-codes the _admin application's upstream as web.authstar-platform, so a release in any other namespace gets an admin console that points at no service". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0073 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0073 is closed with `flai issue close I-0073 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0073. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-03T22:35:55Z, 0 days before this story; under one cycle counts as one).
