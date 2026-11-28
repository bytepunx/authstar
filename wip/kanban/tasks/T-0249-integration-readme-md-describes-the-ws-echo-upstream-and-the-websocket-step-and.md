---
id: T-0249
type: task
nature: feature
title: integration/README.md describes the ws-echo upstream and the WebSocket step, and the golden path passes in kluster
status: backlog
parent: S-0058
owner: bytepunx
created: 2026-11-28T04:48:03Z
updated: 2026-11-28T04:48:03Z
transitions: []
stream: S-0058
tags: [integration, docs]
touches: [integration/README.md]
after: [T-0248]
---
# T-0249 integration/README.md describes the ws-echo upstream and the WebSocket step, and the golden path passes in kluster

## Work

In `integration/README.md`, describe the `ws-echo` upstream (what it verifies, its `/stats`, why it runs from a ConfigMap) and the new golden-path step with what it proves, beside the other steps. Then run the story's kluster deploy and checks (`flai kluster deploy S-0058 --job`, then `flai checks run S-0058 --job`, or the MCP tools) and record the passing checks run in this task's Notes.

Waits for T-0248, the step it describes and runs.

## Done when

- `integration/README.md` names the upstream and the step
- A checks run of the golden path, with the step, passes in the story's kluster namespace
- `flai check --strict` and the markdown lint pass

## Notes
