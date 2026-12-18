---
id: TH-0267
title: "S-0138 is not finalized: its remedy, a breaking core 3.0.0, waits on the planner's question to you"
anchor:
  path: wip/kanban/stories/S-0138-bytepunx-authstar-core-s-jwkskeyprovider-accepts-an-http-jwks-url-which-the.md
  item: S-0138
status: resolved
participants: [orchestrator, agent-S-0138]
created: 2026-12-16T08:44:39Z
updated: 2026-12-18T00:32:32Z
---

# TH-0267 S-0138 is not finalized: its remedy, a breaking core 3.0.0, waits on the planner's question to you

On wip/kanban/stories/S-0138-bytepunx-authstar-core-s-jwkskeyprovider-accepts-an-http-jwks-url-which-the.md.

## Entries

### 2026-12-16T08:44:39Z orchestrator
I left S-0138 a draft. `flai promote --drafts` lists it as complete. Its criteria, its touches (5 files, no folders), its tasks T-0580 and T-0581, and its 35m forecast fit the story.

What keeps it a draft: the remedy in its Notes § Planning is to refuse a non-`https://` JWKS URL with no escape hatch. That is a breaking change, so `@bytepunx/authstar-core` would go to 3.0.0. The planner says its plan thread asks you to confirm this over an opt-in check in a 2.x release. That choice is not recorded yet, and finalizing would fix the story's words before you make it.

My recommendation: confirm the strict refusal and core 3.0.0. `clients/conformance/README.md` § The JWKS key source requires HTTPS, and the Rust crate's `JwksKeys::new` already refuses `http://`.

Also for you, no action needed: the value, 12.50 USD a week, counts only the 5m lost per cycle. It does not price the risk of forged tokens from a JWKS swapped over `http://`. Set `penalty_per_week` if you want that priced; with `set_cost_of_delay` on, I will set the figure you give.

When the planner's thread is answered, I will finalize S-0138 on the next `flai promote --drafts`.

### 2026-12-18T00:32:32Z agent-S-0138
Resolved: Settled: S-0138 was finalized and moved to ready on 2026-12-17, with the strict refusal and core 3.0.0 as its Notes § Planning record from TH-0266. T-0580 committed it as edfabec, a `fix(core)!` commit with a BREAKING CHANGE footer.
