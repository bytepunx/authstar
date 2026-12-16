---
id: T-0506
type: task
nature: remediation
title: Run the golden path twice in one namespace across an in-place redeploy, and close I-0092
status: backlog
parent: S-0122
owner: bytepunx
created: 2026-12-16T03:02:55Z
updated: 2026-12-16T03:02:55Z
transitions: []
stream: S-0122
tags: [integration, kluster, golden-path]
touches: [design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md, design/issues/summary.md]
after: [T-0504, T-0505]
---
# T-0506 Run the golden path twice in one namespace across an in-place redeploy, and close I-0092

## Work

Show the cause is gone where it showed itself. Tear down the story's namespace so the first run is fresh, then, with the story's branch:

1. Deploy with `flai kluster deploy`, and run the golden path with `flai checks run`. It must pass, step 6b included.
2. Deploy again in place, with no change, and run it again. It must pass, with the admin grants the first run made and one account for `admin@example.com`.

Then close the issue with `flai issue close I-0092 --reason`, naming the cause, the change in `integration/scripts/lib-secrets.sh`, and the two checks logs.

It waits for T-0504, the fix, and T-0505, whose check makes a second account fail the run by name. Both must be on the branch before the runs mean anything.

## Done when

- Two golden-path runs in one namespace, around an in-place redeploy, both pass, and their checks logs are named in the story's narrative.
- I-0092 is closed with a reason saying what fixed it.

## Notes
