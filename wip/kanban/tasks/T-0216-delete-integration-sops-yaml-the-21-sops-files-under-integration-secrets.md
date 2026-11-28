---
id: T-0216
type: task
nature: improvement
title: Delete integration/.sops.yaml, the 21 SOPS files under integration/secrets/authstar/, and the two stale .gitignore lines
status: done
parent: S-0048
owner: bytepunx
created: 2026-11-28T00:01:42Z
updated: 2026-11-28T04:18:50Z
transitions:
  - to: ready
    at: 2026-11-28T04:18:44Z
    by: agent-S-0048
  - to: in-progress
    at: 2026-11-28T04:18:44Z
    by: agent-S-0048
  - to: done
    at: 2026-11-28T04:18:50Z
    by: agent-S-0048
stream: S-0048
tags: [integration, signet]
touches: [integration/.sops.yaml, integration/secrets/authstar/chronicle/clickhousePassword.yaml, integration/secrets/authstar/chronicle/rabbitmqUrl.yaml, integration/secrets/authstar/herald/dbConnectionString.yaml, integration/secrets/authstar/herald/operatorToken.yaml, integration/secrets/authstar/herald/rabbitmqUrl.yaml, integration/secrets/authstar/keep/credentialSalt.yaml, integration/secrets/authstar/keep/dbConnectionString.yaml, integration/secrets/authstar/keep/rabbitmqUrl.yaml, integration/secrets/authstar/keep/stripe-secret-key-acme.yaml, integration/secrets/authstar/keep/stripe-webhook-secret-acme.yaml, integration/secrets/authstar/lookout/rabbitmqUrl.yaml, integration/secrets/authstar/portcullis/tenant-acme-identity-hash-key-1.yaml, integration/secrets/authstar/portcullis/tenant-acme-internal-key.yaml, integration/secrets/authstar/portcullis/tenant-acme-provider-dex-client-secret.yaml, integration/secrets/authstar/portcullis/tenant-acme-session-key.yaml, integration/secrets/authstar/tower/contactHashPepper.yaml, integration/secrets/authstar/tower/dbConnectionString.yaml, integration/secrets/authstar/tower/default-provider-client-secret.yaml, integration/secrets/authstar/tower/operatorToken.yaml, integration/secrets/authstar/tower/rabbitmqUrl.yaml, integration/secrets/authstar/tower/tenant-acme-contact-hash-pepper.yaml, integration/.gitignore]
usage:
  source: log
  seconds: 6
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 1
      output: 248
      cache_read: 60068
      cache_write: 2245
      cost: 0.0343
---
# T-0216 Delete integration/.sops.yaml, the 21 SOPS files under integration/secrets/authstar/, and the two stale .gitignore lines

## Work

Since S-0031, `integration/scripts/provision.sh` and `scripts/kluster-signet-push.mjs` read every secret from `integration/scripts/lib-secrets.sh`, and nothing reads these files. Before deleting, confirm that again: search `integration/` and `scripts/` for a line outside a comment that reads `.sops.yaml` or `secrets/authstar/`, and stop and ask on the story's thread if one does.

Remove `integration/.sops.yaml` and the 21 files under `integration/secrets/authstar/` with `git rm`, so the folder goes with them. Remove the `.secrets/` and `.integration-repo-id` entries, with their comments, from `integration/.gitignore`, and the file itself if nothing is left in it. Before dropping `.secrets/`, check that no `integration/.secrets/` exists in the main checkout or this worktree: it held a deploy key's private half, which must never be committed, so keep that line if one does and say why in the story's `## Decisions`.

This task waits for none: it shares no path with the comment and docs task, so the two run together.

## Done when

- `git ls-files integration/.sops.yaml integration/secrets` lists nothing.
- `integration/.gitignore` no longer names `.secrets/` or `.integration-repo-id`, or the story's `## Decisions` says why `.secrets/` stays.
- `flai test integration/scripts/provision.sh` passes the `harness` tier.

## Notes
