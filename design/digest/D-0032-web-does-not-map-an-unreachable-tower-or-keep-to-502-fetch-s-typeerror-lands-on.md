---
id: D-0032
title: "web does not map an unreachable tower or keep to 502: fetch's TypeError lands on the root error page; mapping it means wrapping fetch in web/src/lib/server/clients"
kind: decision
sources: [S-0011]
topics: [web, sveltekit, code]
paths: [web/src/lib/server/upstream-error.ts, web/src/lib/server/clients/keep.ts, web/src/lib/server/clients, web/src/routes/+error.svelte]
date: 2026-11-09
status: compacted
absorbed_by: ""
asked_again: []
cited: []
---

# D-0032 web does not map an unreachable tower or keep to 502: fetch's TypeError lands on the root error page; mapping it means wrapping fetch in web/src/lib/server/clients
