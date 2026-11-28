---
id: T-0258
type: task
nature: remediation
title: kluster-build.sh retries a build that fails on a DNS lookup, with a fake-docker case that reproduces I-0053
status: done
parent: S-0062
owner: bytepunx
created: 2026-11-28T22:02:35Z
updated: 2026-11-28T22:30:06Z
transitions:
  - to: ready
    at: 2026-11-28T22:29:34Z
    by: agent-S-0062
  - to: in-progress
    at: 2026-11-28T22:29:34Z
    by: agent-S-0062
  - to: done
    at: 2026-11-28T22:30:06Z
    by: agent-S-0062
stream: S-0062
tags: [scripts, kluster]
touches: [scripts/kluster-build.sh, scripts/test-kluster-build.sh, scripts/README.md]
usage:
  source: log
  seconds: 32
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 9
      output: 1448
      cache_read: 466289
      cache_write: 21575
      cost: 0.2949
---
# T-0258 kluster-build.sh retries a build that fails on a DNS lookup, with a fake-docker case that reproduces I-0053

## Work

- In `scripts/test-kluster-build.sh`, add a fake mode that fails the first `docker build` with I-0053's line (`failed to resolve source metadata for gcr.io/distroless/cc-debian12:latest: ... dial tcp: lookup gcr.io: no such host`) and passes the second, and a case asserting exit 0, two calls, and one listed image. Run it against the current script first and see it fail, which reproduces I-0053.
- In `scripts/kluster-build.sh`, add the resolver's failure lines to the `transient` pattern: `no such host`, `Temporary failure in name resolution`, and `server misbehaving`. Name DNS lookups and I-0053 in the header comment and in the comment above the pattern.
- In `scripts/README.md`, add the DNS lookup failure to the `kluster-build.sh` row's list of retried failures and the new case to the `test-kluster-build.sh` row.
- It waits for no task: it is the story's first layer.

## Done when

- `scripts/test-kluster-build.sh` passes with the new case, and the new case fails against the script as it was before the change.
- `flai test scripts/kluster-build.sh scripts/test-kluster-build.sh` passes.
- `scripts/README.md` names the DNS lookup failure among the retried ones.

## Notes
