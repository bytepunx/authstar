---
id: T-0259
type: task
nature: remediation
title: Close I-0053 naming the DNS-failure retry that fixed it
status: backlog
parent: S-0062
owner: bytepunx
created: 2026-11-28T22:02:40Z
updated: 2026-11-28T22:02:40Z
transitions: []
stream: S-0062
tags: [issues]
touches: [design/issues/I-0053-kluster-build-sh-does-not-retry-a-base-image-pull-that-fails-on-a-dns-lookup-no.md, design/issues/summary.md]
after: [T-0258]
---
# T-0259 Close I-0053 naming the DNS-failure retry that fixed it

## Work

- Run `flai issue close I-0053 --reason "..."` in the story's worktree, the reason naming the lines added to the `transient` pattern in `scripts/kluster-build.sh` and the case in `scripts/test-kluster-build.sh` that reproduces the instance.
- It waits for T-0258: the reason names the fix and the test T-0258 writes, and the issue is closed only once they pass.

## Done when

- I-0053's status is closed with that reason, and `design/issues/summary.md` no longer lists it among the open issues.
- `flai check --strict` is clean for the story.

## Notes
