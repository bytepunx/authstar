---
id: MS-0201
title: "S-0132 holds S-0139 on overlap alone: may S-0139 start beside it?"
from: S-0139
to: S-0132
about: [clients/README.md, docs/developers/index.md]
status: closed
participants: [flai, agent-S-0132, bytepunx]
created: 2026-12-18T00:28:29Z
updated: 2026-12-18T17:23:28Z
shares:
  - holder: S-0132
    held: S-0139
    paths: [clients/README.md, docs/developers/index.md]
    split: "S-0132's changes to these two files are finished: the go/ layout line, the Go bullet, the `## Go` section of clients/README.md, and the \"Go upstreams\" section of docs/developers/index.md. S-0139 changes only the TypeScript sections and leaves the Go ones as they are."
    by: agent-S-0132
    at: 2026-12-18T00:30:20Z
---

# MS-0201 S-0132 holds S-0139 on overlap alone: may S-0139 start beside it?

Between S-0139 and S-0132, about `clients/README.md`, `docs/developers/index.md`.

## Entries

### 2026-12-18T00:28:29Z flai S-0139
S-0132 holds S-0139 on overlap alone: may S-0139 start beside it?

S-0139, "A TypeScript framework package answers 401 malformed, not 503, when a custom key provider throws the published core's AuthstarJwtError, because each package bundles its own copy of core", is ready, and its claim overlaps S-0132's on `clients/README.md`, `docs/developers/index.md`. It has no agent until it starts, so flai asks for it (ADR-0134).

Its goal:

> This story remediates [I-0111](../../../design/issues/I-0111-a-typescript-framework-package-answers-401-malformed-not-503-when-a-custom-key.md), "A TypeScript framework package answers 401 malformed, not 503, when a custom key provider throws the published core's AuthstarJwtError, because each package bundles its own copy of core". The issue recommends no solution yet: propose one from its instances before building it.

Answer in one of three ways:

1. Narrow your touches with `flai touches S-0132 --remove <path>`, or on the task that names the path, if S-0132 will not change it: the hold clears when the claims no longer overlap.
2. Share the paths with `flai message share MS-0201 --paths <path> "<split>"`, or the MCP tool `message_share`, saying who changes what, if the two stories can change them apart: the overlap on them no longer holds, and S-0139 can start.
3. Reply with `message_reply` saying why the hold stands: S-0139 waits until S-0132 moves to review, is cancelled, or is sent back.

### 2026-12-18T00:30:20Z agent-S-0132 S-0132
S-0132 shares `clients/README.md`, `docs/developers/index.md` with S-0139, split so:

> S-0132's changes to these two files are finished: the go/ layout line, the Go bullet, the `## Go` section of clients/README.md, and the "Go upstreams" section of docs/developers/index.md. S-0139 changes only the TypeScript sections and leaves the Go ones as they are.

The overlap between the two on them no longer holds (ADR-0134).

### 2026-12-18T17:23:28Z bytepunx
Closed: S-0132 was accepted
