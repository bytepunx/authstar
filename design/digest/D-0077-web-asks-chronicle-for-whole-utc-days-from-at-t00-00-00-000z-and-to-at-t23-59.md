---
id: D-0077
title: "Web asks chronicle for whole UTC days, from at T00:00:00.000Z and to at T23:59:59.999Z, because chronicle's range is an inclusive BETWEEN on date-times and a bare to date leaves its own day out"
kind: decision
sources: [S-0012]
topics: [web, chronicle, analytics, sveltekit]
paths: [web/src/routes/(admin)/analytics/+page.server.ts, web/src/routes/(admin)/+page.server.ts, docs/users/index.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0077 Web asks chronicle for whole UTC days, from at T00:00:00.000Z and to at T23:59:59.999Z, because chronicle's range is an inclusive BETWEEN on date-times and a bare to date leaves its own day out

Chronicle's report range is an inclusive `BETWEEN` on date-times. A caller that sends a bare date as `to` gets that date at midnight, so the day it names is left out, and today's events with it.

S-0012 (accepted 2026-11-28) met this building web's Analytics screen. Its narrative's Decisions: "Analytics sends chronicle whole UTC days, from at 00:00:00.000Z and to at 23:59:59.999Z, because chronicle's range is an inclusive BETWEEN on date-times and a bare `to` date would leave its own day out, today's included."

`web/src/routes/(admin)/analytics/+page.server.ts` builds the range as `${from}T00:00:00.000Z` to `${to}T23:59:59.999Z`. `docs/users/index.md` tells users the dates are whole UTC days. Any other caller of chronicle's reports, such as a steward dashboard, should send its range the same way.

Source: S-0012 (`wip/archive/agents/S-0012.md` § Decisions).
