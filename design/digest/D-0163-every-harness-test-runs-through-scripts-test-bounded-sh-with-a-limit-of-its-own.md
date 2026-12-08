---
id: D-0163
title: Every harness test runs through scripts/test-bounded.sh with a limit of its own, an environment variable set well above its measured run time, so a test that leaves a socket open fails its tier instead of holding flai test
kind: decision
sources: [S-0093, T-0392, T-0394, I-0058]
topics: [testing, shell, all]
paths: [scripts/test-bounded.sh, scripts/test-bounded.test.sh, scripts/test.sh, system-flow.yaml]
date: 2026-12-08
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0163 Every harness test runs through scripts/test-bounded.sh with a limit of its own, an environment variable set well above its measured run time, so a test that leaves a socket open fails its tier instead of holding flai test

Before S-0093, `flai test` had no time limit, so a harness test that left a socket open held the call until the MCP tool timed out (I-0058). S-0093 (accepted 2026-12-08) bounds every test of the harness tier with `scripts/test-bounded.sh`.

How the bound works, from S-0093's narrative (`wip/archive/agents/S-0093.md` § Decisions):

- T-0392: "the bound uses coreutils timeout -k 5 <limit>, which signals the command's whole process group so node --test's per-file children die and the caller's pipe closes; a ps-walking fallback runs where timeout is missing (TEST_BOUNDED_FALLBACK=1 forces it). set -m process groups were rejected: dash refuses job control without a tty."
- T-0392: "for node --test the bound adds --test-timeout at 75% of the limit (at least 1000 ms) unless given." A test awaiting a promise that never settles then fails by name. A file that leaves a server listening passes its tests but never exits, so only the outer bound stops it, with exit 124.

The limits, from T-0394: measured on this host over three runs each, `harness-config.test.mjs` 2.8-3.5 s, `golden-path-port-forward.test.sh` 12.2-12.8 s, `golden-path-admin-grants.test.sh` 2.0-5.5 s. "Defaults set well above: 60s, 120s, 60s (HARNESS_CONFIG_TEST_LIMIT, PORT_FORWARD_TEST_LIMIT, ADMIN_GRANTS_TEST_LIMIT), to leave room for host load." `golden-path-admin-grants.test.sh` is bounded too, "so every harness test is bounded alike".

So a story that adds a harness test runs it in `scripts/test.sh` through `scripts/test-bounded.sh`, with its own limit variable set well above its measured time, and adds the test's paths to the tier with `flai manifest set` (D-0139). S-0093 checked the bound with a throwaway socket-leaking test and a 10 s limit: `flai test` failed the harness tier in 11 s, naming the file and the limit.

Source: S-0093, T-0392, T-0394, I-0058 (its closing reason).
