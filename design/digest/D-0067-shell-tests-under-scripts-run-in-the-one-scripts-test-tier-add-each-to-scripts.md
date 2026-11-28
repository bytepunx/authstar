---
id: D-0067
title: "Shell tests under scripts/ run in the one scripts test tier: add each to scripts/test.sh's scripts arm and its paths to system-flow.yaml's scripts tier, never a tier of its own"
kind: answer
sources: [TH-0079, S-0030, S-0027, S-0028, TH-0080, S-0031]
topics: [testing, shell, tooling, manifest, kluster, integration]
paths: [scripts/test.sh, system-flow.yaml, scripts/lib-projects.sh, scripts/kluster-teardown.test.sh, scripts/harness-config.test.mjs, scripts/README.md]
date: 2026-11-21
status: active
absorbed_by: ""
asked_again: []
cited: [S-0037, TH-0092, TH-0095]
---

# D-0067 Shell tests under scripts/ run in the one scripts test tier: add each to scripts/test.sh's scripts arm and its paths to system-flow.yaml's scripts tier, never a tier of its own

Until S-0030, no test tier selected a shell test under `scripts/`, so `flai test` and the close-out never ran one. S-0030 asked on TH-0079 whether to add a `scripts` tier. The operator answered: "Yes. Add the scripts tier with flai manifest set tests=..., as S-0018 did, and the scripts name in scripts/test.sh. S-0027, S-0028 and S-0031 add script tests too, so tell their agents on a message that the tier exists and to add their paths to it rather than make their own."

The tier is `scripts`: its command is `scripts/test.sh scripts`, and its `paths` list each test and the scripts it covers, with `scripts/test.sh` and `scripts/lib-projects.sh`. `scripts/test.sh` runs the `scripts` arm first with no argument too, since it needs no `node_modules` and no Docker.

S-0027 (accepted 2026-11-21) landed the first test in it, `scripts/test-kluster-kubeconfig.sh`, with T-0188. It agreed with S-0030 on MS-0109 that whichever of the two lands second keeps one `scripts` arm and one tier, with both stories' lines and paths. This superseded S-0027's earlier decision to run its test directly with `sh`.

S-0028 (accepted 2026-11-27) landed the second, `scripts/kluster-teardown.test.sh`. T-0162 added `system-flow.yaml` to its touches for it, because the tier is written with `flai manifest set`. On TH-0085's rebase conflicts it kept both: "scripts/test.sh's `scripts` arm runs S-0027's test, then S-0028's. The `scripts` tier's paths are the union of both stories' paths." Conflicts of this kind on `scripts/test.sh`, `system-flow.yaml`, and `scripts/README.md` are additive, and whichever story lands second keeps every story's lines (MS-0116, MS-0117, MS-0119). The replaced `paths` line needs `--keep-removal system-flow.yaml` at acceptance (D-0055).

The one exception is the integration harness's own test. Four minutes after TH-0079, the operator answered S-0031's TH-0080: "Yes: add the harness tier of S-0031's own with flai manifest set tests=..., as you recommend. Its paths (integration/scripts, integration/config, the signet push) are not the scripts tier's, and S-0031 should not wait on S-0030." So the `harness` tier, `scripts/test.sh harness`, runs `scripts/harness-config.test.mjs` with `node --test`. Its paths are that test, `scripts/kluster-signet-push.mjs`, `scripts/kluster-signet.sh`, `integration/scripts/**`, and `integration/config/authstar/**`, with `scripts/test.sh` and `scripts/lib-projects.sh`. S-0031 (accepted 2026-11-27) landed it. On TH-0086 and TH-0088 it kept main's `scripts` lines and added `harness` beside them, through a second `known=` line, so the branch removed none of main's lines (T-0189).

So a new test of the kluster scripts joins the `scripts` tier. A test of the harness's config or its signet push joins the `harness` tier. Ask the operator before adding a third.

Source: TH-0079, S-0030, S-0027, S-0028, TH-0080, S-0031.
