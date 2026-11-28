---
id: I-0042
title: "integration/.sops.yaml and integration/secrets/authstar/** are committed but nothing reads them since provision.sh pushes from the checkout"
class: efficiency
status: closed
count: 1
cost: 5m
first_reported: 2026-11-18T13:05:33Z
last_reported: 2026-11-18T13:05:33Z
updated: 2026-11-28T04:20:34Z
---

# I-0042 integration/.sops.yaml and integration/secrets/authstar/** are committed but nothing reads them since provision.sh pushes from the checkout

## Description
integration/.sops.yaml and integration/secrets/authstar/** are committed but nothing reads them since provision.sh pushes from the checkout

## Instances

### 2026-11-18T13:05:33Z
Story: S-0031.
S-0031's T-0155 made integration/scripts/provision.sh push each secret from lib-secrets.sh through SyncBundle, so the SOPS-encrypted files under integration/secrets/authstar/ (21 files) and integration/.sops.yaml, which existed only for the retired git sync from bytepunx/authstar-integration, are no longer read by any script. integration/.gitignore still lists .secrets/ and .integration-repo-id. S-0031 left them in place, since deleting files it did not create needs the operator, and its README says they are unused. Remove them, and the two .gitignore lines, in a small cleanup.

## Remediation

Story S-0048 remediates this issue, created from it at 2026-11-27T23:29:07Z.
Closed 2026-11-28T04:20:34Z: S-0048 deleted integration/.sops.yaml, the 21 SOPS files under integration/secrets/authstar/ and the stale integration/.gitignore (6809df9), and pointed the comments and docs that named them at integration/scripts/lib-secrets.sh (970f721). Two harness-tier tests in scripts/harness-config.test.mjs now fail if a SOPS file is committed under integration/ or a harness script reads .sops.yaml or secrets/authstar/ (b1a076d); the first fails against main's tree.
