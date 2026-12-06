---
id: T-0340
type: task
nature: improvement
title: The chart README, the install guide, and the overview say an upgrade keeps what tower wrote into portcullis's config
status: done
parent: S-0077
owner: bytepunx
created: 2026-12-04T22:52:35Z
updated: 2026-12-05T23:44:01Z
transitions:
  - to: ready
    at: 2026-12-05T23:42:21Z
    by: agent-S-0077
  - to: in-progress
    at: 2026-12-05T23:42:21Z
    by: agent-S-0077
  - to: done
    at: 2026-12-05T23:44:01Z
    by: agent-S-0077
stream: S-0077
tags: [hook]
touches: [chart/README.md, docs/operators/install.md, design/system/overview.md]
after: [T-0338]
usage:
  source: log
  seconds: 100
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 23
      output: 5334
      cache_read: 1679167
      cache_write: 24593
      cost: 0.6172
---
# T-0340 The chart README, the install guide, and the overview say an upgrade keeps what tower wrote into portcullis's config

## Work

Write what T-0338's ADR decides where readers meet the hook:

- `chart/README.md` § "Hook semantics (pre-install / pre-upgrade)": step 1 reads the config, merges the values into it by the ADR's rule, and puts it at the version it read, retrying on a conflict; say what an upgrade keeps and that it deletes no key.
- `docs/operators/install.md` § Upgrade and § "Declare the tenant in portcullis's configuration": drop the I-0071 warning and the advice to back signet up before an upgrade; say that an upgrade keeps the tenants, `_admin` applications, and key generations tower wrote, that values still win where they set a key, and that removing a tenant from the values does not remove it.
- `design/system/overview.md`: link the new ADR from the chart row beside ADR-0104.

It waits for T-0338, whose ADR it describes. It shares no file with T-0339, so the two run together.

## Done when

- The three documents describe the merge as the ADR decides, and `docs/operators/install.md` no longer warns of I-0071
- Each changed design and docs file's `updated` is today's date, and the markdown lint and `flai check --strict` pass

## Notes
