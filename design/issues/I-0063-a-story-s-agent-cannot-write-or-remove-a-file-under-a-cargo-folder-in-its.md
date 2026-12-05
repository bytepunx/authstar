---
id: I-0063
title: A story's agent cannot write or remove a file under a .cargo folder in its worktree without an operator's approval
class: efficiency
status: open
count: 1
cost: 10m
first_reported: 2026-11-29T14:01:01Z
last_reported: 2026-11-29T14:01:01Z
updated: 2026-12-05T23:39:35Z
---

# I-0063 A story's agent cannot write or remove a file under a .cargo folder in its worktree without an operator's approval

## Description
A story's agent cannot write or remove a file under a .cargo folder in its worktree without an operator's approval

## Instances

### 2026-11-29T14:01:01Z
Story: S-0054.
S-0054 added clients/rust/.cargo/config.toml (cargo's MSRV-aware resolver setting) with a shell printf. Rewriting its comment with Write was held as a protected path and opened TH-0127, and `rm` of the file through Bash was refused too, so the file was committed with a comment that overstates what the setting holds (it cannot hold simple_asn1 at 0.6.3) until the operator answers TH-0127. A project-local cargo config is ordinary source for a Rust sub-project, not harness configuration.

## Remediation

Story S-0094 remediates this issue, created from it at 2026-12-05T23:39:35Z.
