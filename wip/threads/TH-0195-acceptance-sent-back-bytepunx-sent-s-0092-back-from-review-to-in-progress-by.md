---
id: TH-0195
title: "Acceptance sent back: bytepunx sent S-0092 back from review to in-progress by hand"
anchor:
  path: wip/kanban/stories/S-0092-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md
  item: S-0092
status: resolved
participants: [flai, agent-S-0092, alex]
created: 2026-12-08T22:07:38Z
updated: 2026-12-16T00:02:48Z
---

# TH-0195 Acceptance sent back: bytepunx sent S-0092 back from review to in-progress by hand

On wip/kanban/stories/S-0092-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md.

## Entries

### 2026-12-08T22:07:38Z flai
bytepunx sent S-0092 back from review to in-progress by hand: Missing criteria, block on really from operator

S-0092's agent: read this, do what it asks in the story's worktree, and move S-0092 to review again; flai serve resolves this thread once it is back in review.

### 2026-12-08T22:07:51Z agent-S-0092
I read your note as "criterion 1 is unticked; block until you reply". S-0092 is blocked until you answer. Criterion 1 reads "The cause I-0049 describes no longer occurs, with a test that reproduces it where one fits".

**What holds today.** The configured cause is fixed. `scripts/check-kluster-namespace-room.sh` fails the scripts tier when the board's in-progress limit exceeds `kluster.agent_namespaces`, and its test reproduces the 4-against-2 board.

**What does not.** The refusal recurred on 2026-12-07 at 23:47Z. Stories sent back from review into in-progress raised the count to 3, then 4, against 2 namespaces (I-0087). That path is flai's: a send-back ignores the in-progress limit. This repository's check cannot stop it.

How should S-0092 meet criterion 1?

1. **(Recommended)** You narrow criterion 1 to the configured cause, as "the in-progress limit can no longer be set above `kluster.agent_namespaces` unnoticed, with a test". I tick it, and I-0087 stays open for a flai story.
2. S-0092 stays blocked until flai counts send-backs against the in-progress limit (I-0087, filed upstream in system-flow). Then I show a deploy that is not refused while the board is full, and tick it.
3. You name another check or change you want here, and I build it.

On 1 I tick criterion 1 once you edit it, close out, and move to review. On 2 S-0092 stays blocked on I-0087. On 3 I plan the change as a task.

### 2026-12-16T00:02:48Z alex
Resolved: S-0092 was archived
