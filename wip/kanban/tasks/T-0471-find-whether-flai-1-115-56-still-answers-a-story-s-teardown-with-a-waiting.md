---
id: T-0471
type: task
nature: research
title: Find whether flai 1.115.56 still answers a story's teardown with a waiting checks job that never runs
status: done
parent: S-0107
owner: bytepunx
created: 2026-12-10T21:53:29Z
updated: 2026-12-16T03:43:49Z
transitions:
  - to: ready
    at: 2026-12-16T03:41:46Z
    by: agent-S-0107
  - to: in-progress
    at: 2026-12-16T03:41:46Z
    by: agent-S-0107
  - to: done
    at: 2026-12-16T03:43:48Z
    by: agent-S-0107
stream: S-0107
tags: [integration]
usage:
  source: log
  seconds: 122
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 33
      output: 7343
      cache_read: 2197002
      cache_write: 131338
      cost: 1.6371
---
# T-0471 Find whether flai 1.115.56 still answers a story's teardown with a waiting checks job that never runs

## Work

I-0086's instance: S-0093 was sent back from review at 2026-12-07T23:39:43Z. Three teardown requests over 2 minutes were answered `started: false` with job `S-0093-checks-20261207T232927Z`, `ahead 1`, and nothing ran. `flai kluster deployments` showed no job for s-0093. The cause is in flai serve, not in authstar. This task finds out whether it can still occur with the flai the host runs now. It waits for no task.

1. Run `flai version`. Note the version and its system-flow commit. On 2026-12-10 it was 1.115.56, commit 1ac5f61ef.
2. Read flai serve's answer to a story's kluster request at that commit, read-only, in the system-flow checkout. In `flai/internal/serve/kluster_requests.go`, the rule under "one job per story" answers a teardown with any job of the story that waits or runs, whatever its kind, and queues nothing. In `flai/internal/serve/kluster.go`, read `enqueue`, `next`, `take`, and `done`, to see when a queued checks job leaves the queue. Read also how an upgrade's drain holds queued jobs (system-flow S-0923).
3. Find why S-0093's checks job still waited at 23:40Z. Read the serve journal around 2026-12-07T23:29Z to 23:45Z for that job id. Name one cause: another job running ahead of it, an upgrade's drain, or an entry left in the queue after its job ended.
4. Decide whether the cause still occurs at the installed commit. Name the function and commit that fix it, or the lines that still let it occur.
5. Record the finding in S-0107's Notes under a `### Findings` heading, with `flai edit`. If the cause still occurs, record the instance in I-0086 with `flai issue bump I-0086`.

Do not change system-flow, and do not start, tear down, or queue another story's kluster job to reproduce it.

## Done when

- [ ] S-0107's Notes name the installed flai version and commit
- [ ] S-0107's Notes name why S-0093's checks job waited, with the journal lines' times
- [ ] S-0107's Notes say whether a teardown can still be answered with a job of another kind that never runs, naming the function and commit
- [ ] `flai check --strict` and the markdown lint pass

## Notes

Drafted by planner-S-0107. The code it names was read at system-flow 1ac5f61ef on 2026-12-10.
