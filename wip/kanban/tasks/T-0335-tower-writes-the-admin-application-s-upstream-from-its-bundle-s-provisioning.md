---
id: T-0335
type: task
nature: remediation
title: Tower writes the _admin application's upstream from its bundle's provisioning.adminUpstreamBase, in place of the hard-coded web.authstar-platform
status: backlog
parent: S-0078
owner: bytepunx
created: 2026-12-04T22:51:55Z
updated: 2026-12-04T22:51:55Z
transitions: []
stream: S-0078
tags: [tower]
touches: [tower/src/routes/provisioning.ts, tower/src/routes/admin-console.ts, tower/src/lib/signet-bundle-config.ts, tower/src/lib/build-app.ts, tower/spec/behavior/signet-bundle-config.spec.ts, tower/spec/behavior/provisioning.spec.ts, tower/spec/behavior/admin-console.spec.ts, tower/spec/e2e/tenant-provisioning-and-login.e2e.spec.ts, tower/spec/integration/provisioning.integration.spec.ts, integration/config/authstar/tower.yaml]
---
# T-0335 Tower writes the _admin application's upstream from its bundle's provisioning.adminUpstreamBase, in place of the hard-coded web.authstar-platform

## Work

Remove `WEB_UPSTREAM_BASE` from `tower/src/routes/provisioning.ts`. Add `adminUpstreamBase` to `ProvisioningConfig`. `resolveProvisioningConfig` (`tower/src/lib/signet-bundle-config.ts`) reads it from the bundle's `provisioning.adminUpstreamBase`. When the field is missing or empty, tower throws the usual `signet bundle missing provisioning.adminUpstreamBase` error, as ADR-0102 asks. Tenant creation (`provisioning.ts`) and the admin-console route (`admin-console.ts`) write `upstream.base` from `app.provisioningConfig.adminUpstreamBase`. Give `build-app.ts`'s default config a value. Add the field to every spec fixture that builds a `ProvisioningConfig`.

Reproduce I-0073 in the behavior specs. Configure an upstream in a namespace other than `authstar-platform`, such as `http://web.other-ns.svc.cluster.local:3000`. Assert that both routes write exactly that value as `_admin`'s `upstream.base`. `provisioning.spec.ts` asserts `expect.any(String)` today. Make it assert the value.

Set `provisioning.adminUpstreamBase: http://web.authstar.svc.cluster.local:3000` in `integration/config/authstar/tower.yaml`. The harness renames `.authstar.svc.cluster.local` hosts into each namespace, as it does for portcullis's `webUpstream`. Tower would not start in the kluster without it, so it ships in this task. Waits for no task.

## Done when

- No tower source names `authstar-platform` or a fixed web host.
- A behavior spec fails on the old constant and passes on the configured value, for tenant creation and for the admin-console route.
- `signet-bundle-config.spec.ts` covers the missing field.
- `flai test` on the changed paths passes.

## Notes
