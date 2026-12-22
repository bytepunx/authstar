---
id: S-0145
type: story
nature: feature
title: The rust client fails the CI build
status: backlog
parent: E-0008
owner: bytepunx
created: 2026-12-22T12:10:42Z
updated: 2026-12-22T12:10:42Z
transitions: []
tags: []
touches: [clients/rust]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
cost_of_delay:
  inputs:
    penalty_per_week: 0
    by: bytepunx
    at: 2026-12-22T12:10:42Z
---
# S-0145 The rust client fails the CI build

## Goal

See [the log of the failed build](https://github.com/bytepunx/authstar/actions/runs/51048327392/job/157613884593).

## Acceptance criteria
- [ ] Fix the error in the build
- [ ] Ensure that when the rust client has changes, a build and test run

## Tasks

## Notes
