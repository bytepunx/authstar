---
id: D-0206
title: "A close-out asked again at a commit whose last run stopped is answered from the verify record with the same stop: ask with fresh true to rerun a flaky tier without adding a commit"
kind: decision
sources: [S-0137, I-0116, S-0145]
topics: [tooling, testing]
paths: [wip/archive/agents/S-0137.md, wip/archive/agents/S-0145.md]
date: 2026-12-22
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0206 A close-out asked again at a commit whose last run stopped is answered from the verify record with the same stop: ask with fresh true to rerun a flaky tier without adding a commit

S-0137's close-out at 1cb1d17 stopped at the portcullis tier on the flaky test I-0116 (job S-0137-20261222T082857Z, 4m42s). Its agent asked flai serve for the close-out again at the same commit. That answer came from the verify record in 2 s, with the same stop (job S-0137-20261222T083433Z). Asked with `fresh` true, the close-out ran again and passed (job S-0137-20261222T083442Z, 5m47s).

Its narrative's Decisions: "A close-out asked again at a commit whose last run stopped is answered from the record in 2 s with the same stop; fresh true reruns it. Used fresh for the I-0116 flake rather than adding a commit, which would have needed another close-out."

S-0145 (accepted 2026-12-23) met the same flake and left it unfixed. Its narrative's Decisions: "I-0116's flake is left unfixed in S-0145: the fix is in portcullis's authstar-config tests, outside the story's crate, and the operator chooses at acceptance which issues become stories. The close-out is retried instead, with each occurrence recorded."

So when a close-out stops on a known flake outside the story, the agent records an instance of the flake's issue and asks for the close-out again with `fresh` true. It does not add an empty commit to get a new run, and it does not fix the flake inside a story whose touches do not cover it.

Source: S-0137 (`wip/archive/agents/S-0137.md` § Decisions); S-0145 (`wip/archive/agents/S-0145.md` § Decisions); I-0116.
