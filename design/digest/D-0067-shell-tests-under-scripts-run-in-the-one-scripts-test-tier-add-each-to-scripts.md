---
id: D-0067
title: "Shell tests under scripts/ run in the one scripts test tier: add each to scripts/test.sh's scripts arm and its paths to system-flow.yaml's scripts tier, never a tier of its own"
kind: answer
sources: [TH-0079, S-0030, S-0027, S-0028, TH-0080, S-0031, S-0037, TH-0092, S-0046, S-0058, T-0245, S-0065]
topics: [testing, shell, tooling, manifest, kluster, integration]
paths: [scripts/test.sh, system-flow.yaml, scripts/lib-projects.sh, scripts/kluster-teardown.test.sh, scripts/harness-config.test.mjs, scripts/README.md, scripts/check-harness-tower-urls.sh, scripts/check-harness-tower-urls.test.sh, scripts/kluster-signet-forward.test.sh, integration/scripts/ws-echo-upstream.mjs, scripts/release-image.test.sh]
date: 2026-11-21
status: active
absorbed_by: ""
asked_again: [TH-0092]
cited: [S-0037, S-0064, S-0065, S-0093, S-0096, T-0271, T-0272, T-0394, T-0405, TH-0092, TH-0095, TH-0118, TH-0163]
---

# D-0067 Shell tests under scripts/ run in the one scripts test tier: add each to scripts/test.sh's scripts arm and its paths to system-flow.yaml's scripts tier, never a tier of its own

Until S-0030, no test tier selected a shell test under `scripts/`, so `flai test` and the close-out never ran one. S-0030 asked on TH-0079 whether to add a `scripts` tier. The operator answered: "Yes. Add the scripts tier with flai manifest set tests=..., as S-0018 did, and the scripts name in scripts/test.sh. S-0027, S-0028 and S-0031 add script tests too, so tell their agents on a message that the tier exists and to add their paths to it rather than make their own."

The tier is `scripts`: its command is `scripts/test.sh scripts`, and its `paths` list each test and the scripts it covers, with `scripts/test.sh` and `scripts/lib-projects.sh`. `scripts/test.sh` runs the `scripts` arm first with no argument too, since it needs no `node_modules` and no Docker.

S-0027 (accepted 2026-11-21) landed the first test in it, `scripts/test-kluster-kubeconfig.sh`, with T-0188. It agreed with S-0030 on MS-0109 that whichever of the two lands second keeps one `scripts` arm and one tier, with both stories' lines and paths. This superseded S-0027's earlier decision to run its test directly with `sh`.

S-0028 (accepted 2026-11-27) landed the second, `scripts/kluster-teardown.test.sh`. T-0162 added `system-flow.yaml` to its touches for it, because the tier is written with `flai manifest set`. On TH-0085's rebase conflicts it kept both: "scripts/test.sh's `scripts` arm runs S-0027's test, then S-0028's. The `scripts` tier's paths are the union of both stories' paths." Conflicts of this kind on `scripts/test.sh`, `system-flow.yaml`, and `scripts/README.md` are additive, and whichever story lands second keeps every story's lines (MS-0116, MS-0117, MS-0119). The replaced `paths` line needs `--keep-removal system-flow.yaml` at acceptance (D-0055).

The one exception is the integration harness's own test. Four minutes after TH-0079, the operator answered S-0031's TH-0080: "Yes: add the harness tier of S-0031's own with flai manifest set tests=..., as you recommend. Its paths (integration/scripts, integration/config, the signet push) are not the scripts tier's, and S-0031 should not wait on S-0030." So the `harness` tier, `scripts/test.sh harness`, runs `scripts/harness-config.test.mjs` with `node --test`. Its paths are that test, `scripts/kluster-signet-push.mjs`, `scripts/kluster-signet.sh`, `integration/scripts/**`, and `integration/config/authstar/**`, with `scripts/test.sh` and `scripts/lib-projects.sh`. S-0031 (accepted 2026-11-27) landed it. On TH-0086 and TH-0088 it kept main's `scripts` lines and added `harness` beside them, through a second `known=` line, so the branch removed none of main's lines (T-0189).

S-0037 (accepted 2026-11-28) asked again. Its planner wrote on TH-0092: "I did not add the new files to the scripts tier's `paths` in `system-flow.yaml`, because that list is yours." The orchestrator's recommendation there answered from this entry: T-0203 adds them. S-0037 put its shell check `scripts/check-harness-tower-urls.sh` and its test in the `scripts` tier, though the check reads the harness's config. Its narrative records: "T-0203's check runs on the harness's config and manifests, so the scripts tier's paths list `integration/config/authstar/**` and `integration/manifests/**` as well as the check and its test. A change to either then runs the check." It also listed `scripts/README.md`, which documents the check.

S-0046 (accepted 2026-11-28) added `scripts/kluster-signet-forward.test.sh` to the tier, in parallel with S-0037. Its narrative records the agreement on MS-0132: "S-0046 adds only its one test path to the `scripts` tier's `paths` line in `system-flow.yaml`. Either story may go first, and the second rebase keeps both entries (D-0055)." And at its rebase: "Resolved the S-0037 rebase conflicts by keeping both sides. The sync flags `system-flow.yaml`'s replaced `paths` line as a removal, so acceptance needs `--keep-removal system-flow.yaml`."

S-0058 (accepted 2026-11-28) put the unit tests of a Node script under `integration/scripts/`, its `ws-echo` upstream, in the harness tier's one file rather than a file of their own. Its narrative: "The upstream's unit tests go in scripts/harness-config.test.mjs, added to T-0245's touches: the harness tier runs only that file." The tier's `integration/scripts/**` path already selects the script (D-0100).

S-0065 (accepted 2026-12-02) added `scripts/release-image.test.sh` to the tier while S-0064 added its own. Its narrative records: "Rebased onto accepted S-0064 (MS-0156): kept both stories' lines in scripts/test.sh's scripts arm, the scripts tier's paths in system-flow.yaml, and scripts/README.md (D-0067). The sync reads the replaced paths line as a removal of one line main added; nothing of main's is lost, so acceptance needs --keep-removal system-flow.yaml (D-0055)."

So a new shell test under `scripts/` joins the `scripts` tier, and its `paths` name every file it reads, harness config included. A Node test of a harness script or config goes in `scripts/harness-config.test.mjs`, the `harness` tier. Ask the operator before adding a third.

Source: TH-0079, S-0030, S-0027, S-0028, TH-0080, S-0031, S-0037, TH-0092, S-0046 (`wip/archive/agents/S-0046.md` § Decisions), S-0058 (`wip/archive/agents/S-0058.md` § Decisions), T-0245, S-0065 (`wip/archive/agents/S-0065.md` § Decisions).
