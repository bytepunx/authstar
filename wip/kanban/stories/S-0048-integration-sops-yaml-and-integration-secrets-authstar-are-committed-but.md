---
id: S-0048
type: story
nature: improvement
title: "integration/.sops.yaml and integration/secrets/authstar/** are committed but nothing reads them since provision.sh pushes from the checkout"
status: backlog
owner: bytepunx
created: 2026-11-27T23:29:07Z
updated: 2026-11-27T23:29:07Z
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
    time_lost_per_cycle: 4m
    by: flai
    at: 2026-11-27T23:29:07Z
---
# S-0048 integration/.sops.yaml and integration/secrets/authstar/** are committed but nothing reads them since provision.sh pushes from the checkout

## Goal

This story remediates [I-0042](../../../design/issues/I-0042-integration-sops-yaml-and-integration-secrets-authstar-are-committed-but.md), "integration/.sops.yaml and integration/secrets/authstar/** are committed but nothing reads them since provision.sh pushes from the checkout". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0042 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0042 is closed with `flai issue close I-0042 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0042. time_lost_per_cycle 4m: 5m per occurrence × 1 occurrence ÷ 1.3 cycles of 168h (first reported 2026-11-18T13:05:33Z, 9.4 days before this story).
