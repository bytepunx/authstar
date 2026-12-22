---
id: D-0066
title: "Web's Playwright e2e picks two free loopback ports per run in e2e/fixtures/urls.ts, in a synchronous child process, and never reuses a running server; vite preview runs with --strictPort"
kind: decision
sources: [S-0022, T-0115, I-0017]
topics: [testing, web, sveltekit]
paths: [web/e2e/fixtures/urls.ts, web/playwright.config.ts, web/TESTING.md]
date: 2026-11-21
status: compacted
absorbed_by: ""
asked_again: []
cited: []
---

# D-0066 Web's Playwright e2e picks two free loopback ports per run in e2e/fixtures/urls.ts, in a synchronous child process, and never reuses a running server; vite preview runs with --strictPort
