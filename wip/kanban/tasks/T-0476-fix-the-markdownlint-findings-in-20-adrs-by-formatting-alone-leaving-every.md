---
id: T-0476
type: task
nature: remediation
title: Fix the markdownlint findings in 20 ADRs by formatting alone, leaving every decision's words as they are
status: done
parent: S-0117
owner: bytepunx
created: 2026-12-10T23:27:28Z
updated: 2026-12-16T00:06:24Z
transitions:
  - to: ready
    at: 2026-12-16T00:02:23Z
    by: agent-S-0117
  - to: in-progress
    at: 2026-12-16T00:02:24Z
    by: agent-S-0117
  - to: done
    at: 2026-12-16T00:06:24Z
    by: agent-S-0117
stream: S-0117
tags: [ci, docs]
touches: [design/adrs/0001-claims-enrichment-via-tower.md, design/adrs/0003-enrichment-outcome-response-contract.md, design/adrs/0007-signet-tenant-namespace-mapping.md, design/adrs/0013-tenant-discovery.md, design/adrs/0016-application-layer-and-sso-scope.md, design/adrs/0027-portcullis-computed-identity-hash.md, design/adrs/0030-tower-api-surface.md, design/adrs/0041-keep-api-surface.md, design/adrs/0043-application-reported-usage-metering.md, design/adrs/0046-tenant-owned-stripe-configuration.md, design/adrs/0047-application-and-role-slug-validation.md, design/adrs/0048-steward-ux.md, design/adrs/0052-keep-herald-own-signet-access.md, design/adrs/0075-stuck-erasure-request-monitoring.md, design/adrs/0077-keep-refunds-and-disputes.md, design/adrs/0079-batched-usage-reporting-credentials.md, design/adrs/0081-herald-key-rotation.md, design/adrs/0086-jwks-endpoint-for-internal-jwt-verification.md, design/adrs/0090-organizations-shared-billing-administration-and-succession.md, design/adrs/0100-organization-membership-and-open-role-catalog.md]
usage:
  source: log
  seconds: 240
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 10
      output: 1821
      cache_read: 1144649
      cache_write: 13004
      cost: 0.3672
---
# T-0476 Fix the markdownlint findings in 20 ADRs by formatting alone, leaving every decision's words as they are

## Work

Twenty ADRs carry 23 findings, as of 2026-12-10:

| Rule | Count | Fix |
|------|-------|-----|
| MD040 | 16 | give the fence a language, `text` where none fits |
| MD036 | 4 | make the emphasised line a heading of the right level |
| MD004 | 1 | use the list marker the rest of the list uses |
| MD018 | 1 | add the space after `#`, or escape a `#` that is not a heading |
| MD028 | 1 | join the two quotes, or separate them with a line of text |

Accepted ADRs are immutable but for `superseded_by` and `topics`. These fixes change only formatting: no word of a decision, its context, or its consequences. This rests on the operator's answer on S-0117's plan thread. If the answer is to leave the ADRs alone, do not do this work. Ask on that thread to cancel this task, and leave `design/adrs/**` out in T-0475's list with that reason.

Run `scripts/lint-md.sh` on each file after the fix. Check with `git diff --word-diff` that only markup changed.

It waits for no task.

## Done when

- [ ] markdownlint reports 0 findings in `design/adrs/`
- [ ] `git diff --word-diff` on `design/adrs/` shows markup alone: fence languages, heading markers, list markers, spaces, and quote markers
- [ ] `flai check --strict` passes

## Notes

Drafted by planner-S-0117.
