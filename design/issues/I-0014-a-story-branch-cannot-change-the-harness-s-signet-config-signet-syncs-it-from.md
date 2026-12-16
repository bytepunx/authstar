---
id: I-0014
title: "A story branch cannot change the harness's signet config: signet syncs it from bytepunx/authstar-integration's main, not the monorepo"
class: blocker
status: closed
count: 2
cost: 38m
first_reported: 2026-11-09T07:16:18Z
last_reported: 2026-11-09T20:54:10Z
updated: 2026-11-18T13:05:26Z
---

# I-0014 A story branch cannot change the harness's signet config: signet syncs it from bytepunx/authstar-integration's main, not the monorepo

## Description
A story branch cannot change the harness's signet config: signet syncs it from bytepunx/authstar-integration's main, not the monorepo

## Instances

### 2026-11-09T07:16:18Z
Story: S-0006.
S-0006 ran the golden path on the running authstar-integration cluster, using keep, portcullis, and web images built from story/S-0006. Step 4b got 503 "billing unavailable" because integration/config/authstar/portcullis.yaml has no keepUpstream. T-0095 adds it on the branch, but signet reads config only from the repo registered by integration/scripts/provision.sh: `git@github.com:bytepunx/authstar-integration.git`, branch main. The old pre-monorepo repo is still unarchived (D-0001, D-0006), and `signet bundle push` carries secrets but not config. The only way to get the change into the cluster is to push it to an external repo's main. On the same cluster, tower and herald also refuse the golden path's operator token, and tower answers that tenant self-service provisioning is disabled. Its provisioned state does not match integration/scripts/lib-secrets.sh: the deployments run s-0901 images, from work this project does not record.

### 2026-11-09T20:54:10Z
Story: S-0006.
With the operator's approval on TH-0031, S-0006 pushed keepUpstream to bytepunx/authstar-integration main (9de9df2). The kluster cluster `authstar-integration` turned out to have no signet repository registered (`signet repo list`: none), so that push does not reach it. Its bundle came in some other way, most likely `signet bundle push`, and that path is not recorded anywhere in this project. Changing one config field there means pushing a whole bundle, whose secrets this checkout cannot re-encrypt for the cluster's key.

## Remediation

Story S-0031 remediates this issue, created from it at 2026-11-14T09:55:08Z.
Closed 2026-11-18T13:05:26Z: Fixed by S-0031: integration/scripts/provision.sh no longer registers bytepunx/authstar-integration with signet (no deploy key, push, repo add or repo sync). It pushes each of the eight bundles from the checkout through SyncBundle with scripts/kluster-signet-push.mjs (push_bundles in integration/scripts/lib.sh), as story namespaces already did (D-0036), so a branch's change to integration/config/authstar/*.yaml reaches the cluster on its next push. scripts/harness-config.test.mjs, in the harness test tier, guards both. Archiving the old repository is left to the operator (D-0006).
