---
id: ADR-0116
title: "Tower prunes portcullis's key generations from its own record and never reads portcullis's config"
status: accepted
date: 2026-11-29
supersedes: []
superseded_by: []
---

# ADR-0116 Tower prunes portcullis's key generations from its own record and never reads portcullis's config

## Context

Tower's `POST /operator/tenants/{tenantSlug}/rotate-keys` appends a key generation to portcullis's config and prunes the generations past their retention window, as [ADR-0080](0080-tenant-key-rotation-ceremony.md) and [ADR-0088](0088-session-internal-key-rotation-overlap.md) decide. To decide what to prune, it read portcullis's config with `GetServiceConfig`.

Tower dials signet over the workload listener with its own SVID ([ADR-0103](0103-spiffe-scoped-signet-writes-retire-admin-tokens.md)). That listener admits four GitOpsService RPCs: `SyncBundle`, `PatchServiceConfig`, `PutServiceConfig`, and `GetSOPSPublicKey` (`workloadGitOpsScopeAllowedMethods` in signet's `server/internal/server/server.go`). It refuses `GetServiceConfig` with `PERMISSION_DENIED` ([I-0025](../issues/I-0025-signet-refuses-getserviceconfig-on-the-workload-listener-which-tower-s.md)). ADR-0103 says signet authorizes `GetServiceConfig` by the caller's SPIFFE identity. That holds for the handler, not for the workload listener. So the read failed, the failure was logged and swallowed, and no rotation ever pruned.

Tower already writes every generation it later prunes, so it can know them without reading the document back.

## Decision

Tower decides what to prune from a record of the key generations it wrote, kept on the tenant actor, and never reads portcullis's config document.

- Tower writes portcullis's config only with `PatchServiceConfig`, and never calls `GetServiceConfig`.
- Tower records each key generation it writes to portcullis's config, its `version` and `effectiveFrom`, per tenant and per generations field (`sessionKeyGenerations`, `internalKeyGenerations`, `identityHashKeyGenerations`), on the tenant actor.
- At rotation, tower prunes past-retention generations from that record. A generation is past retention when the generation after it took effect longer ago than the retention window, judged by `effectiveFrom`, never by `version`. The current generation is never pruned.
- Each removal carries an RFC 6902 `test` on the generation tower expects at that index. A document that differs fails the patch as a whole, which is logged, and the record is left as it was.
- A generation tower did not write, such as one from the integration harness's GitOps file or from a tenant provisioned before this ADR, is never pruned by tower.

## Consequences

- `tower/src/lib/signet-admin.ts` loses `getConfig`; no tower source calls `GetServiceConfig`.
- The tenant actor gains a key-generation record and the events that append to it and remove from it. A tenant created before this change replays with an empty record, so tower prunes nothing it did not write.
- Provisioning records identity-hash generation 1 when it writes the tenant's full config to portcullis.
- A generation written outside tower stays in portcullis's config until removed by hand. Its key stays valid for verification meanwhile.
- The `test` operations make a prune fail safe: when the document and the record disagree, nothing is removed.
- The tenant actor now holds state about rotation, which [Story 011](../stories/tower/011-tenant-management-and-key-rotation.md) said it would not. It holds versions and timestamps only, never key material ([ADR-0020](0020-tenant-application-actors-and-secret-handling.md)).

## Alternatives considered

- Signet admits `GetServiceConfig` on the workload listener, scoped by policy. Rejected: it is a change to bytepunx/signet, widens the workload listener's surface for one caller, and waits on a signet release. Leaving the read out of the workload listener looks deliberate.
- Prune through a write that needs no read, such as a `PutServiceConfig` of the whole document. Rejected: tower would overwrite fields it does not own.
