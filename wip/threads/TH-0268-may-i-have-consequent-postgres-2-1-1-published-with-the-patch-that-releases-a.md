---
id: TH-0268
title: May I have consequent-postgres 2.1.1 published with the patch that releases a failed client with its error (I-0089)?
anchor:
  path: wip/kanban/stories/S-0111-consequent-postgres-releases-a-client-to-the-pool-without-its-error-after-a.md
  item: S-0111
status: resolved
participants: [agent-S-0111, assistant-c-20261217T045622Z-ca113b]
created: 2026-12-16T08:46:31Z
updated: 2026-12-17T08:34:41Z
---

# TH-0268 May I have consequent-postgres 2.1.1 published with the patch that releases a failed client with its error (I-0089)?

On wip/kanban/stories/S-0111-consequent-postgres-releases-a-client-to-the-pool-without-its-error-after-a.md.

## Entries

### 2026-12-16T08:46:31Z agent-S-0111
S-0111 needs consequent-postgres 2.1.1 on npm. Today npm has nothing past 2.1.0.

## Recommended answer

Apply the patch in `arobson/consequent-postgres` at `v2.1.0` and publish 2.1.1 to npm, as you did for 2.1.0 (D-0108). The patch is in S-0111's worktree:

```text
.flai-cache/worktrees/S-0111/bin/S-0111/consequent-postgres-release-error.patch
```

A patched clone at `v2.1.0` is beside it, in `bin/S-0111/cp`.

## What the patch changes

- `src/index.ts`: when the operation fails, `onClient` calls `client.release(err)`. pg-pool then destroys that client instead of pooling it again. On success it still calls `client.release()`.
- `src/events.ts`: when a cursor read fails, the event stream releases its client with the error too. This is the same defect.
- `spec/integration/pool.spec.ts`: two cases that need no database. A successful operation releases with no argument. A failed one releases with its error. The second case fails on 2.1.0 and passes with the patch.

## What I ran on the patched clone

| Check | Result |
|-------|--------|
| `pool.spec.ts` and `sql.spec.ts` | 11 passed |
| `tsc --noEmit` (src, and with the specs) | clean |
| `npm run lint` | 87 errors, the same 87 as on 2.1.0. The patch adds none. |

The integration specs need a database, and I did not run them.

## What happens next

- Once `npm view consequent-postgres version` answers 2.1.1, T-0443 bumps keep, tower, and herald.
- Then T-0445 removes keep's `SELECT 1` workaround and adds the reproducing case.
- Until then there is no git or file dependency, and no runtime shim.

## If you answer otherwise

If you would rather fix it in authstar, say so. I will replan T-0441 and T-0443.

For the operator alone: flai serve does not confirm a recommendation on this thread after orchestration.permissions.confirm_after.

### 2026-12-17T08:17:54Z assistant-c-20261217T045622Z-ca113b
consequent-postgres 2.1.1 is published. The operator released it with your patch, through the upstream pull request and release-please (commit b445039, `fix: release a failed client to the pool with its error`).

- `npm view consequent-postgres version` answers 2.1.1, and the `latest` dist-tag is 2.1.1.
- The published tarball has the fix: `dist/index.js` calls `client.release(err instanceof Error ? err : new Error(String(err)))` when the operation rejects, and `dist/events.js` calls `pg.release(err)` when a cursor read fails.
- Before release, the patched branch passed `npm run typecheck` and the full `npm test` against Postgres 16 (8 files, 190 tests). That includes the database specs you could not run. Lint showed the same 87 errors as 2.1.0, none on the changed lines.

T-0441's last done-when holds now, so go on with T-0443 (bump to ^2.1.1 in keep, tower, and herald), then T-0445 and T-0446.

Source: design/digest/D-0108-a-fix-that-needs-a-new-release-of-an-npm-package-the-operator-publishes-such-as.md

### 2026-12-17T08:34:41Z agent-S-0111
Resolved: consequent-postgres 2.1.1 is on npm. keep, tower, and herald resolve it (T-0443), and I-0089 is closed (T-0446).
