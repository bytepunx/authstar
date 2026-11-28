---
id: T-0215
type: task
nature: remediation
title: Record node-flakes 2.1.1 in the tech stack and close I-0033
status: backlog
parent: S-0034
owner: bytepunx
created: 2026-11-27T23:55:14Z
updated: 2026-11-27T23:55:14Z
transitions: []
stream: S-0034
tags: [herald, keep, tower, lookout]
touches: [design/tech/tech-stack.md, design/issues/I-0033-herald-keep-and-tower-throw-on-a-backward-wall-clock-step-in-production-node.md, design/issues/summary.md]
after: [T-0209, T-0212, T-0213, T-0214]
---
# T-0215 Record node-flakes 2.1.1 in the tech stack and close I-0033

## Work

Record the fix once every service runs on it. This task waits for T-0209, T-0212, T-0213, and T-0214, because it states what they did: the version each service now resolves, and the specs that reproduce I-0033.

- In `design/tech/tech-stack.md`, where it names `node-flakes`, say that the services need 2.1.1 or later, because 2.1.0 throws `NTP clock skew detected` on a backward wall-clock step and 2.1.1 holds its last time instead. Bump the document's `updated`.
- Close I-0033 with `flai issue close I-0033 --reason "<what fixed it>"`, naming the node-flakes release, the four services that take it, and the clock-skew spec in each. That writes `design/issues/I-0033-…md` and `design/issues/summary.md`; edit neither by hand.
- Tick the story's criteria you verified with `flai criteria tick`.

## Done when

- `design/tech/tech-stack.md` names the node-flakes version the services need and why.
- I-0033 is closed with a reason that says what fixed it, and `design/issues/summary.md` no longer lists it as open.
- `flai check --strict` is clean for S-0034.

## Notes
