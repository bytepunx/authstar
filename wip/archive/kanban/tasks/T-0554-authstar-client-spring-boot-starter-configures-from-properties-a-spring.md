---
id: T-0554
type: task
nature: feature
title: authstar-client-spring-boot-starter configures from properties a Spring Security filter that puts the claims in the security context
status: done
parent: S-0134
owner: bytepunx
created: 2026-12-16T06:03:14Z
updated: 2026-12-22T09:18:56Z
transitions:
  - to: ready
    at: 2026-12-22T09:09:33Z
    by: agent-S-0134
  - to: in-progress
    at: 2026-12-22T09:09:34Z
    by: agent-S-0134
  - to: done
    at: 2026-12-22T09:18:56Z
    by: agent-S-0134
stream: S-0134
tags: [clients, java, spring]
touches: [clients/java/pom.xml, clients/java/spring-boot-starter/pom.xml, clients/java/spring-boot-starter/src/main/java/io/github/bytepunx/authstar/client/spring/AuthstarAutoConfiguration.java, clients/java/spring-boot-starter/src/main/java/io/github/bytepunx/authstar/client/spring/AuthstarProperties.java, clients/java/spring-boot-starter/src/main/java/io/github/bytepunx/authstar/client/spring/AuthstarAuthenticationToken.java, clients/java/spring-boot-starter/src/main/resources/META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports, clients/java/spring-boot-starter/src/test/java/io/github/bytepunx/authstar/client/spring/AuthstarAutoConfigurationTest.java, clients/java/spring-boot-starter/src/main/java/io/github/bytepunx/authstar/client/spring/AuthstarAuthenticationFilter.java, clients/java/spring-boot-starter/src/main/java/io/github/bytepunx/authstar/client/spring/package-info.java]
after: [T-0551, T-0553]
usage:
  source: log
  seconds: 562
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 52
      output: 24145
      cache_read: 5773169
      cache_write: 73385
      cost: 2.1309
---
# T-0554 authstar-client-spring-boot-starter configures from properties a Spring Security filter that puts the claims in the security context

## Work

Add the `spring-boot-starter` module, artifact `authstar-client-spring-boot-starter`, to the parent POM, on current Spring Boot and Spring Security. `AuthstarProperties` (prefix `authstar`) names the JWKS URL and expected tenant, or the per-tenant mode with a resolver bean the application gives. `AuthstarAutoConfiguration` builds the key source and verifier from them and adds a Spring Security filter that verifies the Bearer token and sets an `AuthstarAuthenticationToken` holding the claims, with roles as `ROLE_`-prefixed authorities and permissions as `PERMISSION_`-prefixed ones, so the two stay apart. A refused token answers through Spring Security's entry point with the status `ErrorReason` carries; a degraded token authenticates with no roles or permissions. The application can override each bean.

Test it with Spring Boot's test support and MockMvc for each case the story's third criterion lists.

It waits for T-0551, whose key sources it builds from properties, and for T-0553, which changes the parent POM before it.

## Done when

- `mvn verify` passes in `clients/java` with the module.
- An application with only the starter and the two properties rejects a request without a token.

## Notes
