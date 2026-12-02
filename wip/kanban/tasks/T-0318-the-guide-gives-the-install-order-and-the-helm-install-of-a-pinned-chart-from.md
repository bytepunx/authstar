---
id: T-0318
type: task
nature: feature
title: The guide gives the install order and the helm install of a pinned chart from the registry, with its values file and what the hook's failures mean
status: backlog
parent: S-0073
owner: bytepunx
created: 2026-11-29T13:49:05Z
updated: 2026-11-29T13:49:05Z
transitions: []
stream: S-0073
tags: [docs]
touches: [docs/operators/install.md]
after: [T-0317]
---
# T-0318 The guide gives the install order and the helm install of a pinned chart from the registry, with its values file and what the hook's failures mean

## Work

Add the install section to `docs/operators/install.md`: the order (prerequisites, signet project, Secrets, chart), a values file setting the `global` values (S-0066), the database hosts and admin Secret (S-0068), the hook's token Secret and switches (S-0069, S-0070), and `helm install authstar oci://<registry>/charts/authstar --version <X.Y.Z>` (S-0067). Say what the hook and the database Job do, in order, and for each failure they report what it means and what to fix. Run the install from the published chart, or from `scripts/chart-package.sh`'s package where none is published yet, against kluster, and mark what was not run. It waits for the prerequisites section, in the same file.

## Done when

- The section covers story criterion 3, every command marked run or not run
- The markdown lint passes on the file

## Notes
