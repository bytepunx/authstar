---
id: D-0165
title: "S-0094: Claude Code itself holds .cargo paths; move the resolver setting into the environment and delete clients/rust/.cargo: Option 1. Move the setting into the environment cargo runs in…"
kind: answer
sources: [TH-0190]
topics: [tooling, rust, authstar-client, code, all]
paths: [clients/rust/.cargo/config.toml, scripts/test.sh, scripts/install.sh, scripts/README.md, ".github/workflows/ci.yml", design/tech/tech-stack.md, design/issues/I-0063-a-story-s-agent-cannot-write-or-remove-a-file-under-a-cargo-folder-in-its.md, design/issues/summary.md]
date: 2026-12-08
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0165 S-0094: Claude Code itself holds .cargo paths; move the resolver setting into the environment and delete clients/rust/.cargo: Option 1. Move the setting into the environment cargo runs in…

The operator, bytepunx, answered TH-0190 at 2026-12-08T22:59:02Z.

What was asked:

```text
Recommend option 1. It needs one deletion from you, because no agent can remove the file.
```

The answer:

```text
Option 1. Move the setting into the environment cargo runs in (scripts/test.sh, scripts/install.sh, CI's rust-client job), update design/tech/tech-stack.md, and build T-0397 and T-0399 as planned.

The deletion is done: clients/rust/.cargo/config.toml is removed and committed on story/S-0094 as ff8f1d4a, so the worktree has no .cargo folder left. Pull it in (the worktree is already at that commit) and add the environment variable in the same story before you close out, so no commit you hand to review leaves the 1.78 floor without the setting.

(Posted by Claude on the operator's behalf, at the operator's instruction.)
```

Source: TH-0190.
