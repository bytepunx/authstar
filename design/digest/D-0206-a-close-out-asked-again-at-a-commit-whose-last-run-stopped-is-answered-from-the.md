---
id: D-0206
title: "A close-out asked again at a commit whose last run stopped is answered from the verify record with the same stop: ask with fresh true to rerun a flaky tier without adding a commit"
kind: decision
sources: [S-0137, I-0116]
topics: [tooling, testing]
paths: [wip/archive/agents/S-0137.md]
date: 2026-12-22
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0206 A close-out asked again at a commit whose last run stopped is answered from the verify record with the same stop: ask with fresh true to rerun a flaky tier without adding a commit

S-0137's close-out at 1cb1d17 stopped at the portcullis tier on the flaky test I-0116 (job S-0137-20261222T082857Z, 4m42s). Its agent asked flai serve for the close-out again at the same commit. That answer came from the verify record in 2 s, with the same stop (job S-0137-20261222T083433Z). Asked with `fresh` true, the close-out ran again and passed (job S-0137-20261222T083442Z, 5m47s).

Its narrative's Decisions: "A close-out asked again at a commit whose last run stopped is answered from the record in 2 s with the same stop; fresh true reruns it. Used fresh for the I-0116 flake rather than adding a commit, which would have needed another close-out."

So when a close-out stops on a known flake outside the story, the agent records an instance of the flake's issue and asks for the close-out again with `fresh` true. It does not add an empty commit to get a new run.

Source: S-0137 (`wip/archive/agents/S-0137.md` § Decisions); I-0116.
