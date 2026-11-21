---
id: D-0064
title: "A behavior test that compares actor states before and after an event compares only the fields the event can change: whole actor states carry read-time metadata that differs between two fetches"
kind: decision
sources: [S-0014, T-0058]
topics: [testing, tower, node, code]
paths: [tower/spec/behavior/entitlement-consumer.spec.ts, tower/TESTING.md]
date: 2026-11-21
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0064 A behavior test that compares actor states before and after an event compares only the fields the event can change: whole actor states carry read-time metadata that differs between two fetches

S-0014's T-0058 tested that tower's entitlement consumer leaves state unchanged on a malformed-scope event. Its narrative's Decisions: "T-0058's malformed-scope behavior tests compare only the fields an entitlement event can change (the account's grantedRoles, the organization's grantedRoles and seatLimit), not whole actor states, which carry read-time metadata that differs between two fetches."

The spec says the same in its comment on the `malformed scope (ADR-0109)` block in `tower/spec/behavior/entitlement-consumer.spec.ts`: "Only the fields an entitlement event can change: whole actor states carry read-time metadata that differs between two fetches."

A test that asserts an actor did not change, in tower or in another consequent-backed service, should compare the fields the command or event could change, not the whole fetched state, or it fails on metadata alone.

Source: S-0014 (`wip/archive/agents/S-0014.md` § Decisions), T-0058.
