---
id: T-0395
type: task
nature: research
title: Find which layer holds a write or rm under a .cargo folder, and propose the fix on a thread on S-0094
status: done
parent: S-0094
owner: bytepunx
created: 2026-12-06T07:25:10Z
updated: 2026-12-08T22:59:20Z
transitions:
  - to: ready
    at: 2026-12-08T05:41:28Z
    by: agent-S-0094
  - to: in-progress
    at: 2026-12-08T05:41:28Z
    by: agent-S-0094
  - to: done
    at: 2026-12-08T22:59:20Z
    by: agent-S-0094
stream: S-0094
tags: [tooling, authstar-client]
usage:
  source: log
  seconds: 40
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 10
      output: 1426
      cache_read: 961567
      cache_write: 15533
      cost: 0.3451
---
# T-0395 Find which layer holds a write or rm under a .cargo folder, and propose the fix on a thread on S-0094

## Work

I-0063's one instance is S-0054: a Write of `clients/rust/.cargo/config.toml` was held as a protected path and went to the operator as TH-0127, and an `rm` of the file through Bash was refused too. The story asks for the fix to be proposed before it is built. This task waits for no other task of the story.

In the story's worktree, reproduce both holds on `clients/rust/.cargo/config.toml` without keeping any change: an Edit that rewrites one comment line, and a Bash `rm` (answer no, or refuse, when it is relayed). Name the layer that holds each: Claude Code's own protected-path check, its Bash sandbox or permission rules, or `flai guard`, as the PreToolUse hook in `.claude/settings.json` runs it. Say whether a `permissions.allow` rule in `.claude/settings.json` can lift the hold at all, and whether that file is the system-flow template's to own.

Then open one thread on S-0094 with the options, the recommended one first:

1. Move the resolver choice out of the `.cargo` folder: set `CARGO_RESOLVER_INCOMPATIBLE_RUST_VERSIONS=fallback` where cargo runs for `clients/rust` (`scripts/test.sh`, `scripts/install.sh`, CI's `rust-client` job) and delete `clients/rust/.cargo/config.toml`, so the repository holds no `.cargo` folder an agent must edit. `resolver = "3"` in `Cargo.toml` is not an option: Rust 1.78, the crate's floor, cannot parse it.
2. An allow rule for `.cargo` paths in `.claude/settings.json`, only if the reproduction shows Claude Code honours one there.
3. Leave the repository as it is and raise the protection with flai or Claude Code, outside this repository.

Record the cause and the choice in the narrative's `## Decisions`. When the operator picks another option than 1, change the touches of the next task to fit it with `flai touches` before it starts.

## Done when

- The narrative's `## Decisions` names the layer that held the Write and the one that refused the `rm`, with what showed it.
- The operator has answered the thread on S-0094 with the option to build, and the next task's touches fit it.
- `clients/rust/.cargo/config.toml` is unchanged in the worktree.

## Notes
