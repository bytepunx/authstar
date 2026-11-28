---
id: D-0081
title: "A synthetic Stripe event id is evt_ and 24 hex characters, as Stripe's are: keep's actor id map is consequent-postgres's character(42), which an id derived from a 66-character checkout session id overflows"
kind: decision
sources: [S-0007, T-0066]
topics: [integration, shell, billing, keep, testing, kluster]
paths: [integration/scripts/scenario-golden-path.sh, tower/TESTING.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0081 A synthetic Stripe event id is evt_ and 24 hex characters, as Stripe's are: keep's actor id map is consequent-postgres's character(42), which an id derived from a 66-character checkout session id overflows

A test or harness step that makes up a Stripe event for keep's webhook gives it an id shaped as Stripe's own: `evt_` and 24 characters, 28 in all. Keep records each event under an id in `consequent-postgres`'s id map, a `character(42)` column, and an id longer than 42 characters fails there with `value too long for type character(42)`. `tower/TESTING.md` documents the same ceiling for tower's actor ids.

S-0007's golden-path step 4c delivers `checkout.session.completed` and `customer.subscription.deleted` to keep through portcullis. Its first event ids were derived from the real checkout session id, which is 66 characters, and overflowed keep's id map on the cluster. S-0007's narrative records under Decisions: "The synthetic Stripe event ids overflowed keep's character(42) id map (66-character real session id), so they are now `evt_` plus 24 hex characters. None is a defect in web or keep: real Stripe event ids are 28 characters."

`integration/scripts/scenario-golden-path.sh` now derives each id as `evt_` and the first 24 hex characters of a SHA-256 of the event's kind and the session or subscription id, so one session's event always gets the same id. Herald met the same ceiling with its communication ids and hashes them to 40 hex characters (`integration/README.md`).

Source: S-0007 (`wip/archive/agents/S-0007.md` § Decisions), T-0066.
