---
id: S-0139
type: story
nature: remediation
title: A TypeScript framework package answers 401 malformed, not 503, when a custom key provider throws the published core's AuthstarJwtError, because each package bundles its own copy of core
status: backlog
owner: bytepunx
created: 2026-12-17T03:26:57Z
updated: 2026-12-17T03:26:57Z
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
    at: 2026-12-17T03:26:57Z
---
# S-0139 A TypeScript framework package answers 401 malformed, not 503, when a custom key provider throws the published core's AuthstarJwtError, because each package bundles its own copy of core

## Goal

This story remediates [I-0111](../../../design/issues/I-0111-a-typescript-framework-package-answers-401-malformed-not-503-when-a-custom-key.md), "A TypeScript framework package answers 401 malformed, not 503, when a custom key provider throws the published core's AuthstarJwtError, because each package bundles its own copy of core". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0111 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0111 is closed with `flai issue close I-0111 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0111. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-16T09:27:43Z, 0.7 days before this story; under one cycle counts as one).
