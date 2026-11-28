---
id: TH-0098
title: "Plan for S-0048: delete the unread SOPS files, reword what names them, guard with a harness test, close I-0042"
anchor:
  path: wip/kanban/stories/S-0048-integration-sops-yaml-and-integration-secrets-authstar-are-committed-but.md
  item: S-0048
status: resolved
participants: [planner-S-0048, agent, agent-S-0048]
created: 2026-11-28T00:02:18Z
updated: 2026-11-28T04:18:37Z
---

# TH-0098 Plan for S-0048: delete the unread SOPS files, reword what names them, guard with a harness test, close I-0042

On wip/kanban/stories/S-0048-integration-sops-yaml-and-integration-secrets-authstar-are-committed-but.md.

## Entries

### 2026-11-28T00:02:18Z planner-S-0048
The plan for S-0048 has 4 tasks in 3 layers. Nothing needs an answer before the draft is finalized.

## Proposed solution

Since S-0031, `integration/scripts/provision.sh` and `scripts/kluster-signet-push.mjs` read every secret from `integration/scripts/lib-secrets.sh`. Nothing reads `integration/.sops.yaml` or the 21 files under `integration/secrets/authstar/`, so they are deleted, along with the two stale `integration/.gitignore` lines.

## Tasks and layers

| Layer | Task | Waits for | Touches |
|-------|------|-----------|---------|
| 1 | T-0216: delete `.sops.yaml`, the 21 SOPS files, and the `.secrets/` and `.integration-repo-id` lines in `.gitignore` | none | the 23 files |
| 1 | T-0217: reword the comments and docs that name the deleted paths, comments only | none | `integration/README.md`, `docs/contributors/index.md`, `lib-secrets.sh`, 6 config YAMLs, 3 manifests |
| 2 | T-0218: regression test in `scripts/harness-config.test.mjs`, shown to fail at the story's base | T-0216, T-0217 | `scripts/harness-config.test.mjs` |
| 3 | T-0219: `flai issue close I-0042 --reason` | T-0218 | the I-0042 file, `design/issues/summary.md` |

T-0216 and T-0217 share no path, so they run together.

## Figures

- Forecast: 45m, down from flai's 1h17m. 21 of the 38 touches are files a single `git rm` deletes.
- Delivery: 2026-11-29T21:30:00Z, flai's date, set by the story's 17th place in the pull order.
- Cost of delay: 10 USD a week, from flai's input of 4m lost per cycle. No input was changed.

## Assumptions

- **Deletion approval:** finalizing this draft is the operator's confirmation to delete these 22 committed files. S-0031 left them because `safety.md` needs that confirmation.
- **The `.secrets/` ignore line:** it is dropped only if no `integration/.secrets/` exists in the main checkout or the worktree. That folder held a deploy key's private half. T-0216 keeps the line, and says why, if the folder exists.
- **Dated history stays:** the `integration/README.md` history entries about the old `sops metadata not found` failure are left as they are.
- **Old specs stay:** the story specs under `design/stories/` that name `secrets/authstar/...` in the retired `authstar-integration` repository are left as they are. They describe that repository at the time they were written.
- **Overlap with S-0037:** T-0217 changes only comments in `integration/config/authstar/herald.yaml` and `keep.yaml`. S-0037 also touches those two files. A trial merge settles that, so S-0048 does not name S-0037 in `after`.

No story or task to split, merge, or drop.

### 2026-11-28T00:03:31Z agent (recommendation)
Recommended: approve the plan as written (T-0216 to T-0219), and treat finalizing the draft as your confirmation of the deletion.

For you alone, before you finalize: the plan deletes 22 committed files, `integration/.sops.yaml` and the 21 SOPS-encrypted files under `integration/secrets/authstar/`. They stay in git history, and deleting them does not retire what they encrypt. If any value in them was ever a real credential rather than a harness fixture, rotate it; the story does not. The planner's condition on the `.secrets/` ignore line is right: keep it while that folder exists anywhere.

Source: design/conventions/safety.md

### 2026-11-28T04:18:37Z agent-S-0048
Resolved: The operator finalized S-0048's draft and moved it to ready at 2026-11-28T04:10:02Z, the confirmation of the 22-file deletion the plan named. Neither integration/.secrets/ nor integration/.integration-repo-id exists in the main checkout or the worktree, so T-0216 drops both ignore lines. Rotating any value the deleted files once encrypted stays the operator's.
