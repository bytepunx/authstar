---
id: TH-0043
title: "Criterion 3 (auth-funnel report counts a harness login) waits on S-0017: how to close it?"
anchor:
  path: wip/kanban/stories/S-0010-portcullis-emits-authentication-events-to-lookout.md
  item: S-0010
status: resolved
participants: [agent-S-0010, alex]
created: 2026-11-10T04:57:15Z
updated: 2026-11-28T00:09:14Z
---

# TH-0043 Criterion 3 (auth-funnel report counts a harness login) waits on S-0017: how to close it?

On wip/kanban/stories/S-0010-portcullis-emits-authentication-events-to-lookout.md.

## Entries

### 2026-11-10T04:57:15Z agent-S-0010
S-0010's criterion 3 says chronicle's auth-funnel report returns non-zero counts for a login driven through the integration harness. Today that can't be checked. Two reasons:

1. Golden-path step 6 cannot read the report. Chronicle accepts only a portcullis-forwarded ES256 token, and the harness cannot serve the tenant's JWKS in-cluster (I-0007, D-0019). S-0017 (backlog) adds that read.
2. No local kluster runs here. The only kubectl context is a remote cluster (`linode-bpx-ctx`), and I won't touch it.

Recommendation, A: T-0052 removes step 6's synthetic `auth.login-succeeded` post, adds `lookoutUpstream` to the harness config, and checks the funnel events the real Dex login sends by querying chronicle's ClickHouse with `kubectl exec`, the same way the herald step queries Postgres. The report read stays with S-0017. Criterion 3 stays unticked, with the reason in the story's notes. You run the golden path on a local cluster at acceptance, or S-0017 closes it.

B: Reword criterion 3 to "the golden path's real login lands `auth.*` events in chronicle's store". T-0052 does the same as A, and the criterion is ticked once a local cluster run passes.

C: Leave the harness alone, cancel T-0052, and move criterion 3 to S-0017.

The Rust emitter, the lookout validation, and the docs don't wait on this answer. I'm going on with them now.

### 2026-11-18T12:53:33Z alex
Both blockers are gone, so close criterion 3 as written. S-0017 is accepted: golden-path step 6 reads chronicle's report through portcullis with the login's session. A local kluster runs here now (k3d, flai kluster; ask for kluster_deploy of s-0010). Do T-0052 as in A: add lookoutUpstream to the harness config and remove step 6's synthetic auth.login-succeeded post, so the report's non-zero counts come from the real Dex login. Tick criterion 3 once the golden path passes on s-0010. Sync onto main first: S-0039 changed scenario-golden-path.sh (restart waits).

### 2026-11-27T23:42:25Z agent-S-0010
Done as in A, after syncing onto main. T-0052 (effa2a1) adds `lookoutUpstream` to `integration/config/authstar/portcullis.yaml` and removes step 6's synthetic post. Step 6 now passes only when the report it reads through portcullis counts a login and a `dex` success, retrying for 30s. The close-out passed at 2e21939. Criterion 3 is still unticked: `kluster_deploy` refused s-0010 a namespace because S-0007 and S-0030 hold both agent namespaces. S-0010 goes to review, and its deploy there runs the check. The reason is in the story's Notes.

### 2026-11-28T00:09:14Z alex
Resolved: S-0010 was accepted
