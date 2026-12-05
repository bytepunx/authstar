---
id: ADR-0120
title: "The chart's hook merges each service's values into the config signet holds, keeping what only signet holds and tower's key generations, and deletes no key"
status: accepted
date: 2026-12-05
supersedes: []
superseded_by: []
refines: [ADR-0104]
topics: [hook, helm, chart, signet]
---

# ADR-0120 The chart's hook merges each service's values into the config signet holds, keeping what only signet holds and tower's key generations, and deletes no key

## Context

The chart's provisioning hook ([ADR-0104](0104-helm-chart-and-provisioning-hook.md)) runs before every install and upgrade. For each service it reads only the config document's version with `GetServiceConfig`, then `PutServiceConfig`s the values' whole config at that version. `PutServiceConfig` replaces the whole document, so whatever signet holds and the values do not repeat is dropped ([I-0071](../issues/I-0071-the-chart-s-hook-replaces-each-service-s-whole-signet-config-and-bundle-on.md)).

tower writes into portcullis's config with `PatchServiceConfig`, after the hook's first install:

| Path in portcullis's config | Written by |
|-----------------------------|------------|
| `/tenants/<slug>/applications/_admin` | `tower/src/routes/provisioning.ts` (tenant creation, when portcullis's config already holds the tenant), `tower/src/routes/admin-console.ts` (the admin console's application, re-sent on every call) |
| `/tenants/<slug>`, the whole tenant: `status`, `cookie`, `jwt`, `providers`, `identityHashKeyGenerations`, `applications._admin` | `tower/src/routes/provisioning.ts`, when portcullis's config does not hold the tenant |
| `/tenants/<slug>/sessionKeyGenerations`, `/internalKeyGenerations`, `/identityHashKeyGenerations`: one generation appended per rotation | `tower/src/routes/rotate-keys.ts` |
| the same three arrays: stale generations removed by index, each behind a `test` of the generation tower's record holds there | `tower/src/routes/rotate-keys.ts` ([ADR-0116](0116-tower-prunes-portcullis-s-key-generations-from-its-own-record-and-never-reads.md)) |

`tower/src/routes/adopt-tenant.ts` writes nothing into signet. keep and herald patch no other service's config. So a `helm upgrade` after a tenant exists drops every tenant tower made that the values do not list, every `_admin` application, and every rotated key generation, which the values cannot know. Dropping a generation also breaks tower's pruning: its `test` at an index no longer matches, so the prune fails.

The issue also suspected the bundle. The hook's `SyncBundle` sends one archive of the chart's own secret files, `secrets/<namespace>/<service>/<name>.yaml`, with `configPath` empty, which skips the config path of `SyncBundle` (signet-client 0.9.0, `SyncBundleHeader.configPath`). `SyncBundle` adds or updates the secrets in its archive and leaves the bundle's other secrets as they are:

- tower provisions a tenant with three `SyncBundle` calls to portcullis's bundle, one secret each: the session key, the internal key, and the identity-hash key (`tower/src/routes/provisioning.ts`, `pushSecret`, each a one-file archive from `buildSecretArchive` in `tower/src/lib/signet-admin.ts`). portcullis then reads all three. Were a secret absent from an archive deleted, each push would delete the one before it, and every tenant login on the golden path would fail.
- keep pushes a tenant's Stripe secret key and webhook secret as one archive into keep's bundle, and the hook's secrets in keep's bundle stay (`keep/src/lib/signet-stripe-config-store.ts`, its comment on `set()`).
- signet-client's README calls only the config path of `SyncBundle` a full-document replace.

So the hook's `SyncBundle` cannot delete a secret tower wrote. It overwrites a secret only when the values hold one of the same name, which is the operator's choice.

## Decision

The hook merges each service's values into the config signet holds, rather than replacing it.

1. It reads the service's config with `GetServiceConfig`: its content and its version. A `NOT_FOUND` is an empty document at version 0.
2. It merges the values' config into that content by the rule below.
3. It puts the result with `PutServiceConfig` at the version it read.
4. When the put fails `ABORTED`, the document changed since the read, or `ALREADY_EXISTS`, a document was made since a read that found none, it reads and merges again. It tries at most 5 times in all, then fails the release with a `ProvisionError` naming the service and `PutServiceConfig`, as any failed call does today.

The merge rule, applied from the document's root:

- Where both sides hold an object, they merge key by key, by this same rule.
- A key only signet holds is kept.
- A key only the values hold is added.
- Where both hold a key whose value is not an object on both sides, the values' value wins whole. Arrays and scalars are replaced, never merged element by element.
- The exception: under each tenant, `tenants.<slug>`, the arrays `sessionKeyGenerations`, `internalKeyGenerations`, and `identityHashKeyGenerations` keep what signet holds whenever signet holds them. The values set them only for a tenant signet does not hold them for yet. tower owns them once they exist: rotation appends to them and pruning removes from them by index.
- An upgrade deletes no key. Removing a tenant, an application, or any other key from the values leaves it in signet. Deleting a tenant stays tower's, and deleting any other key is the operator's, with signet's own tools.

The rule is a pure module of the hook, `chart/hook/src/merge.ts`, tested without signet.

## Consequences

- A `helm upgrade` keeps every tenant, `_admin` application, and key generation tower wrote into portcullis's config. I-0071's config half no longer occurs; its bundle half never did.
- Values still win where they set a key, so an operator who changes an application's upstream, a cookie setting, or any other value in the values changes it in signet on the next upgrade, as before.
- A value removed from the values is no longer removed from signet. An operator who wants it gone removes it in signet.
- An upgrade that races a tower patch on the same document re-reads and merges again, so neither write is lost. Six or more such races in a row fail the release, which the operator runs again.
- The hook needs no new input: it already dials signet with the operator's token, which may call `GetServiceConfig`. tower still cannot read the config and still writes by patch ([ADR-0116](0116-tower-prunes-portcullis-s-key-generations-from-its-own-record-and-never-reads.md)).
- ADR-0104's "`PutServiceConfig` is create-or-replace" is refined to create-or-merge. Its `SyncBundle` step is unchanged.
