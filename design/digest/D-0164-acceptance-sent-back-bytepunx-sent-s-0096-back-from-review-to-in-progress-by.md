---
id: D-0164
title: "Acceptance sent back: bytepunx sent S-0096 back from review to in-progress by hand: your run it"
kind: answer
sources: [TH-0194, I-0091, S-0096]
topics: [testing, kluster, tooling, workflow, steward, sveltekit, web, code, all]
paths: [system-flow.yaml, integration/scripts/scenario-golden-path.sh, design/issues/I-0091-every-checks-run-on-this-host-is-refused-while-its-configuration-holds-a-host.md]
date: 2026-12-08
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0164 Acceptance sent back: bytepunx sent S-0096 back from review to in-progress by hand: your run it

The fact: when `flai serve` refuses every checks run because this host's configuration still holds a host-wide checks list, a story's agent may move that list into authstar's own checks with `flai serve checks move --to /home/alex/git/bytepunx/authstar`. The operator said so on TH-0194.

The operator sent S-0096 back from review on TH-0194 with "Checks won't run". S-0096's agent found the cause and recorded it as I-0091: "`flai serve checks` says this host's configuration still holds a host-wide checks list: `golden-path` → `integration/scripts/scenario-golden-path.sh`, 15 minutes. Since ADR-0341 that list reaches no project and refuses every checks run on the host. authstar's manifest names no checks of its own." It asked whether the operator would run the move or it should, and offered `flai serve checks clear --host-wide` as the other way.

The operator, bytepunx, answered at 2026-12-08T21:11:42Z:

```text
your run it
```

I-0091's recorded fix: "S-0096's agent ran `flai serve checks move --to /home/alex/git/bytepunx/authstar`: the host-wide list (golden-path) is now authstar's own checks on this host, and checks runs are no longer refused." S-0096's narrative records the same under Decisions, and that it closed I-0091.

So the golden-path checks are authstar's own on this host since 2026-12-08. If a checks run is refused for a host-wide list again, the move is the fix, and a story's agent may run it.

Source: TH-0194, I-0091, S-0096 (`wip/archive/agents/S-0096.md` § Decisions).
