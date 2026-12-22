package io.github.bytepunx.authstar.client;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.nimbusds.jose.jwk.Curve;
import com.nimbusds.jose.jwk.ECKey;
import com.nimbusds.jose.jwk.gen.ECKeyGenerator;
import io.github.bytepunx.authstar.client.JwksKeySourceTest.MutableClock;
import io.github.bytepunx.authstar.client.JwksKeySourceTest.TestJwksServer;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class PerTenantJwksKeySourceTest {
  private static ECKey acmeKey;
  private static ECKey globexKey;
  private TestJwksServer server;
  private MutableClock clock;
  private final Map<String, String> domains = new ConcurrentHashMap<>();
  private final AtomicInteger resolves = new AtomicInteger();

  @BeforeAll
  static void keys() throws Exception {
    acmeKey = new ECKeyGenerator(Curve.P_256).keyID("k1").generate();
    globexKey = new ECKeyGenerator(Curve.P_256).keyID("k1").generate();
  }

  @BeforeEach
  void start() throws Exception {
    server = TestJwksServer.start();
    server.serve("/acme.test/jwks.json", JwksKeySourceTest.jwks(acmeKey));
    server.serve("/globex.test/jwks.json", JwksKeySourceTest.jwks(globexKey));
    domains.put("acme", "acme.test");
    domains.put("globex", "globex.test");
    clock = new MutableClock(Instant.ofEpochSecond(1_767_225_600L));
  }

  @AfterEach
  void stop() {
    server.stop();
  }

  /** A source whose tenant JWKS URLs point at the test server, by domain. */
  private PerTenantJwksKeySource source(PerTenantJwksKeySource.DomainResolver resolver) {
    return PerTenantJwksKeySource.builder(resolver)
        .tenantJwksUrl(domain -> server.url("/" + domain + "/jwks.json"))
        .httpClient(server.client())
        .clock(clock)
        .timeout(Duration.ofSeconds(5))
        .build();
  }

  private PerTenantJwksKeySource source() {
    return source(
        tenant -> {
          resolves.incrementAndGet();
          return domains.get(tenant);
        });
  }

  @Test
  void theDefaultUrlIsTheTenantsReservedAuthstarHost() {
    assertEquals(
        "https://authstar.acme.com/.well-known/jwks.json", PerTenantJwksKeySource.tenantJwksUrl("acme.com"));
  }

  @Test
  void eachTenantHasItsOwnKeysResolvedOnce() throws Exception {
    PerTenantJwksKeySource src = source();
    assertEquals(acmeKey.toECPublicKey(), src.key("acme", "k1"));
    assertEquals(globexKey.toECPublicKey(), src.key("globex", "k1"));
    assertEquals(acmeKey.toECPublicKey(), src.key("acme", "k1"));
    assertEquals(globexKey.toECPublicKey(), src.key("globex", "k1"));
    assertEquals(2, resolves.get());
    assertEquals(1, server.fetches("/acme.test/jwks.json"));
    assertEquals(1, server.fetches("/globex.test/jwks.json"));
  }

  @Test
  void aTenantThatIsNotOneDnsLabelIsRefusedBeforeTheResolverOrAnyFetch() {
    PerTenantJwksKeySource src = source();
    for (String tenant : List.of("acme.test", "acme/x", "../acme", "Acme", "-acme", "acme-", "", "a".repeat(64))) {
      AuthstarJwtException e = assertThrows(AuthstarJwtException.class, () -> src.key(tenant, "k1"), tenant);
      assertEquals(ErrorReason.MISSING_CLAIM, e.reason(), tenant);
    }
    assertEquals(ErrorReason.MISSING_CLAIM, assertThrows(AuthstarJwtException.class, () -> src.key(null, "k1")).reason());
    assertEquals(0, resolves.get());
    assertEquals(0, server.fetches("/acme.test/jwks.json"));
  }

  @Test
  void aTenantTheResolverDoesNotKnowIsKeyResolutionFailedAndNotKept() throws Exception {
    PerTenantJwksKeySource src = source();
    assertEquals(ErrorReason.KEY_RESOLUTION_FAILED, assertThrows(AuthstarJwtException.class, () -> src.key("initech", "k1")).reason());
    server.serve("/initech.test/jwks.json", JwksKeySourceTest.jwks(acmeKey));
    domains.put("initech", "initech.test");
    assertEquals(acmeKey.toECPublicKey(), src.key("initech", "k1"));
    assertEquals(2, resolves.get());
  }

  @Test
  void aResolverThatThrowsIsKeyResolutionFailed() {
    PerTenantJwksKeySource src =
        source(
            tenant -> {
              throw new java.io.IOException("tower is down");
            });
    assertEquals(ErrorReason.KEY_RESOLUTION_FAILED, assertThrows(AuthstarJwtException.class, () -> src.key("acme", "k1")).reason());
  }

  @Test
  void aDomainThatIsNotAPlainHostIsKeyResolutionFailedBeforeAnyFetch() {
    for (String domain : List.of("evil.test/x", "evil.test:8443", "user@evil.test", "evil.test?x", "Evil.test", "evil..test")) {
      PerTenantJwksKeySource src = source(tenant -> domain);
      AuthstarJwtException e = assertThrows(AuthstarJwtException.class, () -> src.key("acme", "k1"), domain);
      assertEquals(ErrorReason.KEY_RESOLUTION_FAILED, e.reason(), domain);
    }
  }

  @Test
  void aVerifierWithAnyTenantVerifiesEachTenantsTokenWithItsOwnKeys() throws Exception {
    InternalJwtVerifier verifier = InternalJwtVerifier.builder(source()).anyTenant().clock(clock).build();
    assertEquals("acme", verifier.verify(JwksKeySourceTest.token(acmeKey, "acme", clock.instant())).tenant());
    assertEquals("globex", verifier.verify(JwksKeySourceTest.token(globexKey, "globex", clock.instant())).tenant());

    // A token naming acme but signed with globex's key does not verify under acme's keys.
    String forged = JwksKeySourceTest.token(globexKey, "acme", clock.instant());
    assertEquals(ErrorReason.SIGNATURE_INVALID, assertThrows(AuthstarJwtException.class, () -> verifier.verify(forged)).reason());
  }
}
