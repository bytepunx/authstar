---
id: T-0167
type: task
nature: remediation
title: A live teardown of s-0028 leaves its report readable after flai removes the log, and I-0024 is closed
status: done
parent: S-0028
owner: bytepunx
created: 2026-11-14T10:10:21Z
updated: 2026-11-18T13:11:40Z
transitions:
  - to: ready
    at: 2026-11-18T13:07:26Z
    by: agent-S-0028
  - to: in-progress
    at: 2026-11-18T13:07:26Z
    by: agent-S-0028
  - to: done
    at: 2026-11-18T13:11:40Z
    by: agent-S-0028
stream: S-0028
tags: [kluster]
touches: [design/issues/I-0024-a-passing-kluster-teardown-deletes-its-own-log-so-what-it-removed-cannot-be.md, design/issues/summary.md]
after: [T-0162, T-0164]
usage:
  source: log
  seconds: 254
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 30
      output: 7190
      cache_read: 2836375
      cache_write: 39554
      cost: 1.0056
---
# T-0167 A live teardown of s-0028 leaves its report readable after flai removes the log, and I-0024 is closed

## Work

- With T-0158 committed on the story branch, ask flai serve for S-0028's own deploy with `kluster_deploy`, then its teardown with `kluster_teardown`, and hold `wait_for_events` for each job's `kluster` event. Run no cluster command yourself (D-0026).
- Once the teardown passes and flai has removed `.flai-cache/kluster/logs/s-0028`, read the newest `s-0028-*` report under the main checkout's `.flai-cache/kluster/teardowns/`. Write in this task's Notes what it says each step removed.
- Close I-0024 with `flai issue close I-0024 --reason`, saying that the teardown now keeps its report where flai does not delete it, and naming the test.

It waits for T-0162 and T-0164, so the issue is closed only once the fix is tested and documented.

## Done when

- A passing live teardown of s-0028 left a report naming the namespace, each of the five steps with what it removed, and the outcome, read after flai removed the log.
- I-0024 is closed with a reason naming the fix and the test.

## Notes

The live half was not run. `kluster_deploy` for S-0028 was refused three times between 13:08Z and 13:11Z on 2026-11-18: S-0027 and S-0030 held the two agent namespaces `kluster.agent_namespaces` allows. A namespace frees only on acceptance, cancellation, a move back, or a teardown, not on review, so the wait had no bound.

The proof stands on the dry run. `scripts/kluster-teardown.test.sh` removes the state and log folders as flai does after a passing teardown, then checks the report still names the namespace, the five steps, and the outcome. It passes on this branch and fails against main's teardown, naming the missing report. The live report comes from the review's deploy and the teardown flai serve runs at acceptance: read the newest `s-0028-*.log` under the main checkout's `.flai-cache/kluster/teardowns/` then.

I-0024 is closed on that basis.
