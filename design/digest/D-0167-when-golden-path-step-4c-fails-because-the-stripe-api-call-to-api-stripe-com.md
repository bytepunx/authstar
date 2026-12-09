---
id: D-0167
title: "When golden-path step 4c fails because the stripe_api call to api.stripe.com exits 6 (curl could not resolve the host), it is a transient DNS failure outside the story: rerun the checks at the same commit"
kind: cause
sources: [S-0096]
topics: [kluster, integration, testing, keep, all]
paths: [integration/scripts/scenario-golden-path.sh]
date: 2026-12-08
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0167 When golden-path step 4c fails because the stripe_api call to api.stripe.com exits 6 (curl could not resolve the host), it is a transient DNS failure outside the story: rerun the checks at the same commit

S-0096 met it on 2026-12-08. Its narrative's Decisions: "The checks run at 21:35 on the fresh deploy failed at golden-path step 4c, where the stripe_api call to api.stripe.com exited 6 (curl could not resolve the host). That is a transient DNS failure outside S-0096. The name resolved again, so I asked kluster_checks to rerun at the same commit, and the rerun passed."

So when step 4c fails with curl's exit 6 on `api.stripe.com`, the story's code is not the cause. Ask for the checks again with `kluster_checks` at the same commit, and say so on the checks thread. Do not commit an issue record on the branch to note it: that moves the head past the deploy and the close-out, which then must run again. S-0096's agent left it unrecorded for that reason.

The friction S-0096's agent left for the operator: `scenario-golden-path.sh`'s `stripe_api` does not retry a DNS lookup, as `scripts/kluster-build.sh` does since I-0053 (D-0097). No issue records it yet.

Source: S-0096 (`wip/archive/agents/S-0096.md` § Decisions).
