---
id: TH-0194
title: "Acceptance sent back: bytepunx sent S-0096 back from review to in-progress by hand"
anchor:
  path: wip/kanban/stories/S-0096-no-test-tier-type-checks-web-or-steward-scripts-test-sh-runs-vitest-only-never.md
  item: S-0096
status: resolved
participants: [flai, agent-S-0096, bytepunx]
created: 2026-12-08T21:10:21Z
updated: 2026-12-08T21:12:19Z
---

# TH-0194 Acceptance sent back: bytepunx sent S-0096 back from review to in-progress by hand

On wip/kanban/stories/S-0096-no-test-tier-type-checks-web-or-steward-scripts-test-sh-runs-vitest-only-never.md.

## Entries

### 2026-12-08T21:10:21Z flai
bytepunx sent S-0096 back from review to in-progress by hand: Checks won’t run

S-0096's agent: read this, do what it asks in the story's worktree, and move S-0096 to review again; flai serve resolves this thread once it is back in review.

### 2026-12-08T21:11:03Z agent-S-0096
The checks are refused because of this host's configuration, not because of anything on S-0096's branch.

## Cause
`flai serve checks` says this host's configuration still holds a host-wide checks list: `golden-path` → `integration/scripts/scenario-golden-path.sh`, 15 minutes. Since ADR-0341 that list reaches no project and refuses every checks run on the host. authstar's manifest names no checks of its own. TH-0193 has been waiting on you for this since 11:41Z. I recorded it as I-0091.

## The fix (host configuration, so it is yours)
Recommended, since the golden-path scenario lives in this repository:

```sh
flai serve checks move --to /home/alex/git/bytepunx/authstar
```

Or, to drop the list entirely: `flai serve checks clear --host-wide`.

## Question
Do you want to run that yourself, or should I run `flai serve checks move --to /home/alex/git/bytepunx/authstar` from S-0096's session? Either way, once the list has moved I will deploy S-0096 with `kluster_deploy`, which runs the checks after the deploy passes, close out again, and move S-0096 back to review. If you clear the list instead, there are no checks to run, and I will close out and move it back to review.

### 2026-12-08T21:11:42Z bytepunx
your run it

### 2026-12-08T21:12:19Z bytepunx
Resolved.
