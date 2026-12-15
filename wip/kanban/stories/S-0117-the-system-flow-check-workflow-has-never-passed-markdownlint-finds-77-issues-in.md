---
id: S-0117
type: story
nature: remediation
title: "The system-flow check workflow has never passed: markdownlint finds 77 issues in 47 files, and flai check --strict fails on two unarchived cancelled stories"
status: ready
owner: alex
created: 2026-12-10T23:23:32Z
updated: 2026-12-11T00:49:52Z
transitions:
  - to: ready
    at: 2026-12-11T00:49:50Z
    by: alex
tags: [ci, herald, keep, portcullis]
topics: [ci, documentation, testing, tooling]
touches: [".markdownlint-cli2.yaml", ".markdownlint.yaml", scripts/lint-md.sh, ".github/workflows/system-flow-check.yml", system-flow.yaml, scripts/README.md, design/tech/markdownlint-cli2.md, design/tech/README.md, wip/kanban/stories/S-0082-portcullis-s-answers-502-when-the-upstream-is-unreachable-reuses-a-freed-port.md, wip/kanban/stories/S-0092-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md, wip/agents/S-0092.md, design/adrs/0001-claims-enrichment-via-tower.md, design/adrs/0003-enrichment-outcome-response-contract.md, design/adrs/0007-signet-tenant-namespace-mapping.md, design/adrs/0013-tenant-discovery.md, design/adrs/0016-application-layer-and-sso-scope.md, design/adrs/0027-portcullis-computed-identity-hash.md, design/adrs/0030-tower-api-surface.md, design/adrs/0041-keep-api-surface.md, design/adrs/0043-application-reported-usage-metering.md, design/adrs/0046-tenant-owned-stripe-configuration.md, design/adrs/0047-application-and-role-slug-validation.md, design/adrs/0048-steward-ux.md, design/adrs/0052-keep-herald-own-signet-access.md, design/adrs/0075-stuck-erasure-request-monitoring.md, design/adrs/0077-keep-refunds-and-disputes.md, design/adrs/0079-batched-usage-reporting-credentials.md, design/adrs/0081-herald-key-rotation.md, design/adrs/0086-jwks-endpoint-for-internal-jwt-verification.md, design/adrs/0090-organizations-shared-billing-administration-and-succession.md, design/adrs/0100-organization-membership-and-open-role-catalog.md, design/issues/I-0006-harness-herald-yaml-and-keep-yaml-point-towerbaseurl-at-http-while-tower-serves.md, design/issues/I-0007-the-integration-harness-cannot-serve-a-tenant-s-jwks-in-cluster-at-https.md, design/issues/I-0014-a-story-branch-cannot-change-the-harness-s-signet-config-signet-syncs-it-from.md, design/issues/I-0073-tower-hard-codes-the-admin-application-s-upstream-as-web-authstar-platform-so-a.md, design/issues/I-0084-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md, design/issues/I-0085-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md, design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md, design/stories/keep/001-actor-definitions.md, design/stories/lookout/001-ingestion-contract.md, design/stories/lookout/003-signet-manifest-pilot.md, design/stories/proxy/007-return-url-preservation.md, design/stories/proxy/010-internal-jwt-generation.md, design/stories/proxy/012-prefix-route-matching.md, design/stories/proxy/013-authentication-gate.md, design/stories/tower/002-claims-enrichment-endpoint.md, design/stories/tower/003-identity-resolution-at-login.md, design/stories/tower/007-invites-and-invite-codes.md, design/stories/tower/008-contacts-erasure-and-export.md, design/stories/tower/009-self-service-identities-and-me-routes.md, design/stories/tower/012-tenant-creation-and-provisioning.md, herald/TESTING.md, keep/TESTING.md, portcullis/README.md, portcullis/TESTING.md, wip/kanban/tasks/T-0393-i-0060-s-instance-is-confirmed-covered-by-s-0085-s-refused-upstream-helper-and.md, wip/kanban/tasks/T-0398-check-kluster-namespace-room-sh-fails-when-the-board-s-in-progress-limit.md, wip/kanban/tasks/T-0400-the-scripts-tier-runs-check-kluster-namespace-room-sh-and-its-test-and-scripts.md, wip/kanban/tasks/T-0402-integration-readme-md-states-that-the-in-progress-limit-stays-at-most-kluster.md, wip/kanban/tasks/T-0406-close-i-0049-with-the-reason-that-the-in-progress-limit-now-stays-within-the.md, wip/kanban/tasks/T-0434-clients-rust-cargo-lock-takes-signet-client-0-7-2-as-portcullis-s-authstar.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: planner
      seconds: 4097
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 234
          output: 42267
          cache_read: 13383559
          cache_write: 270832
          cost: 6.3716
    - kind: orchestrator
      seconds: 86
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 68
          output: 465
          cache_read: 2280424
          cache_write: 366316
          cost: 2.8434
cost_of_delay:
  inputs:
    time_lost_per_cycle: 10m
    by: alex
    at: 2026-12-11T00:49:38Z
  value: 25
  by: alex
  at: 2026-12-11T00:49:45Z
forecast:
  duration: 1h30m
  delivery: 2026-12-11T16:28:00Z
  basis: "Its own forecast of 1h30m; 2nd in the pull order with an in-progress limit of 2, behind S-0099, S-0100 and S-0116."
  by: flai
  at: 2026-12-11T00:49:52Z
finalized:
  by: alex
  at: 2026-12-11T00:49:49Z
---
# S-0117 The system-flow check workflow has never passed: markdownlint finds 77 issues in 47 files, and flai check --strict fails on two unarchived cancelled stories

## Goal

Main's `system-flow check` workflow has failed on every one of its 47 runs. Its first step, `DavidAnson/markdownlint-cli2-action@v20` over `**/*.md` with the repository's `.markdownlint.yaml`, reports 77 issues in 47 files. The same 77 issues are reproduced locally with `npx markdownlint-cli2 "**/*.md" "!**/node_modules/**" "!**/testdata/**" "!bin/**"`. By rule: MD040 fenced-code-language 33, MD034 no-bare-urls 15, MD012 no-multiple-blanks 11, MD036 4, MD031 4, MD037 3, MD049 2, and MD038, MD029, MD028, MD018, MD004 one each. They fall across `design/adrs/`, `design/issues/`, `design/stories/`, `clients/typescript/*/CHANGELOG.md`, and herald's, keep's, and portcullis's `TESTING.md` and `README.md`. One is in `wip/archive/agents/S-0006.md`, which is not to be edited.

The step after it, `flai check --strict`, would fail too: it exits 1 on two warnings, `item.archive` for cancelled stories S-0082 and S-0092, which `flai archive` clears.

Make the workflow pass, and keep it passing.

## Acceptance criteria
- [ ] The workflow's lint globs exclude `wip/archive/**`, which is not edited after archiving, and any other folder whose markdown is generated rather than written. Each exclusion's reason is recorded beside it.
- [ ] Every remaining markdownlint issue is fixed in the document itself, not by disabling a rule in `.markdownlint.yaml`. The exception is a rule that conflicts with the documentation standard (`design/system/documentation-standard.md`) or with markdown flai generates; that rule is relaxed with a comment saying why. The local run with the workflow's globs reports 0 issues.
- [ ] Cancelled stories S-0082 and S-0092 are archived, and `flai check --strict` exits 0.
- [ ] Markdown lint runs locally the way CI runs it, through a `flai test` tier or the `Makefile`, so a story's close-out catches a new issue before it reaches main.
- [ ] After the story merges, the `system-flow check` workflow on main passes.

## Tasks
- T-0475 One markdownlint ignore list, with a reason per entry, that the CI workflow and scripts/lint-md.sh both read
- T-0476 Fix the markdownlint findings in 20 ADRs by formatting alone, leaving every decision's words as they are
- T-0477 Fix the markdownlint findings in 13 design/stories documents
- T-0478 Fix the markdownlint findings in 7 issues under design/issues
- T-0479 Fix the markdownlint findings in herald's and keep's TESTING.md and portcullis's TESTING.md and README.md
- T-0480 Archive cancelled stories S-0082 and S-0092 so that flai check --strict exits 0
- T-0481 A markdown test tier runs scripts/lint-md.sh, so flai test and the close-out lint markdown as CI does
- T-0482 Run both steps of the system-flow check workflow as CI runs them, and show each passes before review

## Notes

Found on 2026-12-10 while troubleshooting main's failing build: system-flow check run 48386303998. The CI workflow's clippy failure is a separate story.

### Planning

Planned by planner-S-0117 on 2026-12-10. The plan's thread is TH-0222.

What the lint found on 2026-12-10, run as CI runs it but leaving out `.flai-cache/**`:

| Where | Findings | Files | Task |
|-------|----------|-------|------|
| `design/adrs/` | 23 | 20 | T-0476 |
| `design/stories/` | 17 | 13 | T-0477 |
| `design/issues/` | 13 | 7 | T-0478 |
| herald, keep, portcullis docs | 12 | 4 | T-0479 |
| `clients/typescript/*/CHANGELOG.md` | 11 | 2 | T-0475, left out |
| `wip/archive/agents/S-0006.md` | 1 | 1 | T-0475, left out |

Run locally with the workflow's globs, markdownlint also lints `.flai-cache/**`, flai's git-ignored worktrees and kluster copies, and reports every finding again for each copy. CI never sees that folder. So T-0475 leaves it out in the list both runs read.

Touches, and where each came from:

- `.github/workflows/system-flow-check.yml`, `.markdownlint.yaml`, `scripts/lint-md.sh`: design. The goal and criteria 1, 2, and 4 name them. All three come from the template (`system-flow.lock.yaml`).
- `.markdownlint-cli2.yaml`: layout. It is a new file that markdownlint-cli2 reads by itself, locally and in the action, so one ignore list serves both. It is not a template file, so `flai upgrade` leaves it alone.
- `system-flow.yaml`, `scripts/README.md`: design. Criterion 4's tier; D-0114 records that no tier runs `scripts/lint-md.sh`, and `scripts/README.md` already calls it "the `markdown` tier".
- `design/tech/markdownlint-cli2.md`, `design/tech/README.md`: layout. `documentation.md` keeps `design/tech` honest, and no file there names markdownlint.
- The 40 documents under `design/` and the four component documents: the lint run above, file by file.
- S-0082's and S-0092's story files, their tasks T-0393, T-0398, T-0400, T-0402, T-0406, and T-0434, and `wip/agents/S-0092.md`: criterion 3. `flai archive` moves them.
- `flai touches suggest` named no path the work changes. Its co-change list, led by `scripts/test.sh` and `design/issues/summary.md`, comes from the stories that last changed these documents, not from this story's work.
- The two `clients/typescript/*/CHANGELOG.md` files are not touched. release-please wrote them (`clients/release-please-config.json`), so T-0475 leaves them out as generated, under criterion 1.

No folder touch is kept. No `after` is named: the story reads no other story's output.

Tags: `herald`, `keep`, and `portcullis` beside `ci`. T-0479 changes their documents, and `flai check` asks a story to name the components it delivers to (`story.component-tag`).

Figures:

- Forecast: `flai forecast` gave 2h21m: 128 s per unit over 24 done remediation stories, times size 66. Cut to 1h30m. 37 of the 61 touches are one-line markup fixes, such as a fence's language or angle brackets around a URL. Nine are files that one `flai archive` moves. Delivery is flai's, 2026-12-12T04:24:00Z, set by the story's 14th place in the pull order.
- Cost of delay: none yet. The story has no inputs and no epic, so `flai cod` cannot work a value out. The inputs are asked for on TH-0222.

Assumptions:

- `design/system/documentation-standard.md`, which criterion 2 names, does not exist in this repository. The standard is `design/conventions/documentation.md`. No rule found conflicts with it, so no rule is relaxed.
- The ADR fixes in T-0476 change markup alone. They rest on the operator's answer on TH-0222, since accepted ADRs are immutable.
- The archive in T-0480 runs in the main checkout, where only `flai archive` clears `item.archive`.
