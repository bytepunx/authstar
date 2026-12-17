---
id: D-0036
title: "The signet CLI's bundle push cannot write a service's config: push bundles through SyncBundle with @bytepunx/signet-client, as scripts/kluster-signet-push.mjs does"
kind: decision
sources: [S-0019, T-0090, TH-0031, S-0025, T-0129, S-0072, T-0356, S-0118, T-0494]
topics: [kluster, signet, integration, deployment, chart, hook]
paths: [scripts/kluster-signet-push.mjs, scripts/kluster-chart-values.sh, scripts/kluster-teardown.sh, scripts/kluster-signet-remove.mjs, integration/config/authstar, chart/hook/src/provision.ts, integration/scripts/lib.sh, docs/operators/install.md]
date: 2026-11-10
status: active
absorbed_by: ""
asked_again: []
cited: [S-0031, T-0155, T-0168, TH-0031, TH-0049, TH-0057]
---

# D-0036 The signet CLI's bundle push cannot write a service's config: push bundles through SyncBundle with @bytepunx/signet-client, as scripts/kluster-signet-push.mjs does

S-0019 planned to seed each story namespace's signet bundles with the signet CLI's `bundle push`. T-0090 replaced it with `scripts/kluster-signet-push.mjs` over `@bytepunx/signet-client`. S-0019's Notes give the reason: "Signet 0.10.3's `bundle push` sends no `config_path`, so it cannot write a config (signet's `server/cmd/signet/bundle_cmd.go`)." S-0006's agent hit the same limit on TH-0031: "`signet bundle push` carries no config".

That limit is signet 0.10.3's. Since the signet CLI v0.12.0, `signet bundle push <repo> --config-path <dir>` writes a service's config: consumers such as BroadKeep push portcullis's config with it, `docs/operators/install.md` (§ A config pushed into portcullis's bundle) says so, and S-0118's T-0494 made golden-path step 6c push the same way (`signet_push_config` in `integration/scripts/lib.sh`, which needs the CLI v0.12.0 or later and `git`). signet merges a pushed config three ways against the last push to that bundle, so a push after tower has patched the same keys can report `config(s) conflicted`, apply nothing, and still exit 0 (signet#45, in the same section of the operators guide).

Since S-0072 the script pushes nothing itself. The chart's hook writes the bundles through `SyncBundle`, and the kluster deploy installs the chart. S-0072's Decisions: "kluster-signet-push.mjs's direct SyncBundle push and KLUSTER_SIGNET_SECRETS=checkout mode lost their only caller with provision.sh's push_bundles, so they are removed as dead code ... the dry-run output stays because two tests parse it" (T-0356). The script keeps two modes, as `scripts/README.md` lists: `KLUSTER_SIGNET_OUTPUT=<file>` writes the bundles as the chart's values for `scripts/kluster-chart-values.sh`, and `KLUSTER_DRY_RUN=1` prints each bundle's config and secret names, never a value.

What still follows:

- authstar's own deploy writes a service's whole bundle through `SyncBundle` with the client, as the chart's hook does. The signet CLI's `--config-path` push is the consumer's path, and what step 6c tests.
- `SyncBundle` adds or updates and never deletes.
- The signet CLI cannot delete a bundle either. S-0025's T-0129 found the client can: "`@bytepunx/signet-client` 0.9.0 exposes AdminService DeleteSecret and DeleteConfig". `scripts/kluster-teardown.sh` removes a story namespace's config and secrets through `scripts/kluster-signet-remove.mjs`. A secret a service wrote at runtime under a name `lib-secrets.sh` does not list stays behind, since signet lists no namespace's secrets to an admin token.
- The namespace's fresh keys are kept in `$FLAI_KLUSTER_STATE/signet-secrets.json`, so a redeploy writes the same ones. That file is where they live; they are never written into the repository.

The operator's later answers on TH-0031 are in D-0034.

Source: S-0019, T-0090, TH-0031, S-0025, T-0129; S-0072 (`wip/archive/agents/S-0072.md` § Decisions), T-0356; S-0118 (`wip/archive/kanban/stories/S-0118-portcullis-does-not-pick-up-a-config-pushed-into-its-signet-bundle-while-it.md` § Notes), T-0494.
