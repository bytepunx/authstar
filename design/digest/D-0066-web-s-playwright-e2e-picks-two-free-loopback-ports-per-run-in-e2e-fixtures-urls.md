---
id: D-0066
title: "Web's Playwright e2e picks two free loopback ports per run in e2e/fixtures/urls.ts, in a synchronous child process, and never reuses a running server; vite preview runs with --strictPort"
kind: decision
sources: [S-0022, T-0115, I-0017]
topics: [testing, web, sveltekit]
paths: [web/e2e/fixtures/urls.ts, web/playwright.config.ts, web/TESTING.md]
date: 2026-11-21
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0066 Web's Playwright e2e picks two free loopback ports per run in e2e/fixtures/urls.ts, in a synchronous child process, and never reuses a running server; vite preview runs with --strictPort

Web's e2e used fixed ports, 4173 and 5175, so two runs from two worktrees would reach each other's servers once web's e2e joined the test tier (D-0065). S-0022's T-0115 made each run pick two free loopback ports, as S-0018 then did for steward (D-0053).

S-0022's narrative, under Decisions: "T-0115's sub-agent picked the ports inside `e2e/fixtures/urls.ts` with a synchronous child process, since hoisted ESM imports evaluate urls.ts before the config body; no fixed fallback, and vite preview gets `--strictPort` so a taken port fails loudly instead of moving." `WEB_E2E_BACKEND_PORT` and `WEB_E2E_ADMIN_PORT` choose the ports by hand, as `web/TESTING.md` says under its `e2e/` section.

S-0022 checked it with `flai test` while listeners held 4173 and 5175, and with two concurrent `npm run test:e2e` runs from two checkouts. A change to web's Playwright config keeps the ports in `urls.ts`, not in the config body, which ESM evaluates after its imports.

Source: S-0022, T-0115, I-0017.
