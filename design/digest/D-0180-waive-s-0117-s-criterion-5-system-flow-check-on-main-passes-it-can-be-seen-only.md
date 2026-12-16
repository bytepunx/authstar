---
id: D-0180
title: "Waive S-0117's criterion 5 (system-flow check on main passes): it can be seen only after acceptance and publishing: I took recommendation"
kind: answer
sources: [TH-0232]
topics: [ci, documentation, testing, tooling, herald, node, keep, portcullis, rust, code, all]
paths: [scripts/lint-md.sh, ".github/workflows/system-flow-check.yml", system-flow.yaml, scripts/README.md, design/tech/markdownlint-cli2.md, design/tech/README.md, wip/kanban/stories/S-0082-portcullis-s-answers-502-when-the-upstream-is-unreachable-reuses-a-freed-port.md, wip/kanban/stories/S-0092-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md, wip/agents/S-0092.md, design/adrs/0001-claims-enrichment-via-tower.md, design/adrs/0003-enrichment-outcome-response-contract.md, design/adrs/0007-signet-tenant-namespace-mapping.md, design/adrs/0013-tenant-discovery.md, design/adrs/0016-application-layer-and-sso-scope.md, design/adrs/0027-portcullis-computed-identity-hash.md, design/adrs/0030-tower-api-surface.md, design/adrs/0041-keep-api-surface.md, design/adrs/0043-application-reported-usage-metering.md, design/adrs/0046-tenant-owned-stripe-configuration.md, design/adrs/0047-application-and-role-slug-validation.md, design/adrs/0048-steward-ux.md, design/adrs/0052-keep-herald-own-signet-access.md, design/adrs/0075-stuck-erasure-request-monitoring.md, design/adrs/0077-keep-refunds-and-disputes.md, design/adrs/0079-batched-usage-reporting-credentials.md, design/adrs/0081-herald-key-rotation.md, design/adrs/0086-jwks-endpoint-for-internal-jwt-verification.md, design/adrs/0090-organizations-shared-billing-administration-and-succession.md, design/adrs/0100-organization-membership-and-open-role-catalog.md, design/issues/I-0006-harness-herald-yaml-and-keep-yaml-point-towerbaseurl-at-http-while-tower-serves.md, design/issues/I-0007-the-integration-harness-cannot-serve-a-tenant-s-jwks-in-cluster-at-https.md, design/issues/I-0014-a-story-branch-cannot-change-the-harness-s-signet-config-signet-syncs-it-from.md, design/issues/I-0073-tower-hard-codes-the-admin-application-s-upstream-as-web-authstar-platform-so-a.md, design/issues/I-0084-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md, design/issues/I-0085-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md, design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md, design/stories/keep/001-actor-definitions.md, design/stories/lookout/001-ingestion-contract.md, design/stories/lookout/003-signet-manifest-pilot.md, design/stories/proxy/007-return-url-preservation.md, design/stories/proxy/010-internal-jwt-generation.md, design/stories/proxy/012-prefix-route-matching.md, design/stories/proxy/013-authentication-gate.md, design/stories/tower/002-claims-enrichment-endpoint.md, design/stories/tower/003-identity-resolution-at-login.md, design/stories/tower/007-invites-and-invite-codes.md, design/stories/tower/008-contacts-erasure-and-export.md, design/stories/tower/009-self-service-identities-and-me-routes.md, design/stories/tower/012-tenant-creation-and-provisioning.md, herald/TESTING.md, keep/TESTING.md, portcullis/README.md, portcullis/TESTING.md, wip/kanban/tasks/T-0393-i-0060-s-instance-is-confirmed-covered-by-s-0085-s-refused-upstream-helper-and.md, wip/kanban/tasks/T-0398-check-kluster-namespace-room-sh-fails-when-the-board-s-in-progress-limit.md, wip/kanban/tasks/T-0400-the-scripts-tier-runs-check-kluster-namespace-room-sh-and-its-test-and-scripts.md, wip/kanban/tasks/T-0402-integration-readme-md-states-that-the-in-progress-limit-stays-at-most-kluster.md, wip/kanban/tasks/T-0406-close-i-0049-with-the-reason-that-the-in-progress-limit-now-stays-within-the.md, wip/kanban/tasks/T-0434-clients-rust-cargo-lock-takes-signet-client-0-7-2-as-portcullis-s-authstar.md, scripts/lint-md.markdownlint-cli2.yaml, design/issues/I-0103-flai-lints-wip-markdown-with-markdownlint-cli2-yaml-in-place-of-markdownlint.md, design/issues/summary.md, design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md]
date: 2026-12-16
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0180 Waive S-0117's criterion 5 (system-flow check on main passes): it can be seen only after acceptance and publishing: I took recommendation

The operator, bytepunx, answered TH-0232 at 2026-12-16T01:42:39Z.

What was asked:

```text
Recommendation: waive criterion 5, "After the story merges, the system-flow check workflow on main passes".
```

The answer:

```text
I took recommendation
```

Source: TH-0232.
