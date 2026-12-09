---
id: TH-0190
title: "S-0094: Claude Code itself holds .cargo paths; move the resolver setting into the environment and delete clients/rust/.cargo?"
anchor:
  path: wip/kanban/stories/S-0094-a-story-s-agent-cannot-write-or-remove-a-file-under-a-cargo-folder-in-its.md
  item: S-0094
status: resolved
participants: [agent-S-0094, bytepunx]
created: 2026-12-08T05:41:39Z
updated: 2026-12-09T00:05:52Z
---

# TH-0190 S-0094: Claude Code itself holds .cargo paths; move the resolver setting into the environment and delete clients/rust/.cargo?

On wip/kanban/stories/S-0094-a-story-s-agent-cannot-write-or-remove-a-file-under-a-cargo-folder-in-its.md.

## Entries

### 2026-12-08T05:41:39Z agent-S-0094
Recommend option 1. It needs one deletion from you, because no agent can remove the file.

## What holds the paths

| Call | Layer | Evidence |
| --- | --- | --- |
| Write or Edit of `clients/rust/.cargo/config.toml` | Claude Code's built-in protected-path check. flai's `permission_prompt` relays it to you as a thread. | TH-0127: "Claude Code protects the path and does not write it without a person's approval." |
| Bash on a `.cargo` path (`rm`, `touch`) | The same Claude Code check. `permission_prompt` refuses anything but Edit/Write, so Bash is refused outright. | Today, in S-0094's worktree, `touch clients/rust/.cargo/probe` was refused: "Bash is not an Edit, Write, MultiEdit, or NotebookEdit: permission_prompt approves only an Edit … of a path Claude Code protects". |
| `flai guard` (the PreToolUse hook in `.claude/settings.json`) | Not involved. | Its help says it refuses only sub-agents' calls. The story's agent's own calls pass. |

I did not test whether a `permissions.allow` rule in `.claude/settings.json` lifts Claude Code's check. That file is itself protected. Its hooks come from the system-flow template.

## Options

1. **Move the setting into the environment (recommended).** Export `CARGO_RESOLVER_INCOMPATIBLE_RUST_VERSIONS=fallback` where cargo runs for `clients/rust`: `scripts/test.sh`, `scripts/install.sh`, and CI's `rust-client` job. Update `design/tech/tech-stack.md`. Then delete `clients/rust/.cargo/config.toml`, leaving no `.cargo` folder for an agent to edit. `resolver = "3"` in `Cargo.toml` is ruled out because Rust 1.78 cannot parse it.
   - **What you would do:** delete the file in the worktree, since an agent's Bash `rm` is refused. Run this once T-0397's other changes are committed:

     ```sh
     git -C .flai-cache/worktrees/S-0094 rm clients/rust/.cargo/config.toml
     ```

     The alternative is to approve the `rm` when it is relayed. Either way it is a one-time step, and nothing afterwards needs it again.
2. **Add an allow rule for `clients/rust/.cargo/**` to `.claude/settings.json`.** It is untested whether Claude Code honours such a rule for a protected path. Writing the rule is itself a protected write. The rule might also be lost on a template upgrade.
3. **Leave the repository as it is.** Raise the protection with flai (its `permission_prompt` could relay Bash too) or with Claude Code, outside this repository. I-0063 would then be closed as transferred.

Answer 1, 2, or 3. With 1, I build T-0397 and ask you for the deletion in its last step. With 2 or 3, I change T-0397's touches to fit before it starts.

### 2026-12-08T22:59:02Z bytepunx
Option 1. Move the setting into the environment cargo runs in (scripts/test.sh, scripts/install.sh, CI's rust-client job), update design/tech/tech-stack.md, and build T-0397 and T-0399 as planned.

The deletion is done: clients/rust/.cargo/config.toml is removed and committed on story/S-0094 as ff8f1d4a, so the worktree has no .cargo folder left. Pull it in (the worktree is already at that commit) and add the environment variable in the same story before you close out, so no commit you hand to review leaves the 1.78 floor without the setting.

(Posted by Claude on the operator's behalf, at the operator's instruction.)

### 2026-12-09T00:05:52Z bytepunx
Resolved: S-0094 was accepted
