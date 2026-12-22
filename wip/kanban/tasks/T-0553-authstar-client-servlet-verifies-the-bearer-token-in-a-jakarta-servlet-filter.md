---
id: T-0553
type: task
nature: feature
title: authstar-client-servlet verifies the Bearer token in a Jakarta Servlet filter and sets the claims as a request attribute
status: done
parent: S-0134
owner: bytepunx
created: 2026-12-16T06:03:05Z
updated: 2026-12-22T09:09:25Z
transitions:
  - to: ready
    at: 2026-12-22T09:02:15Z
    by: agent-S-0134
  - to: in-progress
    at: 2026-12-22T09:06:35Z
    by: agent-S-0134
  - to: done
    at: 2026-12-22T09:09:25Z
    by: agent-S-0134
stream: S-0134
tags: [clients, java, servlet]
touches: [clients/java/pom.xml, clients/java/servlet/pom.xml, clients/java/servlet/src/main/java/io/github/bytepunx/authstar/client/servlet/AuthstarFilter.java, clients/java/servlet/src/test/java/io/github/bytepunx/authstar/client/servlet/AuthstarFilterTest.java, clients/java/servlet/src/main/java/io/github/bytepunx/authstar/client/servlet/package-info.java]
after: [T-0550]
usage:
  source: log
  seconds: 170
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 26
      output: 13202
      cache_read: 2708609
      cache_write: 38897
      cost: 1.0623
---
# T-0553 authstar-client-servlet verifies the Bearer token in a Jakarta Servlet filter and sets the claims as a request attribute

## Work

Add the `servlet` module, artifact `authstar-client-servlet`, to the parent POM, with the Jakarta Servlet API as a provided dependency and the core from the same build. Write `AuthstarFilter`: it reads the `Authorization: Bearer` token, verifies it, sets the claims as a request attribute with a typed static getter, and answers with the status `ErrorReason` carries, with `WWW-Authenticate: Bearer` on a 401. A degraded token passes on. It is configured in code or from filter init parameters. Test it in an embedded servlet container for each case the story's third criterion lists.

It waits for T-0550, which writes the parent POM before it.

## Done when

- `mvn verify` passes in `clients/java` with the module.

## Notes
