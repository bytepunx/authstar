---
id: D-0131
title: "When a criterion needs a fact the story's namespace-scoped kluster account cannot read, such as SPIRE's or Dex's version, take it from kluster's chart pin file and each chart's appVersion rather than leave the criterion unticked: the operator sent S-0073 back for one"
kind: decision
sources: [S-0073, T-0330, TH-0138, S-0113, T-0460]
topics: [kluster, documentation, release, postgres, all]
paths: [docs/operators/install.md, integration/README.md]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0131 When a criterion needs a fact the story's namespace-scoped kluster account cannot read, such as SPIRE's or Dex's version, take it from kluster's chart pin file and each chart's appVersion rather than leave the criterion unticked: the operator sent S-0073 back for one

S-0073's criterion 1 asked the install guide to name the proven versions of its prerequisites: SPIRE, Dex, Postgres, RabbitMQ, and ClickHouse. A story's kluster account is namespace-scoped: it cannot read the `spire-system`, `dex`, `signet`, or other namespaces. The agent first went to review with the criterion unticked: "Criterion 1 left unticked rather than guessed: SPIRE and Dex versions are not in the repository and the s-0073 kubeconfig cannot read their namespaces."

The operator, bytepunx, sent S-0073 back from review by hand at 2026-12-03T22:58:05Z with the reason "Unchecked acceptance criteria" (TH-0138).

The agent then met the criterion in T-0330: "the prerequisites' versions come from kluster's chart pin file and each chart's appVersion, since the namespace-scoped account cannot read SPIRE's or Dex's namespaces; RabbitMQ and ClickHouse, which the cluster did report, match the pins." The pin file is `~/.config/kluster/chart-versions.yaml` on the kluster host, and each app version is the chart's `appVersion` from `helm show chart`. `docs/operators/install.md` § Prerequisites says where each version came from. The operator accepted S-0073 at 2026-12-03T23:27:37Z.

D-0049 and D-0129 are the other precedents on a criterion left unticked: the operator decides each one, and here did not accept it.

S-0113 met the same limit for a cause, not a version. Its narrative records: "T-0460 measured the cause locally (bin/S-0113/pg-probe.sh, git-ignored) rather than live: kluster_deploy refused a namespace (S-0099 and S-0100 hold both), and flai guard refuses an agent flai's whole-cluster kubeconfig (ADR-0292 §2). The pinned chart's defaults were read from the cached chart archive." So a story that needs to know how a kluster addon runs reads the pinned chart's values from the cached chart archive and reproduces the behaviour locally under the same limits; it never reaches for flai's whole-cluster kubeconfig. The operator accepted S-0113 on that diagnosis (D-0170).

Source: S-0073 (`wip/archive/agents/S-0073.md` § Decisions), T-0330, TH-0138, S-0113 (`wip/archive/agents/S-0113.md` § Decisions), T-0460.
