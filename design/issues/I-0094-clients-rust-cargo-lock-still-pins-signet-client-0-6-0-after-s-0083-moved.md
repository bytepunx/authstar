---
id: I-0094
title: clients/rust/Cargo.lock still pins signet-client 0.6.0 after S-0083 moved portcullis's authstar-config to 0.7.2, so install and cargo test rewrite it in every worktree
class: defect
status: closed
count: 1
cost: 5m
first_reported: 2026-12-08T23:37:38Z
last_reported: 2026-12-08T23:37:38Z
updated: 2026-12-08T23:37:40Z
---

# I-0094 clients/rust/Cargo.lock still pins signet-client 0.6.0 after S-0083 moved portcullis's authstar-config to 0.7.2, so install and cargo test rewrite it in every worktree

## Description
clients/rust/Cargo.lock still pins signet-client 0.6.0 after S-0083 moved portcullis's authstar-config to 0.7.2, so install and cargo test rewrite it in every worktree

## Instances

### 2026-12-08T23:37:38Z
First recorded on story/S-0092 as I-0082 at 2026-12-07T22:20:44Z; S-0092 was cancelled on 2026-12-08, so the record is filed again on main. On S-0092's worktree, scripts/install.sh (cargo fetch in clients/rust) rewrote clients/rust/Cargo.lock, signet-client v0.6.0 -> v0.7.2: the authstar-client crate takes portcullis/crates/authstar-config by path, whose Cargo.toml asks for signet-client 0.7.2 since S-0083, but main's clients/rust/Cargo.lock was not updated with it. Any cargo run there leaves an uncommitted change that the close-out would commit unannounced. S-0092 commits the regenerated lock in its own task.

## Remediation
Closed 2026-12-08T23:37:40Z: S-0090: main's clients/rust/Cargo.lock pins signet-client 0.7.2, as portcullis's authstar-config asks since S-0083, so cargo fetch in clients/rust leaves it unchanged
