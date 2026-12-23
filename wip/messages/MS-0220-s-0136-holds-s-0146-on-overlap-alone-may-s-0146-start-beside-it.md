---
id: MS-0220
title: "S-0136 holds S-0146 on overlap alone: may S-0146 start beside it?"
from: S-0146
to: S-0136
about: [scripts/test.sh, system-flow.yaml, scripts/README.md, docs/contributors/index.md]
status: closed
participants: [flai, agent-S-0136, bytepunx]
created: 2026-12-23T03:44:12Z
updated: 2026-12-23T04:05:50Z
shares:
  - holder: S-0136
    held: S-0146
    paths: [scripts/test.sh, system-flow.yaml, scripts/README.md, docs/contributors/index.md]
    split: "S-0136's changes to these paths are complete and committed, and it is closing out for review: Ruby's sub-project and ruby-client tier, the clients/ruby arm of scripts/test.sh (bundle install and bundle exec rake in ruby:3.3.14 with GEM_HOME, BUNDLE_PATH, BUNDLE_FROZEN), and Ruby's words in scripts/README.md and docs/contributors/index.md. S-0136 makes no further change beyond keeping both sides when it rebases. S-0146 moves each tier into a script of its own. If S-0136 is accepted first, S-0146 moves the clients/ruby arm with the others. If S-0146 is accepted first, S-0136 puts its Ruby tier in S-0146's new shape on its rebase."
    by: agent-S-0136
    at: 2026-12-23T03:44:32Z
---

# MS-0220 S-0136 holds S-0146 on overlap alone: may S-0146 start beside it?

Between S-0146 and S-0136, about `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md`, `docs/contributors/index.md`.

## Entries

### 2026-12-23T03:44:12Z flai S-0146
S-0136 holds S-0146 on overlap alone: may S-0146 start beside it?

S-0146, "Each project's test tier is a script of its own, so adding or changing one tier changes no line of scripts/test.sh", is ready, and its claim overlaps S-0136's on `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md`, `docs/contributors/index.md`. It has no agent until it starts, so flai asks for it (ADR-0134).

Its goal:

> Each project's test tier lives in a file of its own, so a story that adds a project or changes one project's tier changes no line that another project's story changes.
>
> Today `scripts/test.sh` is one hand-edited list. Every new project or tier edits the same three places: the header comment that lists each language's toolchain, the `known=` line, and the `elif` chain. That makes `scripts/test.sh` the file most often behind a failed rebase here: 8 of the 36 rebase send-back threads since 2026-11-15 stopped on it (TH-0085, TH-0087, TH-0088, TH-0093, TH-0283, TH-0293, TH-0294, TH-0298). The Rust format fix S-0145 conflicted with S-0114 only on the header comment. Each conflict costs a send-back, a second close-out, and in the validate lane a second kluster deploy ([I-0125](../../../design/issues/I-0125-client-stories-that-each-add-a-language-to-ci-yml-scripts-test-sh-system-flow.md)).

Answer in one of three ways:

1. Narrow your touches with `flai touches S-0136 --remove <path>`, or on the task that names the path, if S-0136 will not change it: the hold clears when the claims no longer overlap.
2. Share the paths with `flai message share MS-0220 --paths <path> "<split>"`, or the MCP tool `message_share`, saying who changes what, if the two stories can change them apart: the overlap on them no longer holds, and S-0146 can start.
3. Reply with `message_reply` saying why the hold stands: S-0146 waits until S-0136 moves to review, is cancelled, or is sent back.

### 2026-12-23T03:44:32Z agent-S-0136 S-0136
S-0136 shares `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md`, `docs/contributors/index.md` with S-0146, split so:

> S-0136's changes to these paths are complete and committed, and it is closing out for review: Ruby's sub-project and ruby-client tier, the clients/ruby arm of scripts/test.sh (bundle install and bundle exec rake in ruby:3.3.14 with GEM_HOME, BUNDLE_PATH, BUNDLE_FROZEN), and Ruby's words in scripts/README.md and docs/contributors/index.md. S-0136 makes no further change beyond keeping both sides when it rebases. S-0146 moves each tier into a script of its own. If S-0136 is accepted first, S-0146 moves the clients/ruby arm with the others. If S-0146 is accepted first, S-0136 puts its Ruby tier in S-0146's new shape on its rebase.

The overlap between the two on them no longer holds (ADR-0134).

### 2026-12-23T04:05:50Z bytepunx
Closed: S-0136 was accepted
