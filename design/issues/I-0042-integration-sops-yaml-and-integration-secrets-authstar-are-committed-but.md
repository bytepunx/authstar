---
id: I-0042
title: "integration/.sops.yaml and integration/secrets/authstar/** are committed but nothing reads them since provision.sh pushes from the checkout"
class: efficiency
status: open
count: 1
cost: 5m
first_reported: 2026-11-18T13:05:33Z
last_reported: 2026-11-18T13:05:33Z
updated: 2026-11-27T23:29:07Z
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
