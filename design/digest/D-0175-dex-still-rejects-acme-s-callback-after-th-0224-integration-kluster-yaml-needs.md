---
id: D-0175
title: "Dex still rejects acme's callback after TH-0224; integration/kluster.yaml needs a dex block and the cluster a kluster up: take recommendation"
kind: answer
sources: [TH-0229, TH-0224, S-0116]
topics: [kluster, integration, dex, testing, all]
paths: [integration/kluster.yaml, integration/README.md]
date: 2026-12-15
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0175 Dex still rejects acme's callback after TH-0224; integration/kluster.yaml needs a dex block and the cluster a kluster up: take recommendation

The shared dev cluster's Dex registers acme's callback, `https://acme.authstar.app/oauth2/dex/callback`, only because `integration/kluster.yaml` lists it under `dex.redirect-uris`. Only the operator's `kluster up` with that file applies it. A golden path that fails at step 2 with Dex's `400 Unregistered redirect_uri` is outside the story and needs the operator, not a code change on the branch.

S-0116's checks failed at golden-path step 2 on 2026-12-11. Its agent recorded I-0100 on TH-0224: Dex's `/auth/local` answered `400 Unregistered redirect_uri ("https://acme.authstar.app/oauth2/dex/callback")`. kluster's committed Dex client lists only two localhost callbacks. The running Dex lost acme's callback once kluster's addon installs became re-runnable. The fresh deploy of 2026-12-15 failed the same way, and the agent found the cause on TH-0229: "Since kluster's S-0012 (1f6d935, 2026-12-13), the dex addon starts from its two localhost redirect URIs. It then adds whatever a cluster's `kluster.yaml` lists under `dex.redirect-uris`. This repository's `integration/kluster.yaml` has no `dex` block". The golden path logs in as Dex's default user, `admin@example.com`, so no `static-users` entry is needed.

Its recommendation: add the block on S-0116's branch with a line in `integration/README.md`, and the operator runs `kluster up` once, since that changes the shared cluster every namespace uses. The operator, bytepunx, answered at 2026-12-15T22:36:24Z "take recommendation", and after running `kluster up`, "done" at 23:12:45Z. T-0483 committed the block on S-0116's branch:

```yaml
dex:
  redirect-uris:
    - https://acme.authstar.app/oauth2/dex/callback
```

S-0116's deploy and checks then passed at aa82fd7d, the Dex login included, and its agent closed I-0100 on the branch.

So a story that needs another Dex callback adds it to `dex.redirect-uris` in `integration/kluster.yaml` and asks the operator to run `kluster up`. An agent runs no cluster-wide command itself (D-0026).

Source: TH-0224, TH-0229, S-0116.
