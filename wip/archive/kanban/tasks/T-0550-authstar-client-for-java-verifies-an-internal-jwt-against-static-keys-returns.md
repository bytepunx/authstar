---
id: T-0550
type: task
nature: feature
title: authstar-client for Java verifies an internal JWT against static keys, returns typed claims, and passes every conformance vector
status: done
parent: S-0134
owner: bytepunx
created: 2026-12-16T06:02:49Z
updated: 2026-12-22T09:01:53Z
transitions:
  - to: ready
    at: 2026-12-22T08:53:21Z
    by: agent-S-0134
  - to: in-progress
    at: 2026-12-22T08:55:33Z
    by: agent-S-0134
  - to: done
    at: 2026-12-22T09:01:53Z
    by: agent-S-0134
stream: S-0134
tags: [clients, java]
touches: [clients/java/pom.xml, clients/java/.gitignore, clients/java/core/pom.xml, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/package-info.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/InternalClaims.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/EnrichmentStatus.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/ErrorReason.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/AuthstarJwtException.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/InternalJwtVerifier.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/KeySource.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/StaticKeySource.java, clients/java/core/src/test/java/io/github/bytepunx/authstar/client/InternalJwtVerifierTest.java, clients/java/core/src/test/java/io/github/bytepunx/authstar/client/ConformanceTest.java]
usage:
  source: log
  seconds: 380
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 34
      output: 15653
      cache_read: 3742625
      cache_write: 47574
      cost: 1.3814
---
# T-0550 authstar-client for Java verifies an internal JWT against static keys, returns typed claims, and passes every conformance vector

## Work

Create the Maven build at `clients/java`: a parent `pom.xml` (group `io.github.bytepunx`, the oldest Java LTS that current Spring Boot supports as its release level, dependency and plugin versions managed in one place) and the `core` module, artifact `authstar-client`. Choose a maintained JOSE library, and say why in the package's `package-info` or the module's README section.

Write immutable typed claims, `ErrorReason` with the contract's codes and the HTTP status each gives (401, or 503 for `key-resolution-failed`), `AuthstarJwtException`, the `KeySource` interface, static keys from a JWKS document, and `InternalJwtVerifier` with a `Clock` for the time to verify at. Follow `clients/conformance/README.md` rule by rule. Test the cases in `InternalJwtVerifierTest`, and in `ConformanceTest` read `clients/conformance/jwks.json` and `vectors.json` and check every vector.

This task waits for none: it is the build's first.

## Done when

- `mvn verify` passes in `clients/java` (run through Docker, as the host has no JDK), every vector included.
- A degraded token returns claims and throws nothing.

## Notes
