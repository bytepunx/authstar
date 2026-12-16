---
id: T-0562
type: task
nature: feature
title: The .NET packages are a release-please component that a workflow packs and pushes to NuGet on its tag
status: backlog
parent: S-0135
owner: bytepunx
created: 2026-12-16T06:04:43Z
updated: 2026-12-16T06:04:43Z
transitions: []
stream: S-0135
tags: [clients, dotnet, release, ci]
touches: [clients/dotnet/Directory.Build.props, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-dotnet.yml", docs/operators/index.md]
after: [T-0561]
---
# T-0562 The .NET packages are a release-please component that a workflow packs and pushes to NuGet on its tag

## Work

Give `Directory.Build.props` the package metadata NuGet shows (IDs `Authstar.Client` and `Authstar.Client.AspNetCore`, description, license expression, repository URL, readme, symbols package, deterministic and source-linked builds) and one version for both. Add `dotnet` to `clients/release-please-config.json` as a component whose version release-please writes in that file, and to the manifest at `0.1.0`. Write `.github/workflows/publish-dotnet.yml`: on the component's tag, test, `dotnet pack`, and `dotnet nuget push` both packages, authenticated by NuGet Trusted Publishing where the account offers it, else by an API key from a repository secret. In `docs/operators/index.md`, list the operator's one-time steps: the NuGet account or organization that owns the IDs, reserving the `Authstar.` prefix if wanted, and the trusted publisher or the secret. Check the IDs are free on NuGet; if one is taken, ask on the story's thread before going on.

It waits for T-0561, the last code change, and changes `Directory.Build.props` after T-0557.

## Done when

- `dotnet pack` gives both `.nupkg` files with the metadata and one version.
- The operators guide names the packages and the steps.

## Notes
