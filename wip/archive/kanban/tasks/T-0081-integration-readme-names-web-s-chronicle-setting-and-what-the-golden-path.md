---
id: T-0081
type: task
nature: feature
title: Integration README names web's chronicle setting and what the golden path proves of the funnel
status: done
parent: S-0012
owner: bytepunx
created: 2026-11-06T18:10:39Z
updated: 2026-11-28T00:37:33Z
transitions:
  - to: ready
    at: 2026-11-28T00:34:52Z
    by: agent-S-0012
  - to: in-progress
    at: 2026-11-28T00:34:52Z
    by: agent-S-0012
  - to: done
    at: 2026-11-28T00:37:33Z
    by: agent-S-0012
stream: S-0012
tags: [integration]
touches: [integration/README.md]
after: [T-0059, T-0078]
usage:
  source: log
  seconds: 161
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 20
      output: 5372
      cache_read: 1758566
      cache_write: 20916
      cost: 0.5983
---
# T-0081 Integration README names web's chronicle setting and what the golden path proves of the funnel

## Work

S-0010 already changed step 6 of `integration/scripts/scenario-golden-path.sh`. It posts no synthetic event, reads the auth-funnel report through portcullis with the token portcullis forwards, and fails unless `signupConversion.logins` and the dex successes are above zero. That is criterion 4's harness half, so the script does not change here.

The planner's extra assertion, that web's `/analytics` answers 200 through portcullis, is dropped from this story. Web cannot yet verify a token portcullis forwards in-cluster: it has no `hostAliases`, `tls-front` sidecar, or harness CA, and its `INTERNAL_JWT_JWKS_URL` names a host with no in-cluster DNS (`integration/README.md`, "Herald and web still cannot verify a portcullis-forwarded token in-cluster"). S-0007 adds that wiring to `16-web.yaml`. Adding it here as well would duplicate S-0007's change.

- In `integration/README.md`'s bundle-key table, add `chronicleBaseUrl` to web's row. Correct the row's claim that web has no `@bytepunx/signet-client` dependency: web's `package.json` has one, and `web/src/lib/server/config.ts` reads the bundle in signet mode.
- Under the item saying web cannot verify a forwarded token in-cluster, say that web's Overview and Analytics read chronicle with that token. Say the golden path does not fetch them until web can verify the token.

## Done when

- [ ] `integration/README.md` lists `chronicleBaseUrl` for web and says what the golden path does not yet exercise of web's reads.
- [ ] The markdown lint passes on it through `flai test`.

## Notes

The kluster deploy was refused: S-0007 and S-0030 hold both agent namespaces (D-0072). The review's deploy runs step 6 live at this branch's head.
