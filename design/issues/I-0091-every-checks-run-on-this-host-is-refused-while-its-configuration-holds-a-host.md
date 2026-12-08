---
id: I-0091
title: Every checks run on this host is refused while its configuration holds a host-wide checks list, so a story in review cannot be checked
class: blocker
status: open
count: 1
cost: 15m
first_reported: 2026-12-08T21:10:51Z
last_reported: 2026-12-08T21:10:51Z
updated: 2026-12-08T21:10:51Z
---

# I-0091 Every checks run on this host is refused while its configuration holds a host-wide checks list, so a story in review cannot be checked

## Description
Every checks run on this host is refused while its configuration holds a host-wide checks list, so a story in review cannot be checked

## Instances

### 2026-12-08T21:10:51Z
Story: S-0096.
S-0096 was sent back from review with "Checks won't run" (TH-0194). `flai serve checks` reports that the host's configuration still holds a host-wide list (checks.commands: golden-path → integration/scripts/scenario-golden-path.sh; checks.timeout_minutes: 15), which since ADR-0341 reaches no project and refuses every checks run on the host. authstar's manifest names no checks of its own. The fix, `flai serve checks move --to /home/alex/git/bytepunx/authstar` (or `flai serve checks clear --host-wide`), changes host configuration, which TH-0193 left to the operator. Nothing on S-0096's branch can clear it.

## Remediation
