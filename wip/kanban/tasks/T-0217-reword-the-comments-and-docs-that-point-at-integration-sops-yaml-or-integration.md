---
id: T-0217
type: task
nature: improvement
title: Reword the comments and docs that point at integration/.sops.yaml or integration/secrets/authstar/
status: done
parent: S-0048
owner: bytepunx
created: 2026-11-28T00:01:52Z
updated: 2026-11-28T04:19:56Z
transitions:
  - to: ready
    at: 2026-11-28T04:18:44Z
    by: agent-S-0048
  - to: in-progress
    at: 2026-11-28T04:18:44Z
    by: agent-S-0048
  - to: done
    at: 2026-11-28T04:19:56Z
    by: agent-S-0048
stream: S-0048
tags: [integration, signet, docs]
touches: [integration/README.md, docs/contributors/index.md, integration/scripts/lib-secrets.sh, integration/config/authstar/chronicle.yaml, integration/config/authstar/herald.yaml, integration/config/authstar/keep.yaml, integration/config/authstar/lookout.yaml, integration/config/authstar/portcullis.yaml, integration/config/authstar/tower.yaml, integration/manifests/01-db-init-job.yaml, integration/manifests/13-lookout.yaml, integration/manifests/14-chronicle.yaml]
usage:
  source: log
  seconds: 72
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 18
      output: 4041
      cache_read: 978288
      cache_write: 36557
      cost: 0.5591
---
# T-0217 Reword the comments and docs that point at integration/.sops.yaml or integration/secrets/authstar/

## Work

T-0216 deletes `integration/.sops.yaml` and `integration/secrets/authstar/`. Make every current description of the harness stop pointing at them:

- `integration/README.md`: drop the `.sops.yaml` and `secrets/authstar/<service>/<name>.yaml` entries from § Directory layout, and replace the paragraph under § Secret values live in `lib-secrets.sh` that says they are no longer read with one sentence saying they were removed (I-0042). Leave the dated history sections, such as the `sops metadata not found` log, as they are: they record what happened then.
- `docs/contributors/index.md`: the `integration/` row says "SOPS-encrypted secrets"; say the placeholder secrets live in `integration/scripts/lib-secrets.sh`.
- Comments only, no value or key changes: `integration/scripts/lib-secrets.sh` (its header on the SOPS ciphertext under `secrets/authstar/`), `integration/config/authstar/{chronicle,herald,keep,lookout,portcullis,tower}.yaml`, and `integration/manifests/{01-db-init-job,13-lookout,14-chronicle}.yaml`. Where a comment names `secrets/authstar/<service>/<name>.yaml`, name the secret as `lib-secrets.sh` lists it, `<service>/<name>`, and where `tower.yaml` names `.sops.yaml`'s scope, say the push from the checkout sends this file as plain config.

This task waits for none: it shares no path with T-0216, so the two run together.

## Done when

- Outside dated history in `integration/README.md`, `git grep -n -E 'secrets/authstar|\.sops\.yaml' -- integration docs scripts` finds nothing but `scripts/harness-config.test.mjs`.
- No YAML key or value changed: `KLUSTER_DRY_RUN=1` `push_bundles` prints the same bundles before and after.
- `flai test` on the changed paths passes the `harness` tier and the markdown lint.

## Notes
