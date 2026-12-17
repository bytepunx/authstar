---
id: T-0504
type: task
nature: remediation
title: Stop the kluster deploy writing back acme's identity-hash key that tower's provisioning owns
status: done
parent: S-0122
owner: bytepunx
created: 2026-12-16T03:02:43Z
updated: 2026-12-17T10:39:04Z
transitions:
  - to: ready
    at: 2026-12-17T10:35:15Z
    by: agent-S-0122
  - to: in-progress
    at: 2026-12-17T10:35:42Z
    by: agent-S-0122
  - to: done
    at: 2026-12-17T10:39:04Z
    by: agent-S-0122
stream: S-0122
tags: [integration, kluster]
touches: [integration/scripts/lib-secrets.sh, scripts/harness-config.test.mjs, integration/README.md, scripts/kluster-signet-remove.mjs, integration/config/authstar/portcullis.yaml]
after: [T-0503]
usage:
  source: log
  seconds: 202
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 45
      output: 9496
      cache_read: 3358580
      cache_write: 55962
      cost: 1.2777
---
# T-0504 Stop the kluster deploy writing back acme's identity-hash key that tower's provisioning owns

## Work

Fix the cause T-0503 confirmed. The fix the plan assumes:

- Remove `portcullis/tenant-acme-identity-hash-key-1` from `SECRET_ENTRIES` in `integration/scripts/lib-secrets.sh`, and its `SECRET_VALUE__portcullis__tenant_acme_identity_hash_key_1` line. Say why in a comment, as the file already does for herald's runtime-managed key generations: tower's provisioning writes the key once, and the hook writing it again on every deploy replaces the key the namespace's identities were hashed with. The hook deletes no key (ADR-0120), so a namespace keeps the key provisioning wrote.
- In `scripts/harness-config.test.mjs`, add a case that runs the push dry-run and fails when portcullis's secret names include an identity-hash key. This reproduces the cause without a cluster.
- In `integration/README.md`, take the key out of portcullis's row in "What's provisioned, per service", and say under "Regenerating placeholder secrets" that tower's provisioning, not the deploy, writes it.

Check that portcullis still boots on a fresh namespace before provisioning has pushed the key: `portcullis/crates/authstar-middleware/src/state.rs` warns and drops a generation whose secret is missing.

Leave `tenant-acme-session-key` and `tenant-acme-internal-key` alone unless T-0503 shows they break a second run too. Provisioning writes them as well, but replacing them does not lose an account. Say on the story's thread if they need the same change.

It waits for T-0503, because the fix depends on the cause that task confirms.

## Done when

- The deploy's push no longer lists an identity-hash key for portcullis, and the new case in `scripts/harness-config.test.mjs` fails without the change and passes with it.
- `integration/README.md` says who writes the key.
- `flai test` passes on the changed paths.

## Notes
