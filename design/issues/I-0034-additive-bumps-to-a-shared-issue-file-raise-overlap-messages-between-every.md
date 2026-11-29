---
id: I-0034
title: Additive bumps to a shared issue file raise overlap messages between every story that bumped it, each waking the other story's agent
class: efficiency
status: closed
count: 3
cost: 7m
first_reported: 2026-11-14T18:00:38Z
last_reported: 2026-11-15T07:19:02Z
updated: 2026-11-29T08:09:27Z
---

# I-0034 Additive bumps to a shared issue file raise overlap messages between every story that bumped it, each waking the other story's agent

## Description
Additive bumps to a shared issue file raise overlap messages between every story that bumped it, each waking the other story's agent

## Instances

### 2026-11-14T18:00:38Z
Story: S-0014.
S-0014 bumped I-0010 once, and its close-out recorded one I-0019 instance. Since then flai has woken S-0014's agent for overlap messages from S-0021 (MS-0054, twice), S-0022 (MS-0066, twice), and S-0023 (MS-0071, twice). Each message asked which story changes I-0010 or I-0019 first, and S-0014 held two ready stories, S-0007 and S-0010, on I-0010 until it shared the path (MS-0055, MS-0056). Every answer is the same: each story adds its own instance, and whichever lands second keeps both. A bump only adds an instance and raises a count, which merges by keeping both sides. Each wake-up costs a session start, inbox reads, and a reply. Treating `design/issues/I-*.md` like the generated `summary.md`, as additive and outside claims or in `claims.shared`, would remove these messages (see I-0020 and I-0022 on S-0008's and S-0007's branches, which cover `summary.md`).

### 2026-11-15T06:19:29Z
Story: S-0014.
S-0018's close-out bumped I-0019, and flai woke S-0014's agent on MS-0080, though S-0018 had already settled the conversation itself ("No reply needed"). S-0014 was woken to read a settled message about an additive bump.

### 2026-11-15T07:19:02Z
Story: S-0014.
S-0024's claim grew to I-0010, and flai woke S-0014's agent on MS-0086 to agree who changes the file first. The answer was the same as on MS-0054, MS-0066, MS-0071, and MS-0080: S-0014's one bump is committed, and whichever story lands second keeps both sides' instances. That makes seven wake-ups for S-0014 on additive issue bumps since 2026-11-14, while it waits on TH-0063.

## Remediation

Story S-0041 remediates this issue, created from it at 2026-11-21T17:32:44Z.
Closed 2026-11-29T08:09:27Z: Transferred to the system-flow project on 2026-11-29 as its I-0432, with draft story S-0863, carrying this issue's instances. The defect is in flai, so it is fixed there, not here. Until then, flai shared add design/issues stops the overlap in this project.
