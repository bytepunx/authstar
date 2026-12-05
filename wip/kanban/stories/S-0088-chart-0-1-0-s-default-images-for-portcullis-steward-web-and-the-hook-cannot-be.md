---
id: S-0088
type: story
nature: remediation
title: Chart 0.1.0's default images for portcullis, steward, web, and the hook cannot be pulled from Docker Hub, so the published chart does not install
status: backlog
owner: bytepunx
created: 2026-12-05T20:09:35Z
updated: 2026-12-05T20:09:35Z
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
    at: 2026-12-05T20:09:35Z
---
# S-0088 Chart 0.1.0's default images for portcullis, steward, web, and the hook cannot be pulled from Docker Hub, so the published chart does not install

## Goal

This story remediates [I-0070](../../../design/issues/I-0070-chart-0-1-0-s-default-images-for-portcullis-steward-web-and-the-hook-cannot-be.md), "Chart 0.1.0's default images for portcullis, steward, web, and the hook cannot be pulled from Docker Hub, so the published chart does not install". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0070 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0070 is closed with `flai issue close I-0070 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0070. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-03T22:31:01Z, 1.9 days before this story; under one cycle counts as one).
