---
id: T-0593
type: task
nature: improvement
title: I-0113 is closed, naming the merge drivers that settle two stories' sibling additions
status: done
parent: S-0141
owner: bytepunx
created: 2026-12-18T17:27:30Z
updated: 2026-12-18T19:47:32Z
transitions:
  - to: ready
    at: 2026-12-18T19:47:23Z
    by: agent-S-0141
  - to: in-progress
    at: 2026-12-18T19:47:23Z
    by: agent-S-0141
  - to: done
    at: 2026-12-18T19:47:32Z
    by: agent-S-0141
stream: S-0141
tags: [git]
touches: [design/issues/I-0113-acceptance-s-rebase-job-does-not-settle-two-stories-sibling-entries-added-at.md, design/issues/summary.md]
after: [T-0592]
usage:
  source: log
  seconds: 9
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 2
      output: 696
      cache_read: 192992
      cache_write: 2662
      cost: 0.0725
---
# T-0593 I-0113 is closed, naming the merge drivers that settle two stories' sibling additions

## Work

Close I-0113 with `flai issue close I-0113 --reason`, saying that `.gitattributes` gives the release-please files the `authstar-json` driver and the client documents the `authstar-sibling` driver, that `make install` configures them in the repository's git config, which flai's rebase jobs on the host share, and that `scripts/merge-drivers.test.sh` replays S-0131's and S-0132's additions through a rebase. Say too that the operator runs `make install`, or `scripts/install-merge-drivers.sh`, once in the main checkout for acceptance to use them. Never edit the issue file by hand: flai writes it and `design/issues/summary.md`.

It waits for T-0592, whose test is the evidence the reason names.

## Done when

- `flai issue list` shows I-0113 closed with that reason.
- `flai check --strict` is clean.

## Notes
