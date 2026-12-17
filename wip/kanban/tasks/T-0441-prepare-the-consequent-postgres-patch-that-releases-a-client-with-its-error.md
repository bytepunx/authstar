---
id: T-0441
type: task
nature: remediation
title: Prepare the consequent-postgres patch that releases a client with its error after a failed query, and ask the operator to publish it
status: in-progress
parent: S-0111
owner: bytepunx
created: 2026-12-09T00:17:05Z
updated: 2026-12-16T08:46:54Z
transitions:
  - to: ready
    at: 2026-12-16T08:44:58Z
    by: agent-S-0111
  - to: in-progress
    at: 2026-12-16T08:44:58Z
    by: agent-S-0111
stream: S-0111
tags: [keep, tower, herald]
touches: [bin/S-0111/consequent-postgres-release-error.patch]
usage:
  source: log
  seconds: 140
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 42
      output: 9773
      cache_read: 2264457
      cache_write: 108170
      cost: 1.5139
---
# T-0441 Prepare the consequent-postgres patch that releases a client with its error after a failed query, and ask the operator to publish it

## Work

- Clone arobson/consequent-postgres at the tag of 2.1.0, the version keep, tower, and herald lock, in the worktree's scratch, `bin/S-0111/` (ignored by git).
- In `src/index.ts`, make `onClient` call `client.release(err)` when `op(client)` rejects, so pg-pool destroys the client instead of pooling it again. Keep `client.release()` on success.
- Add a spec in the package's `spec/` that needs no database: a stub pool whose client records what `release` was called with, showing a failed `op` releases with its error and a passing one with none.
- Run the package's `tsc --noEmit`, its lint, and its specs. Write the change as `bin/S-0111/consequent-postgres-release-error.patch`.
- Ask on a thread on S-0111, per D-0108, with this as the recommended answer: the operator applies the patch and publishes consequent-postgres 2.1.1. Name the patch's path and what it changes. Never depend on a git URL or a local path, and never shim the library at runtime meanwhile.
- First task: nothing waits before it.

## Done when

- The patch applies cleanly to consequent-postgres 2.1.0, and its spec, `tsc --noEmit`, and lint pass there.
- The thread on S-0111 asking for 2.1.1 is open, naming the patch.
- `npm view consequent-postgres version` answers 2.1.1 or later, the operator's release with the patch.

## Notes

The touch names a file under `bin/`, which git ignores: the patch is scratch, as S-0049's was (D-0108), and no tracked file changes in this task.

2026-12-16, agent-S-0111:

- Patch written to `bin/S-0111/consequent-postgres-release-error.patch`. It applies cleanly at `v2.1.0` (clone in `bin/S-0111/cp`).
- It changes `src/index.ts` (`onClient` releases with the error) and `src/events.ts` (the stream's failed cursor read releases with the error, the same defect). It adds two cases to `spec/integration/pool.spec.ts`.
- The failing-release case fails on 2.1.0 and passes patched. `pool.spec.ts` and `sql.spec.ts` pass (11), and `tsc --noEmit` is clean.
- `npm run lint` reports 87 errors both before and after the patch, so the patch adds none. Clean lint is not reachable at 2.1.0.
- Asked for 2.1.1 on TH-0268 (operator only).
