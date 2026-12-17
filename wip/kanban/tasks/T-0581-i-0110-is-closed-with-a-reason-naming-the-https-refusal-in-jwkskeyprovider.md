---
id: T-0581
type: task
nature: remediation
title: "I-0110 is closed with a reason naming the https:// refusal in jwksKeyProvider"
status: backlog
parent: S-0138
owner: bytepunx
created: 2026-12-16T08:44:14Z
updated: 2026-12-16T08:44:14Z
transitions: []
stream: S-0138
tags: [clients, typescript]
touches: [design/issues/I-0110-bytepunx-authstar-core-s-jwkskeyprovider-accepts-an-http-jwks-url-which-the.md, design/issues/summary.md]
after: [T-0580]
---
# T-0581 I-0110 is closed with a reason naming the https:// refusal in jwksKeyProvider

## Work

This task waits for T-0580: the issue is closed only once the fix it names is committed and its test passes.

- Run `flai issue close I-0110 --reason "<reason>"` in the story's worktree. The reason says that `jwksKeyProvider` refuses a URL that is not `https://` with `key-resolution-failed`, names the test in `clients/typescript/core/src/key-providers.test.ts`, and says the change ships as `@bytepunx/authstar-core` 3.0.0.
- `flai issue close` rewrites the issue's file and `design/issues/summary.md`; commit both.

## Done when

- I-0110's status is closed, with that reason.
- `design/issues/summary.md` no longer lists I-0110 as open.

## Notes
