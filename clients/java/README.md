# authstar-client for Java

Verifies the internal JWT that authstar's portcullis forwards to its upstreams: ES256, the
key chosen by `kid`, `exp` enforced, and the token's tenant checked. One Maven build of three
artifacts under group `io.github.bytepunx`, versioned and released together:

```xml
<dependency>
  <groupId>io.github.bytepunx</groupId>
  <!-- or authstar-client-servlet, or authstar-client-spring-boot-starter -->
  <artifactId>authstar-client</artifactId>
  <version>0.1.0</version>
</dependency>
```

| Artifact | Needs | Gives |
|----------|-------|-------|
| `authstar-client` | nothing but `nimbus-jose-jwt` | `InternalJwtVerifier`, the claims, the errors with the contract's reasons, and the static, JWKS, and per-tenant key sources |
| `authstar-client-servlet` | a Jakarta Servlet 6 container | `AuthstarFilter`, a filter that verifies the Bearer token and sets the claims as a request attribute |
| `authstar-client-spring-boot-starter` | Spring Boot 4 with Spring Security | An auto-configured Spring Security filter chain, set from `authstar.*` properties, with the claims as the authentication's principal |

```java
InternalJwtVerifier verifier =
    InternalJwtVerifier.builder(JwksKeySource.of("https://acme.example.com/.well-known/jwks.json"))
        .expectedTenant("acme")
        .build();
InternalClaims claims = verifier.verify(token); // throws AuthstarJwtException
```

It needs Java 17 or later. How it verifies, each key source, and each framework's setup are
in the
[clients README](https://github.com/bytepunx/authstar/blob/main/clients/README.md#java),
and the contract it keeps is
[`clients/conformance/README.md`](https://github.com/bytepunx/authstar/blob/main/clients/conformance/README.md).

Licensed under Apache-2.0.
