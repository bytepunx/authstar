---
id: D-0080
title: "The golden path posts a SvelteKit form action with Accept: text/html, because curl's default Accept: */* makes SvelteKit answer the action as JSON 200 instead of the 303 a browser gets"
kind: decision
sources: [S-0007, T-0066]
topics: [integration, shell, web, sveltekit, kluster]
paths: [integration/scripts/scenario-golden-path.sh]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0080 The golden path posts a SvelteKit form action with Accept: text/html, because curl's default Accept: */* makes SvelteKit answer the action as JSON 200 instead of the 303 a browser gets

A harness step that drives one of web's SvelteKit form actions with curl must send the `Accept` header a browser sends. With curl's default `Accept: */*`, SvelteKit answered the action with a JSON action result and status 200, the answer its client-side form enhancement takes, and left out the 303 redirect the step checks for.

S-0007's golden-path step 4c posts the hosted upgrade page's choose-plan action and expects a 303 to Stripe Checkout. That failed on the cluster only, at its kluster checks. S-0007's narrative records it under Decisions as one of three golden-path faults "that only the cluster showed": "curl's `Accept: */*` made SvelteKit answer the action as JSON (200), not the 303 a browser gets, so the POST now sends `Accept: text/html`." `integration/scripts/scenario-golden-path.sh` now sends `Accept: text/html,application/xhtml+xml` on that POST.

The same narrative entry names a second fault of the same step. The `grep` that read the redirect's `Location` stopped the script silently under `pipefail` when no `Location` came back. So a step that parses a header out of a curl response should fail with a message when the header is missing, rather than leave `pipefail` to end the script.

Neither fault is a defect in web. The step also posts with `Origin: https://acme.authstar.app`, the origin a browser sends, so SvelteKit's CSRF check passes (`integration/README.md`).

Source: S-0007 (`wip/archive/agents/S-0007.md` § Decisions), T-0066.
