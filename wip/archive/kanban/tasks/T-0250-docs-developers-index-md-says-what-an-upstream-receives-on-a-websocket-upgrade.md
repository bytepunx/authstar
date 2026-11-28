---
id: T-0250
type: task
nature: feature
title: docs/developers/index.md says what an upstream receives on a WebSocket upgrade and what it must do, linked from docs/README.md and clients/README.md
status: done
parent: S-0059
owner: bytepunx
created: 2026-11-28T04:48:08Z
updated: 2026-11-28T23:02:01Z
transitions:
  - to: ready
    at: 2026-11-28T22:56:58Z
    by: agent-S-0059
  - to: in-progress
    at: 2026-11-28T22:56:58Z
    by: agent-S-0059
  - to: done
    at: 2026-11-28T23:02:01Z
    by: agent-S-0059
stream: S-0059
tags: [docs]
touches: [docs/developers/index.md, docs/README.md, clients/README.md]
usage:
  source: log
  seconds: 303
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 39
      output: 7027
      cache_read: 2356686
      cache_write: 47018
      cost: 0.9292
---
# T-0250 docs/developers/index.md says what an upstream receives on a WebSocket upgrade and what it must do, linked from docs/README.md and clients/README.md

## Work

Write `docs/developers/index.md`, with front matter, for developers of an application behind portcullis. Its WebSocket section says what the upstream receives on an upgrade (the kept handshake headers, the internal JWT as `Authorization: Bearer` with its 60-second life, the `X-Forwarded-*` headers, raw bytes after `101`), what portcullis refuses before the upstream (no session, a foreign `Origin`, by the rule S-0056 built), what it closes (`websocket.idleTimeout`, default 300 seconds), and what it does not, linking the ADR S-0057 wrote on TH-0105. Then what the upstream must do: verify the token at the handshake against the tenant's JWKS, check roles, keep the connection busy inside the idle timeout, and, under the recommended TH-0105 answer, require its client to renew over HTTP at an interval and close a connection whose renewal fails. Link the JWT verification in `clients/README.md` rather than repeat it. Add the audience to `docs/README.md`'s table, and link the guide from `clients/README.md`.

This task waits for none: it is the first layer, beside the TESTING.md task.

## Done when

- The guide covers each point of the story's criteria 1 to 3, and the two indexes link it
- `flai check --strict` and the markdown lint pass

## Notes
