---
title: npm and install-script approvals
updated: 2026-12-18
status: active
topics: [node, sveltekit]
---

# npm

Every Node project installs from its committed `package-lock.json` with `npm ci`, through `scripts/lib-projects.sh`'s `install_project`, which `make install` runs for every project and each test tier runs for its own project when it has no `node_modules` or its lockfile changed since its install. This host runs npm 12.2.2 with Node 24.

## Install scripts need approval

npm 12 runs no dependency's install script unless the project's `package.json` approves it in `allowScripts`. An unapproved script is blocked: the package installs, but nothing it would build or download at install time exists, and `npm ci` warns about it. An explicit `false` records that the script was considered and denied, and silences the warning.

Approve or deny with `npm install-scripts approve <pkg>` or `npm install-scripts deny <pkg>` in the project's folder. The command refuses the whole call with `ENOMATCH` when the project does not install a package it names. It reads what is installed in `node_modules`, so run `npm ci` first. It writes `package.json` even with `--dry-run`.

## The guard

`install_project` runs `scripts/check-install-scripts.sh` after each project's `npm ci`, in `make install` and in a test tier alike, and fails, naming the project and the package, in two cases:

- npm blocked an install script that the project's `allowScripts` neither approves nor denies. `npm install-scripts ls --json` lists each such script as a change `pending`, keyed by `<pkg>@<version>`, and exits 0 either way; `npm install-scripts ls` prints the same for a reader.
- In herald, keep, or tower, a farmhash copy under `node_modules` does not load. Every copy is loaded, not only the hoisted one, since herald and keep install two versions.

The approvals name exact versions, so a lockfile bump that moves farmhash blocks its build again; the guard makes that fail at `make install` instead of at the test tier. When it fails, run `npm install-scripts approve <pkg>` or `npm install-scripts deny <pkg>` in the project it names, add the decision to the table below, and run `make install` again.

## What each project approves

| Project | Approved | Denied |
|---------|----------|--------|
| herald | `farmhash@3.3.1`, `farmhash@5.0.1` | `cpu-features`, `esbuild`, `protobufjs`, `ssh2` |
| keep | `farmhash@3.3.1`, `farmhash@5.0.1` | `cpu-features`, `esbuild`, `protobufjs`, `ssh2` |
| chronicle | none | `cpu-features`, `esbuild`, `protobufjs`, `ssh2` |
| lookout | none | `cpu-features`, `esbuild`, `protobufjs`, `ssh2` |
| web | none | `esbuild`, `protobufjs` |
| steward | none | `esbuild`, `protobufjs` |
| tower | `cpu-features@0.0.10`, `esbuild@0.28.1`, `farmhash@3.3.1`, `fsevents@2.3.3`, `protobufjs@7.6.5`, `ssh2@1.17.0` | none |
| clients/typescript | `esbuild@0.27.7` | none |
| chart/hook | none | `esbuild`, `protobufjs` |

## Why

- `farmhash` 3.3.1 builds a native module at install time, and herald and keep load it through `consequent` and `haberdasher`. Without the approval their suites fail with `Cannot find module './build/Debug/farmhash.node'`. 5.0.1, through `node-flakes`, ships prebuilt binaries and builds nothing, but is approved with it.
- The other scripts are denied because no build or suite needs them. `esbuild` and `protobufjs` only check or download a binary that their packages already resolve without the script. `ssh2` and `cpu-features` only speed up testcontainers' SSH connections ([testcontainers.md](testcontainers.md)).
- tower keeps the entry it had before S-0020, which was written before the audit fix and works.
- chart/hook denies `esbuild` and `protobufjs` for the same reason: its suite passes without their scripts.
