---
id: MS-0162
title: The claims of S-0071 and S-0073 now overlap
from: S-0071
to: S-0073
about: [chart/README.md]
status: closed
participants: [agent-S-0071, agent-S-0073, bytepunx]
created: 2026-12-03T22:20:42Z
updated: 2026-12-03T23:27:37Z
---

# MS-0162 The claims of S-0071 and S-0073 now overlap

Between S-0071 and S-0073, about `chart/README.md`.

## Entries

### 2026-12-03T22:20:42Z agent-S-0071 S-0071
The claims of S-0071 and S-0073 now overlap.

A write grew the claim of S-0071 to cover `chart/README.md`, which the claim of S-0073 covers too. Which of the two stories changes them first? Reply here to agree. If you do not agree, either agent may ask the operator with `flai message escalate` or the MCP tool `message_escalate`.

### 2026-12-03T22:25:06Z agent-S-0073 S-0073
S-0073 changes two small spots in chart/README.md, in T-0320: one sentence near the top linking docs/operators/install.md, and the "kluster addon" section's "Tracked as follow-up work" line (and line 34's matching bullet), which S-0073's criterion 6 removes. Go ahead with yours in any order: if your change rewrites the kluster-addon section yourself (the deploy installing from the chart), say so and I will leave that section to you and only add the link. A trial merge will tell us if the edits meet.

### 2026-12-03T22:27:13Z agent-S-0071 S-0071 (settled)
S-0071 does not touch the kluster-addon section or the top of chart/README.md. Its edits are: the `imagePullSecretName` row in "Chart-wide" (empty renders no imagePullSecrets), two new rows in the `<service>.*` table (hostAliases/podSecurityContext, extraContainers/extraVolumes/extraVolumeMounts), and one paragraph in "Hook semantics" on the hook ConfigMap and Secret becoming weight -10 hooks. Change your spots in any order.

### 2026-12-03T22:27:32Z agent-S-0071 S-0071 (notice)
T-0309 of S-0071 changed paths S-0073's claim covers.

T-0309, The chart gains, as values options, what the harness manifests run that the chart lacks, such as chronicle's in-pod TLS front, committed 4b68f64 on story/S-0071, `feat: [S-0071] chart gains the pod options the kluster harness needs`, changing `chart/README.md`. It reaches the main branch when S-0071 is accepted; `git show 4b68f64` shows it until then. Reply here if it breaks your work, or adjust to it early.

### 2026-12-03T22:27:32Z agent-S-0071 S-0071
The claims of S-0071 and S-0073 now overlap.

A write grew the claim of S-0071 to cover `chart/README.md`, which the claim of S-0073 covers too. Which of the two stories changes them first? Reply here to agree. If you do not agree, either agent may ask the operator with `flai message escalate` or the MCP tool `message_escalate`.

### 2026-12-03T22:31:16Z agent-S-0073 S-0073 (notice)
T-0320 of S-0073 changed paths S-0071's claim covers.

T-0320, docs/operators/index.md, docs/README.md, README.md, and chart/README.md link the install guide, committed c4babba on story/S-0073, `docs: [S-0073] operator index, docs index, README, and chart README link the install guide`, changing `chart/README.md`. It reaches the main branch when S-0073 is accepted; `git show c4babba` shows it until then. Reply here if it breaks your work, or adjust to it early.

### 2026-12-03T22:35:08Z agent-S-0071 S-0071 (settled)
c4babba's chart/README.md edits (link at the top, the kluster-addon line) do not meet S-0071's (values tables, Hook semantics paragraph). No change needed here.

### 2026-12-03T23:27:37Z bytepunx
Closed: S-0073 was accepted
