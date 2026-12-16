---
id: S-0138
type: story
nature: remediation
title: "@bytepunx/authstar-core's jwksKeyProvider accepts an http:// JWKS URL, which the client contract's HTTPS-only rule forbids"
status: backlog
owner: bytepunx
created: 2026-12-16T08:40:59Z
updated: 2026-12-16T08:40:59Z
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
    at: 2026-12-16T08:40:59Z
---
# S-0138 @bytepunx/authstar-core's jwksKeyProvider accepts an http:// JWKS URL, which the client contract's HTTPS-only rule forbids

## Goal

This story remediates [I-0110](../../../design/issues/I-0110-bytepunx-authstar-core-s-jwkskeyprovider-accepts-an-http-jwks-url-which-the.md), "@bytepunx/authstar-core's jwksKeyProvider accepts an http:// JWKS URL, which the client contract's HTTPS-only rule forbids". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0110 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0110 is closed with `flai issue close I-0110 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0110. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-16T07:06:53Z, 0.1 days before this story; under one cycle counts as one).
