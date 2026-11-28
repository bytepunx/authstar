---
id: S-0048
type: story
nature: improvement
title: "integration/.sops.yaml and integration/secrets/authstar/** are committed but nothing reads them since provision.sh pushes from the checkout"
status: done
owner: bytepunx
created: 2026-11-27T23:29:07Z
updated: 2026-11-28T21:45:34Z
transitions:
  - to: ready
    at: 2026-11-28T04:10:02Z
    by: alex
  - to: in-progress
    at: 2026-11-28T04:17:59Z
    by: agent-S-0048
  - to: review
    at: 2026-11-28T04:21:22Z
    by: agent-S-0048
  - to: in-progress
    at: 2026-11-28T04:41:09Z
    by: flai
  - to: review
    at: 2026-11-28T06:24:25Z
    by: agent-S-0048
  - to: done
    at: 2026-11-28T21:45:34Z
    by: alex
tags: [integration, signet]
topics: [integration, signet]
touches: [integration/.sops.yaml, integration/secrets/authstar/chronicle/clickhousePassword.yaml, integration/secrets/authstar/chronicle/rabbitmqUrl.yaml, integration/secrets/authstar/herald/dbConnectionString.yaml, integration/secrets/authstar/herald/operatorToken.yaml, integration/secrets/authstar/herald/rabbitmqUrl.yaml, integration/secrets/authstar/keep/credentialSalt.yaml, integration/secrets/authstar/keep/dbConnectionString.yaml, integration/secrets/authstar/keep/rabbitmqUrl.yaml, integration/secrets/authstar/keep/stripe-secret-key-acme.yaml, integration/secrets/authstar/keep/stripe-webhook-secret-acme.yaml, integration/secrets/authstar/lookout/rabbitmqUrl.yaml, integration/secrets/authstar/portcullis/tenant-acme-identity-hash-key-1.yaml, integration/secrets/authstar/portcullis/tenant-acme-internal-key.yaml, integration/secrets/authstar/portcullis/tenant-acme-provider-dex-client-secret.yaml, integration/secrets/authstar/portcullis/tenant-acme-session-key.yaml, integration/secrets/authstar/tower/contactHashPepper.yaml, integration/secrets/authstar/tower/dbConnectionString.yaml, integration/secrets/authstar/tower/default-provider-client-secret.yaml, integration/secrets/authstar/tower/operatorToken.yaml, integration/secrets/authstar/tower/rabbitmqUrl.yaml, integration/secrets/authstar/tower/tenant-acme-contact-hash-pepper.yaml, integration/.gitignore, scripts/harness-config.test.mjs, integration/README.md, docs/contributors/index.md, integration/scripts/lib-secrets.sh, integration/config/authstar/chronicle.yaml, integration/config/authstar/herald.yaml, integration/config/authstar/keep.yaml, integration/config/authstar/lookout.yaml, integration/config/authstar/portcullis.yaml, integration/config/authstar/tower.yaml, integration/manifests/01-db-init-job.yaml, integration/manifests/13-lookout.yaml, integration/manifests/14-chronicle.yaml, design/issues/I-0042-integration-sops-yaml-and-integration-secrets-authstar-are-committed-but.md, design/issues/summary.md, design/issues/I-0046-tower-crashes-on-an-unhandled-pg-error-event-when-the-shared-postgres-drops-its.md, design/issues/I-0052-kluster-build-sh-does-not-retry-a-base-image-pull-that-fails-on-a-dns-lookup-no.md, design/issues/I-0054-tower-s-redeeminvite-accepts-the-invite-before-it-grants-its-roles-and.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 6419
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 5
      work: 388
  models:
    - model: claude-opus-5-5
      input: 816
      output: 68850
      cache_read: 101939475
      cache_write: 358371
      cost: 24.5898
  strategic:
    - kind: planner
      seconds: 172
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 26
          output: 116
          cache_read: 562514
          cache_write: 62090
          cost: 0.0374
        - model: claude-opus-5-5
          input: 112
          output: 17949
          cache_read: 4668841
          cache_write: 193184
          cost: 2.605
    - kind: orchestrator
      seconds: 155
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 100
          output: 818
          cache_read: 2946286
          cache_write: 402841
          cost: 3.6581
cost_of_delay:
  inputs:
    time_lost_per_cycle: 4m
    by: flai
    at: 2026-11-27T23:29:07Z
  value: 10
  by: planner-S-0048
  at: 2026-11-28T00:01:16Z
forecast:
  duration: 45m
  delivery: 2026-11-29T04:06:00Z
  basis: "Its own forecast of 45m; 16th in the pull order with an in-progress limit of 4, behind S-0029, S-0032, S-0033, S-0034, S-0035, S-0036, S-0037, S-0040, S-0041, S-0042, S-0043, S-0044, S-0045, S-0046 and S-0047."
  by: flai
  at: 2026-11-28T03:26:06Z
finalized:
  by: alex
  at: 2026-11-28T04:09:43Z
---
# S-0048 integration/.sops.yaml and integration/secrets/authstar/** are committed but nothing reads them since provision.sh pushes from the checkout

## Goal

This story remediates [I-0042](../../../design/issues/I-0042-integration-sops-yaml-and-integration-secrets-authstar-are-committed-but.md), "integration/.sops.yaml and integration/secrets/authstar/** are committed but nothing reads them since provision.sh pushes from the checkout". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0042 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0042 is closed with `flai issue close I-0042 --reason` saying what fixed it

## Tasks
- T-0216 Delete integration/.sops.yaml, the 21 SOPS files under integration/secrets/authstar/, and the two stale .gitignore lines
- T-0217 Reword the comments and docs that point at integration/.sops.yaml or integration/secrets/authstar/
- T-0218 Regression test: no SOPS file is committed under integration/ and no harness script reads one
- T-0219 Close I-0042 with the reason naming the deletion and the regression test

## Notes

Cost of delay inputs set by flai from I-0042. time_lost_per_cycle 4m: 5m per occurrence × 1 occurrence ÷ 1.3 cycles of 168h (first reported 2026-11-18T13:05:33Z, 9.4 days before this story).

### Kluster

The first review's checks (TH-0104) and three redeploys before this review all failed, each for a cause outside S-0048, which changes no service:

| Run | Failure | Issue |
|-----|---------|-------|
| checks at ae2d68d, 04:37Z | Postgres refused tower during the login (ECONNREFUSED) | I-0046, bumped |
| deploy at 37e70a4, 05:02Z | portcullis image build could not resolve gcr.io; not retried | I-0052 |
| checks at 14edc12, 05:14Z | login passed; billing and analytics steps 403, the first-admin invite spent without its grants by the first run | I-0054 |
| checks on a fresh namespace at 59ce920, 06:11Z | tower hung on resolve, then crashed: "Connection terminated unexpectedly" | I-0046, bumped |

Steps 1 and 5 passed in every run that reached them. s-0048 was torn down at 06:23Z so the review's deploy runs fresh. Both criteria were verified without a cluster: the deleted files had no reader, and the harness tier's new tests fail against main's tree and pass on the branch. TH-0104 resolves once a checks run passes.

### Planning

Proposed solution, from I-0042's one instance: delete `integration/.sops.yaml` and the 21 SOPS files under `integration/secrets/authstar/`, drop the `.secrets/` and `.integration-repo-id` lines from `integration/.gitignore`, and guard it with a regression test in `scripts/harness-config.test.mjs`. Since S-0031, `integration/scripts/provision.sh` and `scripts/kluster-signet-push.mjs` read every secret from `integration/scripts/lib-secrets.sh`, and no script reads, writes, or registers those files. Then reword the comments and docs that still point at the deleted paths, and close I-0042.

Touches, where each came from:

| Touch | Source |
|-------|--------|
| `integration/.sops.yaml`, the 21 files under `integration/secrets/authstar/` | design: I-0042 names them; co-change from `flai touches suggest` lists them too |
| `integration/.gitignore` | design: I-0042 names its two lines |
| `scripts/harness-config.test.mjs` | layout: the `harness` tier's test, which already guards I-0014 the same way |
| `integration/README.md` | co-change; its Directory layout and § Secret values live in `lib-secrets.sh` describe the files |
| `docs/contributors/index.md` | layout: its table calls `integration/` home to "SOPS-encrypted secrets" |
| `integration/scripts/lib-secrets.sh`, `integration/config/authstar/{chronicle,herald,keep,lookout,portcullis,tower}.yaml`, `integration/manifests/{01-db-init-job,13-lookout,14-chronicle}.yaml` | layout: comments there name `secrets/authstar/...` or `.sops.yaml` paths this story deletes |
| `design/issues/I-0042-...md`, `design/issues/summary.md` | design: criterion 2's `flai issue close` writes them |

No folder touch: every file is named. No `after`: the story reads only S-0031's output, which is accepted and on main.

Figures:

- Forecast: `flai forecast` gave 1h17m from size 40. Set to 45m, because 21 of the 38 touches are files one `git rm` deletes, so the size overstates the work. Delivery kept at flai's 2026-11-29T21:30:00Z, which the 17th place in the pull order sets.
- Cost of delay: 10 USD a week, as `flai cod` works it from flai's input of 4m lost per 168h cycle at 150 USD an hour. It stands: the issue's 5m cost per occurrence is small, and nothing else waits on it.
- 2026-11-28T04:41:09Z: moved to in-progress: flai serve's checks of S-0048 against its kluster namespace ended failed, at the check golden-path, at commit ae2d68dbfe45
