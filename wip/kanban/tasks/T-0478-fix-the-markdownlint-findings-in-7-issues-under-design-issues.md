---
id: T-0478
type: task
nature: remediation
title: Fix the markdownlint findings in 7 issues under design/issues
status: done
parent: S-0117
owner: bytepunx
created: 2026-12-10T23:27:54Z
updated: 2026-12-16T00:06:30Z
transitions:
  - to: ready
    at: 2026-12-16T00:02:24Z
    by: agent-S-0117
  - to: in-progress
    at: 2026-12-16T00:02:24Z
    by: agent-S-0117
  - to: done
    at: 2026-12-16T00:06:30Z
    by: agent-S-0117
stream: S-0117
tags: [ci, docs]
touches: [design/issues/I-0006-harness-herald-yaml-and-keep-yaml-point-towerbaseurl-at-http-while-tower-serves.md, design/issues/I-0007-the-integration-harness-cannot-serve-a-tenant-s-jwks-in-cluster-at-https.md, design/issues/I-0014-a-story-branch-cannot-change-the-harness-s-signet-config-signet-syncs-it-from.md, design/issues/I-0073-tower-hard-codes-the-admin-application-s-upstream-as-web-authstar-platform-so-a.md, design/issues/I-0084-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md, design/issues/I-0085-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md, design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md]
usage:
  source: log
  seconds: 246
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 20
      output: 4683
      cache_read: 1626185
      cache_write: 20781
      cost: 0.5773
---
# T-0478 Fix the markdownlint findings in 7 issues under design/issues

## Work

Seven issues carry 13 findings, as of 2026-12-10: 12 MD034, a bare URL, and one MD037, spaces inside emphasis markers.

1. Wrap each bare URL in angle brackets, or in backticks when it is an address to type rather than a link, such as an in-cluster `https://` address.
2. Fix the MD037 in I-0073 by taking the spaces out, or by putting the text in backticks when it is code.
3. Change markup only. Keep each issue's counts, occurrences, and front matter as they are.

flai writes these files through `flai issue new` and `bump` from the text an agent gives it, and lints only `wip/`. So a later bump can bring a finding back. Once T-0481's tier runs, the close-out that records it stops on it. Say so in the story's narrative if one comes back while you work.

It waits for no task.

## Done when

- [ ] markdownlint reports 0 findings in `design/issues/`
- [ ] `git diff --word-diff` on `design/issues/` shows markup alone
- [ ] `flai check --strict` passes

## Notes

Drafted by planner-S-0117.
