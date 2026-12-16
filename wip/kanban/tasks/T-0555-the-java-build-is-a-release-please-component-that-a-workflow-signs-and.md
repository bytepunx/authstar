---
id: T-0555
type: task
nature: feature
title: The Java build is a release-please component that a workflow signs and publishes to Maven Central on its tag
status: backlog
parent: S-0134
owner: bytepunx
created: 2026-12-16T06:03:22Z
updated: 2026-12-16T06:03:22Z
transitions: []
stream: S-0134
tags: [clients, java, release, ci]
touches: [clients/java/pom.xml, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-java.yml", docs/operators/index.md]
after: [T-0554]
---
# T-0555 The Java build is a release-please component that a workflow signs and publishes to Maven Central on its tag

## Work

Give the parent POM what Maven Central requires of every artifact (name, description, URL, license, developers, SCM, sources and javadoc jars, GPG signatures) in a release profile, with the Central Portal's publishing plugin. Add `java` to `clients/release-please-config.json` as a `maven` component that bumps every module's version together, and to the manifest at `0.1.0`. Write `.github/workflows/publish-java.yml`: on the component's tag, `mvn verify`, then deploy the three artifacts with the release profile, signing with a key and publishing with a portal token read from repository secrets. In `docs/operators/index.md`, list the operator's one-time steps: verify the `io.github.bytepunx` namespace on the Central Portal, make the signing key and publish its public half, and store the key, its passphrase, and the portal token as the secrets the workflow names.

It waits for T-0554, the last module, and changes the parent POM after it.

## Done when

- `mvn verify -Prelease -Dgpg.skip` passes and builds the sources and javadoc jars of all three artifacts.
- The operators guide names the namespace, the secrets, and the steps.

## Notes
