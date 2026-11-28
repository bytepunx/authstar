---
id: D-0078
title: SvelteKit's build refuses any export from +page.server.ts but its own, so web's helper exports there take a leading underscore, such as _activeUsersPeriod
kind: decision
sources: [S-0012]
topics: [web, sveltekit, testing]
paths: [web/src/routes/(admin)/+page.server.ts, design/tech/sveltekit.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0078 SvelteKit's build refuses any export from +page.server.ts but its own, so web's helper exports there take a leading underscore, such as _activeUsersPeriod

SvelteKit's build refuses an export from a `+page.server.ts` that is not one of its own, such as `load` or `actions`. A name with a leading underscore is the exception, so a helper or constant exported for a spec to import must start with one.

S-0012 (accepted 2026-11-28) met it on web's Overview. Its narrative's Decisions: "Overview's helper exports are named with a leading underscore (_activeUsersPeriod and the two constants), because SvelteKit's build refuses other exports from +page.server.ts. The e2e tier caught it."

`web/src/routes/(admin)/+page.server.ts` exports `_activeUsersPeriod`, `_ACTIVE_USERS_DAYS`, and `_RECENT_ACTIVITY_LIMIT`. The behaviour and component tiers do not build the app, so only the e2e tier, which runs `vite build`, finds a wrongly named export.

Source: S-0012 (`wip/archive/agents/S-0012.md` § Decisions).
