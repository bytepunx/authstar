---
id: T-0450
type: task
nature: remediation
title: Close I-0004 naming flai accept's landing and the new check
status: backlog
parent: S-0108
owner: bytepunx
created: 2026-12-09T00:17:50Z
updated: 2026-12-09T00:17:50Z
transitions: []
stream: S-0108
tags: [docs]
touches: [design/issues/I-0004-accepted-stories-code-does-not-reach-main-s-0002-and-s-0004-were-archived-but.md, design/issues/summary.md]
after: [T-0448]
---
# T-0450 Close I-0004 naming flai accept's landing and the new check

## Work

Waits for T-0448, because the reason names the check as running in the `scripts` tier.

Run `flai issue close I-0004 --reason "<reason>"`. The reason says:

- the cause was an acceptance that moved the item without landing the branch (S-0002's `e34a1c33`);
- `flai accept` now rebases the branch and fast-forwards main to it, as S-0006's `1a44ac70` and every acceptance since show;
- `5263a886` and `af55c04e` merged `story/S-0002` and `story/S-0004` on 2026-11-06;
- `scripts/check-accepted-landed.sh`, run by `scripts/test.sh` and tested by `scripts/check-accepted-landed.test.sh`, fails when a done story's branch holds work main lacks.

Let flai regenerate `design/issues/summary.md`; edit neither file by hand.

## Done when

- `flai issue show I-0004` gives status closed with that reason.
- `design/issues/summary.md` no longer lists I-0004.
- S-0108's criteria 1 and 2 are ticked with `flai criteria tick`.

## Notes
