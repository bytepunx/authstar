---
id: T-0477
type: task
nature: remediation
title: Fix the markdownlint findings in 13 design/stories documents
status: done
parent: S-0117
owner: bytepunx
created: 2026-12-10T23:27:47Z
updated: 2026-12-16T00:06:26Z
transitions:
  - to: ready
    at: 2026-12-16T00:02:24Z
    by: agent-S-0117
  - to: in-progress
    at: 2026-12-16T00:02:24Z
    by: agent-S-0117
  - to: done
    at: 2026-12-16T00:06:26Z
    by: agent-S-0117
stream: S-0117
tags: [ci, docs]
touches: [design/stories/keep/001-actor-definitions.md, design/stories/lookout/001-ingestion-contract.md, design/stories/lookout/003-signet-manifest-pilot.md, design/stories/proxy/007-return-url-preservation.md, design/stories/proxy/010-internal-jwt-generation.md, design/stories/proxy/012-prefix-route-matching.md, design/stories/proxy/013-authentication-gate.md, design/stories/tower/002-claims-enrichment-endpoint.md, design/stories/tower/003-identity-resolution-at-login.md, design/stories/tower/007-invites-and-invite-codes.md, design/stories/tower/008-contacts-erasure-and-export.md, design/stories/tower/009-self-service-identities-and-me-routes.md, design/stories/tower/012-tenant-creation-and-provisioning.md]
usage:
  source: log
  seconds: 242
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 12
      output: 2895
      cache_read: 1005334
      cache_write: 12847
      cost: 0.3569
---
# T-0477 Fix the markdownlint findings in 13 design/stories documents

## Work

Thirteen documents under `design/stories/` carry 17 findings, as of 2026-12-10:

| Rule | Count | Fix |
|------|-------|-----|
| MD040 | 13 | give the fence a language, `text` where none fits |
| MD031 | 2 | put a blank line around the fence |
| MD049 | 2 | use the emphasis marker the file uses elsewhere |

Fix each in the document. Change markup only, not the words. Run `scripts/lint-md.sh` after the fix.

It waits for no task.

## Done when

- [ ] markdownlint reports 0 findings in `design/stories/`
- [ ] `git diff --word-diff` on `design/stories/` shows markup alone
- [ ] `flai check --strict` passes

## Notes

Drafted by planner-S-0117.
