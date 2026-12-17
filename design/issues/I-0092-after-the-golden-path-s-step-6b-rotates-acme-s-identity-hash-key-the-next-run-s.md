---
id: I-0092
title: After the golden path's step 6b rotates acme's identity-hash key, the next run's login makes a second admin account with no grants, so a namespace's second golden-path run fails billing and analytics
class: defect
status: closed
count: 13
cost: 20m
first_reported: 2026-12-08T23:37:38Z
last_reported: 2026-12-17T10:35:23Z
updated: 2026-12-17T11:20:15Z
---

# I-0092 After the golden path's step 6b rotates acme's identity-hash key, the next run's login makes a second admin account with no grants, so a namespace's second golden-path run fails billing and analytics

## Description
After the golden path's step 6b rotates acme's identity-hash key, the next run's login makes a second admin account with no grants, so a namespace's second golden-path run fails billing and analytics

## Instances

### 2026-12-08T23:37:38Z
First recorded on story/S-0092 as I-0083 at 2026-12-07T22:59:27Z; S-0092 was cancelled on 2026-12-08, so the record is filed again on main. S-0092's namespace s-0092: the first golden-path run (22:31:56Z, before S-0090's top-up was on the branch) passed 34/0. It ended with step 6b, which rotates acme's identity-hash key, and portcullis restarted under the lock (S-0083). The next two runs, at dbb162ea and 33080a3b after the branch took S-0079 and S-0090 from main, failed the same 3 checks: web's billing settings 403 ("this account does not have access to the billing section"), choosing the plan 401, and chronicle's auth-funnel 403 (missing analytics:read). tower's operator API in s-0092 then listed two active accounts for `admin@example.com`: 00001MfgBBQpsk0YVpHAu0 with 21 permissions, and 00001MfhFT1QWXm0BCzuuO with none. S-0090's grant top-up (login_account_id in integration/scripts/lib-admin-grants.sh) takes accounts[0], the old account, so it made 0 grants while the session's account held none. So the login after a rotation is not reconciled to the existing account (ADR-0028's login-time reconciliation) but makes a new one. Likely trigger, not verified: since S-0083 portcullis restarts after the rotation and hashes the next login with the new generation, where before it kept the old key. Fresh namespaces pass (S-0079, S-0083, S-0090 each passed their run); any namespace that runs the golden path twice, the long-lived authstar namespace included, fails from the second run on. Outside S-0092's change, which touches no service or harness code.

### 2026-12-09T00:41:41Z
Story: S-0100.
S-0100's in-place redeploy at 78f3d5b (checks log .flai-cache/checks/S-0100-20261209T003801Z.log), after the review run at a9785a3 had reached step 6b, ended 24 passed, 3 failed: web's billing settings 403, choosing the plan 401, and chronicle's auth-funnel 403 for a missing analytics:read, with "admin grants: made 0 grant(s)". Same shape as D-0159. S-0100 changes no service.

### 2026-12-09T19:00:52Z
Story: S-0113.
S-0113's namespace s-0113 at 7c09bac: the review's checks run (S-0113-20261209T170709Z) passed 35 of 35. The second run in the same namespace (S-0113-20261209T185718Z, after S-0113 was sent back) made 0 admin grants and failed three checks: web's billing settings answered 403 "does not have access to the billing section", choosing the plan answered 401, and chronicle's report answered 403 "missing required permission: analytics:read". Torn down and redeployed to get a first run in a fresh namespace.

### 2026-12-16T00:10:14Z
Story: S-0116.
S-0116's namespace s-0116: the agent's deploy at aa82fd7 ran the golden path and passed (S-0116-20261215T231600Z), ending with step 6b. After the sync rebased the branch to 0c2931d (only issue files changed), the review deployed again in place and its checks run (S-0116-20261216T000645Z) made 0 admin grants and failed the same three checks: web's billing settings 403 "does not have access to the billing section", choosing the plan 401, and chronicle's report 403 "missing required permission: analytics:read". The review's redeploy in place of an already-checked namespace is what made it a second run.

### 2026-12-16T00:26:20Z
Story: S-0116.
S-0116 again: the review redeployed s-0116 in place at 75c94781 after a passing fresh run at 4b1215a3, and the second run (S-0116-20261216T002258Z) made 0 admin grants and failed billing settings 403, plan 401, analytics 403.

### 2026-12-16T02:14:37Z
Story: S-0117.
S-0117's namespace s-0117. The first checks run (S-0117-20261216T015418Z) passed 35 of 35 and ended with step 6b's identity-hash key rotation. The second run in the same namespace (S-0117-20261216T021108Z, at 12d3bb28, after a review redeploy in place) made 0 admin grants and failed the same three checks: web's billing settings 403 "does not have access to the billing section", choosing the plan 401, and chronicle's auth-funnel 403 "missing required permission: analytics:read". flai serve sent S-0117 back on TH-0234. S-0117 changes only markdown, lint config, and CI. Torn down and redeployed for a first run in a fresh namespace. The draft story for this issue is S-0122.

### 2026-12-16T03:06:34Z
Story: S-0117.
S-0117 again, on TH-0243. A fresh namespace passed its checks at ac560c4b, 35 of 35 (S-0117-20261216T024021Z), and S-0117 went to review. After S-0104's acceptance the branch was rebased in review to 6ade6636, and flai serve redeployed s-0117 in place. Its checks (S-0117-20261216T030310Z) were the namespace's second golden-path run: 0 admin grants, and billing 403, plan 401, and analytics 403 failed. So while I-0092 stands, a story in review is sent back each time main moves under it, whatever it changes, unless the namespace is torn down before the redeploy. S-0117 changes no service or harness file.

### 2026-12-16T03:20:34Z
Story: S-0102.
S-0102: the agent's deploy and golden path passed on s-0102 at b5fb712; after a sync rebased the branch to 61e3130 (wip and issue files only), the review redeployed s-0102 in place and its second golden-path run (checks log S-0102-20261216T031720Z) failed 3 of 27: the admin grant top-up made 0 grants, then web's billing settings answered 403 (no billing section), the plan choice 401, and chronicle's report 403 missing analytics:read. flai sent S-0102 back on TH-0246; a teardown and fresh deploy followed.

### 2026-12-16T05:13:05Z
Story: S-0105.
S-0105: after a teardown, the fresh deploy at 2168b5c ran the golden path as its own checks step (35/0). Its agent took the namespace for unrun and redeployed in place at bb918b3 after a sync. That deploy's checks were the namespace's second golden-path run and failed 24/3: "admin grants: made 0 grant(s)", then web billing 403, choose-plan 401, and chronicle analytics:read 403. A deploy job runs the checks itself, so any redeploy in place after a passing deploy is a second run.

### 2026-12-16T07:58:30Z
Story: S-0127.
S-0127's review checks on s-0127 at 918c7baa failed the golden path 24/3: 'admin grants: made 0 grant(s)', then web's billing settings 403, choosing the plan 401, and chronicle's auth-funnel 403 for missing analytics:read (TH-0265). S-0127 changes only client libraries, a script, docs, and CI, none of which the namespace runs. Remedy per D-0159: tear the namespace down and deploy fresh.

### 2026-12-17T09:10:18Z
Story: S-0112.
Found by S-0112. I-0092 also costs a story sent back from review its kluster namespace exemption, and so brings back I-0049. ADR-0349, in flai since system-flow S-0896, does not count a namespace kept from review against `kluster.agent_namespaces`. A story sent back for a failed golden-path check cannot keep its namespace, though: redeploying in place is the namespace's second golden-path run, which I-0092 fails. So it tears the namespace down and deploys fresh, and the fresh namespace counts. On 2026-12-16, S-0117 (sent back 03:06:04Z, torn down 03:23:38Z, fresh deploy queued 03:24:50Z) and S-0105 held both agent namespaces. S-0102, itself sent back at 03:20:09Z and torn down at 03:24:41Z, was then refused its deploy at 03:26:00Z. Its check was left to the review's deploy. I-0049 is closed on S-0896, with this trigger tracked here (operator, TH-0270).

### 2026-12-17T10:01:12Z
Story: S-0112.
S-0112's namespace s-0112. The review's first checks run (S-0112-20261217T091735Z) passed 35 of 35 and ended with step 6b's identity-hash key rotation. After S-0111's acceptance, the branch was rebased in review to b9ca20c3. flai serve redeployed s-0112 in place, and that second golden-path run (S-0112-20261217T095654Z) made 0 admin grants and failed three checks, 24 passed: web's billing settings 403, choosing the plan 401, and chronicle's auth-funnel 403 for missing analytics:read. S-0112 changes only `design/issues` files, and the send-back is TH-0273. The fix was a teardown and a fresh deploy.

### 2026-12-17T10:35:23Z
Story: S-0122.
S-0122's T-0503 confirmed the cause from the code. Step 6b is not it; an in-place redeploy is. On a namespace's first golden-path run, step 1's provisioning (tower/src/routes/provisioning.ts, while secretsProvisioned is false) pushes a random portcullis/tenant-acme-identity-hash-key-1, and the admin's identity is hashed with it. Every kluster deploy's chart hook pushes the same secret again with the fixed placeholder in integration/scripts/lib-secrets.sh (SECRET_ENTRIES, via scripts/kluster-signet-push.mjs), and SyncBundle overwrites a secret of the same name (ADR-0120). Provisioning does not run again, because the tenant is provisioned already. So after an in-place redeploy, portcullis hashes the next login under a key no identity was hashed with. None of the candidates it sends tower (ADR-0028) matches, and tower makes a new account. Step 6b only appends generation 2, whose secret the hook does not write; the candidate under generation 2 would not match either, since no login ran after the rotation. Every instance above had a deploy in front of its second run: the S-0117 log S-0117-20261216T021108Z, S-0116-20261216T000645Z, S-0102-20261216T031720Z, and S-0105's bb918b3 redeploy. A live run of the failure before the fix was not repeated; T-0506 runs the golden path twice around an in-place redeploy with the fix, step 6b included in the first run.

## Remediation

Story S-0122 remediates this issue, created from it at 2026-12-16T00:03:26Z.
Closed 2026-12-17T11:20:15Z: Fixed by S-0122. The cause was the kluster deploy, not step 6b. Every deploy's chart hook pushed a fixed placeholder as portcullis/tenant-acme-identity-hash-key-1. That overwrote the random key tower's provisioning had pushed on the first golden-path run, which the admin's identity was hashed with. So after an in-place redeploy, the next login matched no account and made a new one. T-0504 (e4dd1ff2) moves the key from SECRET_ENTRIES to PROVISIONED_SECRET_ENTRIES in integration/scripts/lib-secrets.sh: the push no longer writes it, and the teardown still deletes it. scripts/harness-config.test.mjs fails if the push writes an identity-hash key. T-0505 (94db07b5) makes login_account_id in integration/scripts/lib-admin-grants.sh fail by name if a login's email has more than one account. Live proof at 94db07b5 in s-0122: a fresh deploy's golden path passed 35/0 with step 6b (checks log S-0122-20261217T105701Z). An in-place redeploy at the same head then passed 34/0 (S-0122-20261217T111727Z). The second login reached the same account, 00001MzPIJ2KC4vu47ousi, and chronicle counted logins=2 signups=1.
