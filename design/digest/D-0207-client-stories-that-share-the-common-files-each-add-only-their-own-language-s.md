---
id: D-0207
title: Client stories that share the common files each add only their own language's entries, and the story that syncs or is accepted second resolves the conflicts by keeping both languages
kind: decision
sources: [S-0133, S-0134, I-0125, S-0135, S-0145, S-0136, TH-0294]
topics: [clients, release, documentation, git]
paths: [system-flow.yaml, scripts/test.sh, scripts/README.md, ".github/workflows/ci.yml", docs/contributors/index.md, clients/release-please-config.json, clients/.release-please-manifest.json, docs/operators/index.md, clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md]
date: 2026-12-22
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0207 Client stories that share the common files each add only their own language's entries, and the story that syncs or is accepted second resolves the conflicts by keeping both languages

Each client story of E-0008 adds its language to the same set of shared files: `system-flow.yaml`, `scripts/test.sh`, `scripts/README.md`, `.github/workflows/ci.yml`, `docs/contributors/index.md`, `clients/release-please-config.json`, `clients/.release-please-manifest.json`, `docs/operators/index.md`, `clients/README.md`, `docs/developers/index.md`, `design/tech/tech-stack.md`, and `design/system/overview.md`. S-0133, the Python package, shared them with S-0134, S-0135, S-0136, and S-0137.

S-0133 settled how they share them with S-0135 and S-0136 in conversations MS-0211 and MS-0212. Its narrative's Decisions say: "Shared the common files with S-0135 and S-0136 (MS-0211, MS-0212): each story adds only its own language's entries. The story that syncs second keeps both sides' entries." When its sync conflicted with S-0137's Elixir lines in five of those files, it "resolved the sync's conflicts ... by keeping both languages, Elixir first, then Python": the language that landed first stays first.

S-0134, the Java libraries (accepted 2026-12-22), agreed the same with S-0133 in MS-0210 ("keep both sides"), and with S-0135 and S-0136 in MS-0213 and MS-0215. After S-0133 was accepted, flai sent S-0134 back from validate on TH-0293: its rebase stopped on `ci.yml`, `scripts/test.sh`, and `system-flow.yaml`, which no merge driver covers, and on four files where both stories extended the same sentence or table row listing the languages (I-0125). Its narrative's Decisions say how it resolved them: "by taking main's version of each conflicting file and re-adding the Java lines beside Python's (scripted, every branch hunk checked carried), rather than hand-editing conflict markers: the conflicts were additions at the same anchors plus shared language-listing sentences."

S-0135, the .NET packages (accepted 2026-12-22), recorded the same on its side of MS-0211 and MS-0213. Its narrative's Decisions: "the trial-merge conflicts on the shared files are additive; whichever is accepted second keeps both sides' lines."

S-0136, the Ruby gem (accepted 2026-12-23), met the send-back I-0125 foresaw twice and resolved it the same way each time. Its narrative's Decisions: "TH-0294: resolved the rebase over accepted S-0135 by keeping both languages' lines (MS-0214's split): .NET first, as main has it, then Ruby", and "Resolved the rebase over accepted S-0134 by keeping its Java lines and adding Ruby's after them in system-flow.yaml, scripts/test.sh, scripts/README.md, .github/workflows/ci.yml, and docs/contributors/index.md (MS-0215's split)."

The rule holds for a story that changes one client's lines in these files, too. S-0145 (accepted 2026-12-23), which added `cargo fmt --check` to the `clients/rust` arm of `scripts/test.sh` and its words in `scripts/README.md` and `docs/contributors/index.md`, agreed it with S-0136 on MS-0216 ("settled by the rebase of whichever story is accepted second, keeping both sides. Neither story narrows its change") and with S-0128 on MS-0218. flai sent it back from validate on TH-0298 when its rebase stopped on `scripts/test.sh`'s header after S-0114's acceptance, and it resolved that "by keeping both sides, as agreed with S-0114 on MS-0217." S-0136 agreed the same with S-0128 (MS-0219) and S-0146 (MS-0220), with one addition: if S-0146, which gives each tier a script of its own, lands first, the client story moves its tier into S-0146's per-tier script shape rather than adding an arm to `scripts/test.sh`.

So a later client story adds its own language's lines and changes no other language's. A conflict in one of these files is two languages side by side. Resolve it by keeping both, in the order they landed, and ask the other story nothing more. Where the conflicts are many, take main's file and add your own language's lines to it again, then check that every hunk of your branch is carried. I-0125 records the cost.

Source: S-0133 (`wip/archive/agents/S-0133.md` § Decisions); S-0134 (`wip/archive/agents/S-0134.md` § Decisions); S-0135 (`wip/archive/agents/S-0135.md` § Decisions); S-0136 (`wip/archive/agents/S-0136.md` § Decisions), TH-0294; S-0145 (`wip/archive/agents/S-0145.md` § Decisions, § Current state); I-0125.
