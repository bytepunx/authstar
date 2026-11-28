---
id: S-0060
type: story
nature: remediation
title: Tower's redeemInvite accepts the invite before it grants its roles and permissions, so a failed grant loses the first admin's permissions for good
status: backlog
owner: alex
created: 2026-11-28T22:01:16Z
updated: 2026-11-28T22:01:16Z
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
    at: 2026-11-28T22:01:16Z
---
# S-0060 Tower's redeemInvite accepts the invite before it grants its roles and permissions, so a failed grant loses the first admin's permissions for good

## Goal

This story remediates [I-0054](../../../design/issues/I-0054-tower-s-redeeminvite-accepts-the-invite-before-it-grants-its-roles-and.md), "Tower's redeemInvite accepts the invite before it grants its roles and permissions, so a failed grant loses the first admin's permissions for good". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0054 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0054 is closed with `flai issue close I-0054 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0054. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T05:20:22Z, 0.7 days before this story; under one cycle counts as one).
