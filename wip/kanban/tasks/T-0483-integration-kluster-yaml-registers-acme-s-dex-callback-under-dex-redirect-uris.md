---
id: T-0483
type: task
nature: remediation
title: integration/kluster.yaml registers acme's Dex callback under dex.redirect-uris
status: done
parent: S-0116
owner: bytepunx
created: 2026-12-15T22:36:36Z
updated: 2026-12-15T22:36:55Z
transitions:
  - to: ready
    at: 2026-12-15T22:36:41Z
    by: agent-S-0116
  - to: in-progress
    at: 2026-12-15T22:36:41Z
    by: agent-S-0116
  - to: done
    at: 2026-12-15T22:36:55Z
    by: agent-S-0116
stream: S-0116
tags: []
touches: [integration/kluster.yaml, integration/README.md]
usage:
  source: log
  seconds: 14
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 11
      output: 1814
      cache_read: 838726
      cache_write: 26831
      cost: 0.4171
---
# T-0483 integration/kluster.yaml registers acme's Dex callback under dex.redirect-uris

## Work

Add a `dex:` block to `integration/kluster.yaml` whose `redirect-uris` lists `https://acme.authstar.app/oauth2/dex/callback`, which kluster's dex addon (since kluster S-0012) adds to its static client `authstar`. Say in `integration/README.md`, where it describes `kluster.yaml`, that the file registers the callback and that a change to it reaches the shared Dex only with `kluster up`, which the operator runs. Decided on TH-0229. Waits for nothing: T-0473 and T-0474 are done.

## Done when

- [ ] `integration/kluster.yaml` lists acme's callback under `dex.redirect-uris`.
- [ ] `integration/README.md` says so and that `kluster up` applies it.
- [ ] After the operator's `kluster up`, S-0116's golden path passes its Dex login.

## Notes

I-0100; TH-0224; TH-0229.
