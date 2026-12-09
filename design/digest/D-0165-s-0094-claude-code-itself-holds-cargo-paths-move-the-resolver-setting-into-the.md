---
id: D-0165
title: "S-0094: Claude Code itself holds .cargo paths; move the resolver setting into the environment and delete clients/rust/.cargo: Option 1. Move the setting into the environment cargo runs in…"
kind: answer
sources: [TH-0190, S-0094]
topics: [tooling, rust, authstar-client, code, all]
paths: [clients/rust/.cargo/config.toml, scripts/test.sh, scripts/install.sh, scripts/README.md, ".github/workflows/ci.yml", design/tech/tech-stack.md, design/issues/I-0063-a-story-s-agent-cannot-write-or-remove-a-file-under-a-cargo-folder-in-its.md, design/issues/summary.md]
date: 2026-12-08
status: absorbed
absorbed_by: "design/tech/tech-stack.md#authstar-client-rust-client-crate"
asked_again: []
cited: []
---

# D-0165 S-0094: Claude Code itself holds .cargo paths; move the resolver setting into the environment and delete clients/rust/.cargo: Option 1. Move the setting into the environment cargo runs in…

The fact: `clients/rust` keeps no `.cargo` folder. Its MSRV-aware resolver setting is the environment variable `CARGO_RESOLVER_INCOMPATIBLE_RUST_VERSIONS=fallback`, exported where cargo runs for the crate: `scripts/test.sh`, `scripts/install.sh`, and CI's `rust-client` job, with `design/tech/tech-stack.md` saying so. The operator chose this on TH-0190 for S-0094 (I-0063).

The reason, from S-0094's agent on TH-0190: Claude Code's own protected-path check holds every `.cargo` path, not `flai guard`. A Write or Edit there is relayed to the operator for approval, and a Bash `rm` or `touch` there is refused outright: "Bash is not an Edit, Write, MultiEdit, or NotebookEdit: permission_prompt approves only an Edit … of a path Claude Code protects". `resolver = "3"` in `Cargo.toml` was ruled out "because Rust 1.78 cannot parse it". An allow rule in `.claude/settings.json` was untested, is itself a protected write, and could be lost on a template upgrade.

The operator, bytepunx, answered at 2026-12-08T22:59:02Z:

```text
Option 1. Move the setting into the environment cargo runs in (scripts/test.sh, scripts/install.sh, CI's rust-client job), update design/tech/tech-stack.md, and build T-0397 and T-0399 as planned.

The deletion is done: clients/rust/.cargo/config.toml is removed and committed on story/S-0094 as ff8f1d4a, so the worktree has no .cargo folder left. Pull it in (the worktree is already at that commit) and add the environment variable in the same story before you close out, so no commit you hand to review leaves the 1.78 floor without the setting.
```

So never add a `.cargo` folder back under `clients/rust`: no agent can write or remove it without the operator. A cargo setting the crate needs goes in the environment of those three places. The operator deleted the file by hand; an agent asks for such a deletion rather than try it.

Source: TH-0190, S-0094.
