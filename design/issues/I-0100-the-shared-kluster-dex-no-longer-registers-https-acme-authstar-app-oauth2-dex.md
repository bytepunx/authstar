---
id: I-0100
title: "The shared kluster Dex no longer registers https://acme.authstar.app/oauth2/dex/callback, so every golden path fails its Dex login at step 2"
class: blocker
status: closed
count: 2
cost: 30m
first_reported: 2026-12-11T07:54:24Z
last_reported: 2026-12-15T21:35:13Z
updated: 2026-12-15T23:17:31Z
---

# I-0100 The shared kluster Dex no longer registers `https://acme.authstar.app/oauth2/dex/callback`, so every golden path fails its Dex login at step 2

## Description
The shared kluster Dex no longer registers `https://acme.authstar.app/oauth2/dex/callback`, so every golden path fails its Dex login at step 2

## Instances

### 2026-12-11T07:54:24Z
Story: S-0116.
S-0116's review checks at 4df7002 (logs .flai-cache/checks/S-0116-20261211T074228Z.log and S-0116-20261211T075119Z.log) both failed at golden-path step 2, line 322: Dex's /auth/local answered with no Location. Reproduced from inside s-0116 (node http in the herald pod): portcullis /oauth2/dex/login 302 to Dex /auth; Dex 302 to /auth/local; /auth/local answers 400 "Unregistered redirect_uri (\"`https://acme.authstar.app/oauth2/dex/callback`\")". The Dex login last passed in S-0113's checks at 2026-12-09T19:12Z. kluster's committed Dex config (bytepunx/kluster kluster-lib/addon/dex.go, static client authstar) lists only `http://localhost:8080/auth/callback` and `http://localhost:3000/callback`, and kluster's S-0009 (2026-12-10) made addon installs re-runnable over an existing Helm release, so the Dex the cluster now runs likely lost a callback that had been added outside that file. Nothing in this repository registers the callback. S-0116 changes only a test file's clippy attributes and two docs, so its deploy behaves as main's.

### 2026-12-15T21:35:13Z
Story: S-0116.
After TH-0224 was answered "Resolved." on 2026-12-15, S-0116's fresh deploy at 1db84e2 (job S-0116-deploy-20261215T212905Z, checks log .flai-cache/checks/S-0116-20261215T213252Z.log) failed at golden-path step 2 again, line 322. Reproduced in s-0116: Dex's /auth/local still answers 400 Unregistered redirect_uri for `https://acme.authstar.app/oauth2/dex/callback`. Since kluster's S-0012 (1f6d935, 2026-12-13), the dex addon adds to its two localhost defaults the redirect URIs a cluster's kluster.yaml lists under dex.redirect-uris; this repository's integration/kluster.yaml has no dex block, so no `kluster up` registers acme's callback. The golden path's login, `admin@example.com` / password, is Dex's default static user and needs no static-users entry.

## Remediation
Closed 2026-12-15T23:17:31Z: S-0116's T-0483 (aa82fd7d) lists `https://acme.authstar.app/oauth2/dex/callback` under dex.redirect-uris in integration/kluster.yaml, which kluster's dex addon adds to its static client authstar since kluster S-0012. The operator ran kluster up with it on 2026-12-15 (TH-0229), and S-0116's golden path then passed its Dex login at aa82fd7d (checks log .flai-cache/checks/S-0116-20261215T231600Z.log).
