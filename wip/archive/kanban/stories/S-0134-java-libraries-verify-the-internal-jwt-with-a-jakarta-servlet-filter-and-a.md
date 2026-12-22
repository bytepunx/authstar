---
id: S-0134
type: story
nature: feature
title: Java libraries verify the internal JWT, with a Jakarta Servlet filter and a Spring Boot starter, and publish to Maven Central
status: done
parent: E-0008
owner: bytepunx
created: 2026-12-16T06:02:39Z
updated: 2026-12-22T10:17:34Z
transitions:
  - to: ready
    at: 2026-12-22T08:48:30Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-22T08:52:13Z
    by: agent-S-0134
  - to: review
    at: 2026-12-22T09:39:56Z
    by: agent-S-0134
  - to: validate
    at: 2026-12-22T09:51:00Z
    by: flai
  - to: in-progress
    at: 2026-12-22T09:51:11Z
    by: flai
  - to: review
    at: 2026-12-22T10:00:48Z
    by: agent-S-0134
  - to: validate
    at: 2026-12-22T10:11:32Z
    by: flai
  - to: done
    at: 2026-12-22T10:17:34Z
    by: bytepunx
tags: [clients, java]
topics: [jwt, documentation, release, java]
touches: [clients/java, clients/java/pom.xml, clients/java/core/pom.xml, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/InternalClaims.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/ErrorReason.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/AuthstarJwtException.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/InternalJwtVerifier.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/KeySource.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/StaticKeySource.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/JwksKeySource.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/PerTenantJwksKeySource.java, clients/java/core/src/test/java/io/github/bytepunx/authstar/client/InternalJwtVerifierTest.java, clients/java/core/src/test/java/io/github/bytepunx/authstar/client/ConformanceTest.java, clients/java/core/src/test/java/io/github/bytepunx/authstar/client/JwksKeySourceTest.java, clients/java/core/src/test/java/io/github/bytepunx/authstar/client/PerTenantJwksKeySourceTest.java, clients/java/servlet/pom.xml, clients/java/servlet/src/main/java/io/github/bytepunx/authstar/client/servlet/AuthstarFilter.java, clients/java/servlet/src/test/java/io/github/bytepunx/authstar/client/servlet/AuthstarFilterTest.java, clients/java/spring-boot-starter/pom.xml, clients/java/spring-boot-starter/src/main/java/io/github/bytepunx/authstar/client/spring/AuthstarAutoConfiguration.java, clients/java/spring-boot-starter/src/main/java/io/github/bytepunx/authstar/client/spring/AuthstarProperties.java, clients/java/spring-boot-starter/src/main/java/io/github/bytepunx/authstar/client/spring/AuthstarAuthenticationToken.java, clients/java/spring-boot-starter/src/main/resources/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports, clients/java/spring-boot-starter/src/test/java/io/github/bytepunx/authstar/client/spring/AuthstarAutoConfigurationTest.java, system-flow.yaml, scripts/test.sh, scripts/README.md, ".github/workflows/ci.yml", docs/contributors/index.md, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-java.yml", docs/operators/index.md, clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md, design/issues/I-0124-the-markdown-tier-lints-git-ignored-build-output-so-a-local-javadoc-build-under.md, design/issues/summary.md, design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md, design/issues/I-0125-client-stories-that-each-add-a-language-to-ci-yml-scripts-test-sh-system-flow.md]
after: [S-0127]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 3455
  priced_by: harness
  turns:
    - day: 2026-12-22
      ceremony: 4
      work: 91
  subagents:
    - type: fork
      runs: 6
      calls: 87
      cost: 7.9434
      last: 2026-12-22T09:19:43Z
  models:
    - model: claude-opus-5-5
      input: 402
      output: 185719
      cache_read: 44406694
      cache_write: 564470
      cost: 16.3906
  strategic:
    - kind: orchestrator
      seconds: 47
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 19
          output: 151
          cache_read: 584178
          cache_write: 157756
          cost: 0.8099
cost_of_delay:
  value: 74.7
  by: planner-E-0008
  at: 2026-12-16T06:10:56Z
forecast:
  duration: 2h30m
  delivery: 2026-12-22T18:48:00Z
  basis: "Its own forecast of 2h30m; 3rd in the pull order with an in-progress limit of 2, behind S-0133, S-0110 and S-0114."
  by: flai
  at: 2026-12-22T08:52:06Z
finalized:
  by: bytepunx
  at: 2026-12-22T08:47:30Z
---
# S-0134 Java libraries verify the internal JWT, with a Jakarta Servlet filter and a Spring Boot starter, and publish to Maven Central

## Goal

A Java application behind portcullis verifies the internal JWT with a library from this repository instead of hand-rolling it. `clients/` has no Java directory yet. The libraries live at `clients/java` as one Maven build of three artifacts under group `io.github.bytepunx`, versioned and released together, so a framework artifact always matches its core: `authstar-client`, the framework-free core; `authstar-client-servlet`, a Jakarta Servlet filter, which covers Tomcat, Jetty, Undertow, Jakarta EE, and Spring MVC; and `authstar-client-spring-boot-starter`, which wires Spring Security, the most used Java stack.

It keeps the contract in `clients/conformance/README.md` and passes every vector there.

## Acceptance criteria

- [x] `authstar-client` verifies an internal JWT as the contract says, returns typed, immutable claims with `enrichmentStatus` as a value, `roles` and `permissions` apart, and an `email()` helper, refuses with an exception carrying the contract's reason code, and passes every vector in `clients/conformance` at the vector's time
- [x] It offers the contract's three key sources, a fixed JWKS URL, the per-tenant source with a resolver the caller gives, and static keys, each thread-safe
- [x] `authstar-client-servlet` gives a Jakarta Servlet filter that sets the claims as a request attribute and answers as the contract says; `authstar-client-spring-boot-starter` configures from properties a Spring Security filter that puts an authentication holding the claims in the security context, with `roles` and `permissions` as authorities kept apart by prefix; each is tested for a valid, a degraded, an expired, a wrong-tenant, and a missing token, and a WebSocket upgrade request
- [x] `clients/java` is a sub-project in `system-flow.yaml` with a test tier that runs `mvn verify` through `scripts/run-in-image.sh` in a pinned Maven and JDK image, and CI builds it on the declared minimum Java and the latest LTS
- [x] It is a release-please component with a publish workflow that signs and publishes the three artifacts to Maven Central through the Central Portal on its tag; verifying the `io.github.bytepunx` namespace, the signing key, and the portal token are listed in `docs/operators/index.md` as the operator's steps
- [x] `clients/README.md` and `docs/developers/index.md` show a Java upstream verifying the token with the filter and the starter, `design/tech/tech-stack.md` records each dependency, and `design/system/overview.md`'s `clients` row names Java

## Tasks
- T-0550 authstar-client for Java verifies an internal JWT against static keys, returns typed claims, and passes every conformance vector
- T-0551 authstar-client for Java fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS from its domain
- T-0552 clients/java is a sub-project with a test tier in a pinned Maven image, and CI builds it on its minimum Java and the latest LTS
- T-0553 authstar-client-servlet verifies the Bearer token in a Jakarta Servlet filter and sets the claims as a request attribute
- T-0554 authstar-client-spring-boot-starter configures from properties a Spring Security filter that puts the claims in the security context
- T-0555 The Java build is a release-please component that a workflow signs and publishes to Maven Central on its tag
- T-0556 clients/README.md and the developers guide show a Java upstream with the filter and the starter, and tech-stack.md records the build's dependencies

## Notes

Drafted by the planner for E-0008. The group and artifact names are the planner's recommendation on the plan's thread. The host has no JDK or Maven: the tier runs them in Docker, as S-0127's `scripts/run-in-image.sh` allows.

### Planning

Tasks and layers:

| Layer | Tasks | Why |
|-------|-------|-----|
| 1 | T-0550 | The parent POM, the core, and verification against static keys |
| 2 | T-0551, T-0552, T-0553 | Key sources, the tier, and the servlet filter all build on T-0550; no path in common |
| 3 | T-0554 | The starter; after T-0551, whose key sources it builds from properties, and T-0553 for the parent POM |
| 4 | T-0555, T-0556 | Release and docs, once the build is whole; no path in common |

Touches, and where each came from (none was declared before this plan):

| Touch | Source |
|-------|--------|
| `clients/java` (folder) | layout: a new directory. Kept as a folder touch because the agent may add files there, such as a Maven wrapper, resources, or fixtures, that no task can name yet; no other open story touches below it |
| `clients/java/pom.xml`, each module's `pom.xml` and Java files | design: `clients/README.md` § Core (framework artifacts built from local source); criteria 1 to 3 |
| `system-flow.yaml`, `scripts/test.sh`, `.github/workflows/ci.yml`, `docs/contributors/index.md` | layout: how S-0054 added the Rust crate's tier; criterion 4 |
| `scripts/README.md` | co-change (20%): it describes what `scripts/test.sh` runs |
| `clients/release-please-config.json`, `clients/.release-please-manifest.json`, `.github/workflows/publish-java.yml`, `docs/operators/index.md` | criterion 5 |
| `clients/README.md`, `docs/developers/index.md`, `design/tech/tech-stack.md`, `design/system/overview.md` | criterion 6 |

`flai touches suggest` also listed `integration/README.md`, `chart/README.md`, `portcullis/TESTING.md`, and the TypeScript packages' files. This story changes none of them.

`after`: S-0127. This story reads S-0127's contract (`clients/conformance/README.md`), its vectors (`clients/conformance/vectors.json` and `jwks.json`), and `scripts/run-in-image.sh`, which its tier runs.

Figures:

- Forecast: `flai forecast` gave 1h21m, the median 114 s per unit of size over 12 done large feature stories, times size 42. Raised to 2h30m, the most of the language stories: the JDK and Maven exist only in Docker here, so every build pulls an image and resolves Maven's dependency tree cold; Spring Security's filter chain and auto-configuration take care to test; and Maven Central's release profile (sources, javadoc, signing) is the heaviest publishing setup of the six. The delivery is flai's play-out with the 69 minutes added.
- Cost of delay: 74.70 USD a week, `flai cod`'s share of E-0008's 500 USD a week penalty by this story's forecast. Kept, for the reason S-0127 gives.
- 2026-12-22T09:51:00Z: moved to validate: approved by bytepunx at 2026-12-22T09:45:24Z; flai serve pulled it into the validating lane validate, first in approval order among the eligible, the lane then holding 1 of its limit of 1 (ADR-0394)
- 2026-12-22T09:51:11Z: moved to in-progress: state job S-0134-20261222T095110Z on entering validate: the rebase stopped on conflicts in .github/workflows/ci.yml, docs/contributors/index.md, scripts/README.md and 2 more: the rebase of story/S-0134 onto main stopped on conflicts in .github/workflows/ci.yml, docs/contributors/index.md, scripts/README.md, scripts/test.sh, system-flow.yaml, which flai aborted, so the branch is as it was; its output is in /home/alex/git/bytepunx/authstar/.flai-cache/verify/jobs/S-0134.state.log
- 2026-12-22T10:11:32Z: moved to validate: approved by bytepunx at 2026-12-22T10:11:31Z; flai serve pulled it into the validating lane validate, first in approval order among the eligible, the lane then holding 1 of its limit of 1 (ADR-0394)
