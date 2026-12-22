---
id: D-0202
title: "S-0137 cannot rebase onto template-upgrade: its replace-all commit resets 20 project files to the template's stubs, scripts/test.sh among them: template upgrade complete, attempt to resolve issues…"
kind: answer
sources: [TH-0287]
topics: [jwt, documentation, release, elixir, all]
paths: [clients/elixir, clients/elixir/mix.exs, clients/elixir/mix.lock, clients/elixir/.formatter.exs, clients/elixir/lib/authstar_client.ex, clients/elixir/lib/authstar_client/claims.ex, clients/elixir/lib/authstar_client/error.ex, clients/elixir/lib/authstar_client/verifier.ex, clients/elixir/lib/authstar_client/static_keys.ex, clients/elixir/lib/authstar_client/jwks_keys.ex, clients/elixir/lib/authstar_client/per_tenant_keys.ex, clients/elixir/lib/authstar_client/plug.ex, clients/elixir/lib/authstar_client/phoenix.ex, clients/elixir/test/test_helper.exs, clients/elixir/test/authstar_client/verifier_test.exs, clients/elixir/test/authstar_client/conformance_test.exs, clients/elixir/test/authstar_client/jwks_keys_test.exs, clients/elixir/test/authstar_client/per_tenant_keys_test.exs, clients/elixir/test/authstar_client/plug_test.exs, clients/elixir/test/authstar_client/phoenix_test.exs, system-flow.yaml, scripts/test.sh, scripts/README.md, ".github/workflows/ci.yml", docs/contributors/index.md, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-elixir.yml", docs/operators/index.md, clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md, design/issues/I-0116-portcullis-s-authstar-config-test-a-change-made-while-the-watch-was-closed-logs.md, design/issues/summary.md, design/issues/I-0123-a-template-upgrade-checked-out-in-the-main-checkout-becomes-the-base-flai.md]
date: 2026-12-22
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0202 S-0137 cannot rebase onto template-upgrade: its replace-all commit resets 20 project files to the template's stubs, scripts/test.sh among them: template upgrade complete, attempt to resolve issues…

The operator, bytepunx, answered TH-0287 at 2026-12-22T08:23:12Z.

What was asked:

```text
Recommended: put the main checkout back on `main`, or redo the upgrade with `flai upgrade --keep-all` as D-0012 records, and S-0137 syncs as it did before. Nothing in S-0137 has changed since it passed its close-out at 3387e6e.
```

The answer:

```text
template upgrade complete, attempt to resolve issues with rebase and resolution of conflicts
```

Source: TH-0287.
