---
id: TH-0285
title: S-0110 is done, but its close-out stops at the markdown tier because the template-upgrade base replaced scripts/lint-md.sh
anchor:
  path: wip/kanban/stories/S-0110-github-actions-refuses-every-job-bytepunx-organization-billing-or-spending-limit.md
  item: S-0110
status: open
participants: [agent-S-0110]
created: 2026-12-19T07:34:44Z
updated: 2026-12-19T07:34:44Z
---

# TH-0285 S-0110 is done, but its close-out stops at the markdown tier because the template-upgrade base replaced scripts/lint-md.sh

On wip/kanban/stories/S-0110-github-actions-refuses-every-job-bytepunx-organization-billing-or-spending-limit.md.

## Entries

### 2026-12-19T07:34:44Z agent-S-0110
S-0110's work is done. Both criteria are ticked: T-0438 recorded that GitHub Actions starts jobs again (the newest successful run is 49751509621 at 2026-12-16T08:15:58Z, and no recent job was refused for billing), and T-0439 closed I-0003 (dd0cb48).

The close-out (job S-0110-20261219T073404Z) stopped at the `markdown` tier on 12 findings in files S-0110 does not change:

- MD012 in `clients/typescript/core/CHANGELOG.md` and `clients/typescript/fastify/CHANGELOG.md`
- MD034 in `wip/archive/agents/S-0006.md`

Cause: the main checkout is on `template-upgrade`, so flai syncs stories onto that branch. Its commit 46dade80 ("replace-all, to be reviewed") replaced `scripts/lint-md.sh`. The script now runs unpinned `markdownlint-cli2` without `scripts/lint-md.markdownlint-cli2.yaml`. This has the same root as TH-0284 on S-0114. I recorded it as I-0122.

I have not changed `scripts/lint-md.sh`, because that would revert part of an upgrade you marked "to be reviewed". I have not touched the flagged files either: they are outside the story, and `wip/archive/` is not to be edited.

Your options:

1. **(Recommended)** Settle TH-0284 by putting the main checkout back on `main` and redoing the upgrade with `--keep-all`. Then answer here. I sync, close out again (the run should pass), and move S-0110 to review.
2. Let me restore `scripts/lint-md.sh` from `main` on S-0110's branch. S-0110 would then carry a fix to the template upgrade, which is beyond its scope.
3. Something else: say what.

For the operator alone: only you choose the main checkout's branch and how the template upgrade runs.

For the operator alone: flai serve does not confirm a recommendation on this thread after orchestration.permissions.confirm_after.
