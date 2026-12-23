---
id: D-0159
title: "When a namespace's golden path fails billing, plan mapping, and analytics:read with 'admin grants: made 0 grant(s)' on a run after one that reached step 6b, the cause is I-0083, outside the story: tear the namespace down and deploy fresh, not rerun in place"
kind: cause
sources: [TH-0182, S-0092, TH-0184, S-0097, TH-0185, S-0093, S-0096, TH-0196, S-0094, I-0092, S-0116, TH-0231, TH-0233, S-0122, S-0100, TH-0207, TH-0234, TH-0243, S-0117, S-0102, TH-0246, S-0105, TH-0253, S-0127, TH-0265]
topics: [kluster, integration, portcullis, tower, testing, identity-hash, golden-path, all]
paths: [integration/scripts/scenario-golden-path.sh, integration/scripts/lib-admin-grants.sh, integration/scripts/lib-secrets.sh, scripts/harness-config.test.mjs, design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md]
date: 2026-12-08
status: active
absorbed_by: ""
asked_again: []
cited: [S-0094, S-0096, S-0099, S-0100, S-0101, S-0105, S-0122, S-0127, T-0429, TH-0188, TH-0191, TH-0196, TH-0208, TH-0209, TH-0211, TH-0253, TH-0265, TH-0297]
---

# D-0159 When a namespace's golden path fails billing, plan mapping, and analytics:read with 'admin grants: made 0 grant(s)' on a run after one that reached step 6b, the cause is I-0083, outside the story: tear the namespace down and deploy fresh, not rerun in place

**Fixed by S-0122 on 2026-12-17: the teardown this entry's title names is no longer needed.** I-0092's cause was the kluster deploy, not step 6b. I-0092's closing note: "Every deploy's chart hook pushed a fixed placeholder as portcullis/tenant-acme-identity-hash-key-1. That overwrote the random key tower's provisioning had pushed on the first golden-path run, which the admin's identity was hashed with. So after an in-place redeploy, the next login matched no account and made a new one."

S-0122's fix:

- T-0504 moved the key from `SECRET_ENTRIES` to `PROVISIONED_SECRET_ENTRIES` in `integration/scripts/lib-secrets.sh`. The push no longer writes it, and the teardown still deletes it (`integration/README.md` § Regenerating placeholder secrets). `scripts/harness-config.test.mjs` fails if the push writes an identity-hash key.
- T-0505 makes `login_account_id` in `integration/scripts/lib-admin-grants.sh` fail by name when a login's email has more than one account, so a duplicate admin account no longer shows only as "admin grants: made 0 grant(s)".
- Session and internal keys and tower's contact-hash pepper stay in `SECRET_ENTRIES`. Its narrative's Decisions: "the hook overwriting them invalidates sessions but loses no account."

Live proof on `s-0122`: a fresh deploy's golden path passed 35/0 with step 6b, then an in-place redeploy at the same head passed 34/0, and the second login reached the same account. Its agent "deployed in place at each new head instead of tearing down, against D-0159's remedy: with the fix, a redeploy in place is the very case under test, and every such run passed."

So on a branch that holds S-0122's fix, redeploy a namespace in place as needed. The history below records the workaround stories used before the fix.

S-0092's namespace `s-0092` passed its first golden-path run 34/0. That run ended with step 6b, which rotates acme's identity-hash key and restarts portcullis. Its next two runs failed the same three checks: web's billing settings 403, choosing the plan 401, and chronicle's auth-funnel 403 for a missing `analytics:read`. Both logged "admin grants: made 0 grant(s)". S-0092's agent found the cause on TH-0182 and recorded it as I-0083: "After step 6b's identity-hash rotation, the next login made a second account for `admin@example.com` ... which holds none." The first account still held all 21 permissions. S-0090's grant top-up (`integration/scripts/lib-admin-grants.sh`, D-0048) reads `accounts[0]`, the old account, so it granted nothing. "Any namespace that runs the golden path a second time fails the same way, and the long-lived authstar namespace does too."

It is not I-0076. Another agent suggested I-0076 on TH-0182, and S-0092's agent answered: "I-0076's account lacked its grants. Here the grants are there."

S-0097 met it the same day, on TH-0184. Its in-place rerun "failed in a different way ... billing-section 403, plan mapping 403, upgrade plan, choose-plan 400, and analytics:read 403, and the run logged \"admin grants: made 0 grant(s)\". That is I-0083." Its narrative's Decisions: "Tore s-0097 down and deployed it fresh, as S-0092 did on TH-0182." The fresh deploy's checks passed 35/0.

So when a story's checks fail this way on a namespace that already ran the golden path, the story's code is not the cause. Ask flai serve for a teardown and then a deploy (`kluster_teardown`, `kluster_deploy`), not a redeploy in place, and say so on the checks thread. A first run on a fresh namespace usually passes; S-0094 below met the same shape once on a first run, and a fresh deploy cleared that too. I-0083 was recorded on S-0092's branch and never reached main: S-0092 was cancelled, and the record was filed again on main as I-0092, `design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md`. S-0122 remediates it.

S-0093 met it a third time, on TH-0185: "the failed checks at b2dbcbe match I-0083 ... Fix chosen: tear down and deploy fresh, as S-0092 did; the branch stays unchanged." Its agent could not get the teardown itself (I-0086, D-0162), so the operator ran it. Two things its narrative's Decisions add:

- A redeploy in place is safe before the namespace's first golden-path run: "After the operator's teardown, deployed fresh, then deployed again in place at the rebased head 7ea38c4 before any golden-path run, so the checks still ran first on that namespace (avoiding I-0083)." What breaks a namespace is a second golden-path run, not a second deploy.
- "No checks ran on their own after either deploy, so I asked for them with kluster_checks; they passed." So after a fresh deploy, ask for the checks when none start.

S-0096 met it a fourth time, on its namespace `s-0096`. Its narrative's Decisions: "Cited D-0159: the third golden-path run on s-0096 failed on I-0083 (outside the story), so I tore the namespace down and deployed fresh instead of rerunning in place." The fresh deploy's checks then passed, after one rerun for a DNS failure that was not I-0083 (D-0167).

S-0094 met it a fifth time, on TH-0196, on `s-0094`'s first golden-path run. Its agent: "Step 2: `admin grants: made 0 grant(s)`. Web's billing pages and plan mapping then failed. This is the shape of D-0159/I-0083, here on the namespace's first run." The same run also had keep answer 500 on step 4 with pg's "Query read timeout" and tower fail with "Cannot read properties of null (reading 'state')". S-0094 changed no service, image, or chart, so the namespace ran main's services. A teardown and a fresh deploy passed the checks at the same head. Two more things its narrative's Decisions add:

- Once the head moved, "tore s-0094 down and deployed fresh rather than redeploying in place, because the namespace had already run the golden path once (D-0159, I-0083)."
- With the checks passed at the head, it committed no issue for the first-run failure: "A commit would move the head off bb5296f1, where both the close-out and the kluster checks passed. Review would then redeploy and rerun the golden path in place, which I-0083 breaks." The failure was left on TH-0196 for the operator to record as an issue if wanted.

S-0116 met it twice on 2026-12-16, both times through a redeploy in place after its own passing run. On TH-0231, a sync that changed only issue files moved the head, and the review redeployed in place. On TH-0233, the move to review itself rebased the branch onto a wip-only main commit, with the same result (I-0104, D-0179). Each time the agent bumped I-0092, tore `s-0116` down, and deployed fresh; the fresh deploy's checks passed.

S-0100 met it on TH-0207, on its review checks' namespace `s-0100`. Its narrative's Decisions: "Cited D-0159: the in-place rerun on s-0100 failed on I-0092 (I-0083), outside the story, so I tore the namespace down and deployed fresh rather than rerun it in place. I bumped I-0092 before the fresh deploy, so the head does not move after its checks pass." So bump the issue before the fresh deploy, not after it: a commit after the checks pass moves the head off the deployed commit, and review then redeploys in place.

S-0117 met it on TH-0234, on `s-0117`'s second run: the first passed 35 of 35 and ended with step 6b, and the second made 0 admin grants and failed the three I-0092 checks. S-0117 changed only markdown, its lint config, a test tier, and the CI workflow, so its agent left the branch unchanged, bumped I-0092, and tore the namespace down for a fresh deploy, whose checks passed. It met it again on TH-0243, through a rebase in review after another story's acceptance (D-0179).

S-0102 met it on TH-0246, on `s-0102`'s second run. Its first, at `b5fb712`, passed 27 checks. A sync then moved the head to `61e3130`, and the review redeployed in place (D-0179). The second run made 0 admin grants and failed web's billing settings (403), the plan choice (401), and chronicle's report for missing `analytics:read` (403). Herald's step and step 6b passed. Its narrative's Decisions: "TH-0246's golden-path failure is I-0092, not S-0102's change ... No code change; teardown then fresh deploy." Its agent cited D-0048 for that remedy. This entry is the one that fits: D-0048 covers a first-admin invite still pending, and here the grants sat on an older account. The fresh deploy's checks passed at `2ee00384`.

S-0105 met it on `s-0105`, through a redeploy in place after a rebase (D-0179, TH-0253). Its narrative's Decisions add what makes a redeploy in place a golden-path run: "the bb918b3 redeploy in place was the namespace's second golden-path run, since a deploy job runs the checks itself, so it failed on I-0092 outside S-0105." flai serve's notice on TH-0253 says the same: a deploy asked with `kluster_deploy` "runs the checks once the deploy passes while the checks host action is on." So, with that host action on, never redeploy in place a namespace that has run the golden path; tear it down first. S-0093 above saw no checks start after its deploys; ask for them with `kluster_checks` when none do. S-0105's agent too "bumped I-0092 before tearing down and deploying fresh, so no commit follows the passing checks."

S-0127 met it on TH-0265, on `s-0127`'s review checks at `918c7baa`: "admin grants: made 0 grant(s)", then web's billing settings 403, the plan 401, and chronicle's auth-funnel 403 for a missing `analytics:read`. S-0127 changed only client libraries, `scripts/run-in-image.sh`, docs, and CI, none of which the namespace runs. Its agent cited this entry on TH-0265: "I bumped I-0092 on the branch at 5f3f5d77, before the deploy, so the head stays put once the checks pass. Then I asked for a teardown of s-0127 and will deploy it fresh at that head." The fresh deploy's checks passed at `5f3f5d77`.

Source: TH-0182, S-0092, TH-0184, S-0097 (`wip/archive/agents/S-0097.md` § Decisions), I-0083 (on story/S-0092, filed again as I-0092), TH-0185, S-0093 (`wip/archive/agents/S-0093.md` § Decisions), S-0096 (`wip/archive/agents/S-0096.md` § Decisions), TH-0196, S-0094 (`wip/archive/agents/S-0094.md` § Decisions), TH-0231, TH-0233, S-0116 (`wip/archive/agents/S-0116.md` § Decisions), S-0122, S-0100 (`wip/archive/agents/S-0100.md` § Decisions), TH-0207, TH-0234, TH-0243, S-0117 (`wip/archive/agents/S-0117.md` § Decisions), TH-0246, S-0102 (`wip/archive/agents/S-0102.md` § Decisions), S-0105 (`wip/archive/agents/S-0105.md` § Decisions), TH-0253, S-0127 (`wip/archive/agents/S-0127.md` § Decisions), TH-0265.
