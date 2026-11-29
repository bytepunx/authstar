---
id: D-0101
title: "A Node script run from a ConfigMap mount is a symlink, so a main-module check that compares argv[1] unresolved never matches and the script exits 0: compare both sides' real paths"
kind: cause
sources: [S-0058, T-0277]
topics: [integration, kluster, node, shell, testing]
paths: [integration/scripts/ws-echo-upstream.mjs, integration/manifests/18-ws-echo.yaml]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0101 A Node script run from a ConfigMap mount is a symlink, so a main-module check that compares argv[1] unresolved never matches and the script exits 0: compare both sides' real paths

S-0058's first kluster deploy showed `ws-echo` exiting 0 at once from its ConfigMap mount. Its narrative records the cause under Decisions: "S-0058's first kluster deploy showed ws-echo exiting 0 from its ConfigMap mount (symlinked script, main-module check on unresolved argv[1])."

Kubernetes mounts each ConfigMap key as a symlink into a timestamped data folder. Node resolves a module's own path, so `import.meta.url` names the real file, while `process.argv[1]` keeps the symlink's path. A check that compares the two as given is false, the script skips its `listen`, and the process ends cleanly. No test outside the cluster shows it, since there the path is a plain file.

T-0277 fixed it: `isMain` in `integration/scripts/ws-echo-upstream.mjs` compares `realpathSync(process.argv[1])` with `realpathSync(fileURLToPath(import.meta.url))`. Its log: "ws-echo's main-module check compares real paths, so it listens from its ConfigMap mount." Any other script the harness runs from a ConfigMap, such as chronicle's tls-front, needs the same check if it guards its entry point.

Source: S-0058 (`wip/archive/agents/S-0058.md` § Decisions), T-0277.
