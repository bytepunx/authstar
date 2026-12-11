---
id: I-0100
title: "The shared kluster Dex no longer registers https://acme.authstar.app/oauth2/dex/callback, so every golden path fails its Dex login at step 2"
class: blocker
status: open
count: 1
cost: 40m
first_reported: 2026-12-11T07:54:24Z
last_reported: 2026-12-11T07:54:24Z
updated: 2026-12-11T07:54:24Z
---

# I-0100 The shared kluster Dex no longer registers https://acme.authstar.app/oauth2/dex/callback, so every golden path fails its Dex login at step 2

## Description
The shared kluster Dex no longer registers https://acme.authstar.app/oauth2/dex/callback, so every golden path fails its Dex login at step 2

## Instances

### 2026-12-11T07:54:24Z
Story: S-0116.
S-0116's review checks at 4df7002 (logs .flai-cache/checks/S-0116-20261211T074228Z.log and S-0116-20261211T075119Z.log) both failed at golden-path step 2, line 322: Dex's /auth/local answered with no Location. Reproduced from inside s-0116 (node http in the herald pod): portcullis /oauth2/dex/login 302 to Dex /auth; Dex 302 to /auth/local; /auth/local answers 400 "Unregistered redirect_uri (\"https://acme.authstar.app/oauth2/dex/callback\")". The Dex login last passed in S-0113's checks at 2026-12-09T19:12Z. kluster's committed Dex config (bytepunx/kluster kluster-lib/addon/dex.go, static client authstar) lists only http://localhost:8080/auth/callback and http://localhost:3000/callback, and kluster's S-0009 (2026-12-10) made addon installs re-runnable over an existing Helm release, so the Dex the cluster now runs likely lost a callback that had been added outside that file. Nothing in this repository registers the callback. S-0116 changes only a test file's clippy attributes and two docs, so its deploy behaves as main's.

## Remediation
