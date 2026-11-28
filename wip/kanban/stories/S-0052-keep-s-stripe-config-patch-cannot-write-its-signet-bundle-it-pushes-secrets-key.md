---
id: S-0052
type: story
nature: remediation
title: "Keep's stripe-config PATCH cannot write its signet bundle: it pushes secrets/<key>.yaml, which signet refuses for want of <namespace>/<service>/"
status: backlog
parent: E-0002
owner: alex
created: 2026-11-28T01:23:13Z
updated: 2026-11-28T01:23:13Z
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
    at: 2026-11-28T01:23:13Z
---
# S-0052 Keep's stripe-config PATCH cannot write its signet bundle: it pushes secrets/<key>.yaml, which signet refuses for want of <namespace>/<service>/

## Goal

This story remediates [I-0048](../../../design/issues/I-0048-keep-s-stripe-config-patch-cannot-write-its-signet-bundle-it-pushes-secrets-key.md), "Keep's stripe-config PATCH cannot write its signet bundle: it pushes secrets/<key>.yaml, which signet refuses for want of <namespace>/<service>/". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0048 describes no longer occurs, with a test that reproduces it where one fits
- [ ] Golden-path step 4c sets keep's Stripe test key through web's billing settings form (`/billing/stripe-config`) again, waits for keep's restart, and passes on a kluster namespace; `integration/scripts/lib-secrets.sh` no longer seeds keep's key from `STRIPE_LIVE_TEST_SECRET_KEY`
- [ ] I-0048 is closed with `flai issue close I-0048 --reason` saying what fixed it

## Tasks

## Notes

The operator confirmed on TH-0100 that this story is drafted now and planned ahead of the rest of the backlog: without it no tenant admin can set keep's Stripe key on a signet-backed install, which stands between E-0002 and loci as the first paying tenant. S-0007 seeds keep's key at deploy time in the meantime (TH-0100, answer A). The path fix is in `keep/src/lib/signet-stripe-config-store.ts`: tower's `signet-admin.ts` and `scripts/kluster-signet-push.mjs` write `secrets/<ns>/<svc>/<key>.yaml`. Check too whether a SyncBundle carrying one secret replaces the rest of keep's bundle.

Cost of delay inputs set by flai from I-0048. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T00:17:57Z, 0 days before this story; under one cycle counts as one).
