---
id: D-0207
title: Client stories that share the common files each add only their own language's entries, and the story that syncs or is accepted second resolves the conflicts by keeping both languages
kind: decision
sources: [S-0133]
topics: [clients, release, documentation]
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

So a later client story adds its own language's lines and changes no other language's. A conflict in one of these files is two languages side by side. Resolve it by keeping both, in the order they landed, and ask the other story nothing more.

Source: S-0133 (`wip/archive/agents/S-0133.md` § Decisions).
