package io.github.bytepunx.authstar.client.servlet;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.JWSObject;
import com.nimbusds.jose.Payload;
import com.nimbusds.jose.crypto.ECDSASigner;
import com.nimbusds.jose.jwk.Curve;
import com.nimbusds.jose.jwk.ECKey;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.gen.ECKeyGenerator;
import io.github.bytepunx.authstar.client.AuthstarJwtException;
import io.github.bytepunx.authstar.client.EnrichmentStatus;
import io.github.bytepunx.authstar.client.ErrorReason;
import io.github.bytepunx.authstar.client.InternalClaims;
import io.github.bytepunx.authstar.client.InternalJwtVerifier;
import io.github.bytepunx.authstar.client.KeySource;
import io.github.bytepunx.authstar.client.StaticKeySource;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletOutputStream;
import jakarta.servlet.WriteListener;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.ByteArrayOutputStream;
import java.lang.reflect.Proxy;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

/**
 * The filter against hand-made Servlet API fakes: it reads only the request's headers and
 * attributes and writes only the response's status, headers, and body, so the fakes exercise all
 * it does without a container's weight.
 */
class AuthstarFilterTest {
  private static final long NOW = 1_800_000_000L;

  private static ECKey key;
  private static KeySource keys;

  @BeforeAll
  static void keys() throws Exception {
    key = new ECKeyGenerator(Curve.P_256).keyID("k1").generate();
    keys = StaticKeySource.fromJwks(new JWKSet(key.toPublicJWK()).toString());
  }

  @Test
  void validTokenReachesTheChainWithItsClaims() throws Exception {
    Exchange x = run(filter(keys), Map.of("Authorization", "Bearer " + token("acme", payload("ok", NOW + 60))));
    assertTrue(x.reached());
    assertEquals("admin@example.com", x.claims.get().email());
    assertEquals(List.of("member"), x.claims.get().roles());
    assertEquals(List.of("tenant:manage"), x.claims.get().permissions());
    assertNull(x.response.status);
  }

  @Test
  void schemeMatchesInAnyCase() throws Exception {
    Exchange x = run(filter(keys), Map.of("Authorization", "bEaReR " + token("acme", payload("ok", NOW + 60))));
    assertTrue(x.reached());
  }

  @Test
  void degradedTokenReachesTheChainWithItsClaims() throws Exception {
    Map<String, Object> p = payload("degraded", NOW + 60);
    p.remove("accountId");
    p.put("roles", List.of());
    p.put("permissions", List.of());
    Exchange x = run(filter(keys), Map.of("Authorization", "Bearer " + token("acme", p)));
    assertTrue(x.reached());
    assertEquals(EnrichmentStatus.DEGRADED, x.claims.get().enrichmentStatus());
    assertTrue(x.claims.get().isDegraded());
  }

  @Test
  void expiredTokenIs401() throws Exception {
    Exchange x = run(filter(keys), Map.of("Authorization", "Bearer " + token("acme", payload("ok", NOW - 60))));
    assertRefused(x, 401, "Bearer error=\"invalid_token\"", "{\"error\":\"unauthorized\",\"reason\":\"expired\"}");
  }

  @Test
  void wrongTenantTokenIs401() throws Exception {
    Exchange x = run(filter(keys), Map.of("Authorization", "Bearer " + token("globex", payload("ok", NOW + 60))));
    assertRefused(x, 401, "Bearer error=\"invalid_token\"", "{\"error\":\"unauthorized\",\"reason\":\"wrong-tenant\"}");
  }

  @Test
  void missingTokenIs401WithABareChallenge() throws Exception {
    assertRefused(run(filter(keys), Map.of()), 401, "Bearer", "{\"error\":\"unauthorized\"}");
    assertRefused(run(filter(keys), Map.of("Authorization", "Basic dTpw")), 401, "Bearer", "{\"error\":\"unauthorized\"}");
    assertRefused(run(filter(keys), Map.of("Authorization", "Bearer   ")), 401, "Bearer", "{\"error\":\"unauthorized\"}");
  }

  @Test
  void keysThatCannotBeReadAre503WithNoChallenge() throws Exception {
    KeySource down =
        (tenant, kid) -> {
          throw new AuthstarJwtException(ErrorReason.KEY_RESOLUTION_FAILED, "jwks fetch failed");
        };
    Exchange x = run(filter(down), Map.of("Authorization", "Bearer " + token("acme", payload("ok", NOW + 60))));
    assertRefused(x, 503, null, "{\"error\":\"unavailable\",\"reason\":\"key-resolution-failed\"}");
  }

  @Test
  void webSocketUpgradeIsVerifiedAsAnyOtherRequest() throws Exception {
    Map<String, String> upgrade = new HashMap<>();
    upgrade.put("Connection", "Upgrade");
    upgrade.put("Upgrade", "websocket");
    upgrade.put("Sec-WebSocket-Version", "13");
    upgrade.put("Sec-WebSocket-Key", "dGhlIHNhbXBsZSBub25jZQ==");

    assertRefused(run(filter(keys), upgrade), 401, "Bearer", "{\"error\":\"unauthorized\"}");

    upgrade.put("Authorization", "Bearer " + token("acme", payload("ok", NOW + 60)));
    Exchange x = run(filter(keys), upgrade);
    assertTrue(x.reached());
    assertEquals("admin@example.com", x.claims.get().sub());
  }

  @Test
  void claimsAreEmptyWhenTheFilterSetNone() {
    assertFalse(AuthstarFilter.claims(request(Map.of(), new HashMap<>())).isPresent());
  }

  @Test
  void nullVerifierIsRefused() {
    assertThrows(NullPointerException.class, () -> new AuthstarFilter(null));
  }

  @Test
  void claimsAttributeHoldsTheSameClaimsTheHelperReturns() throws Exception {
    Map<String, Object> attributes = new HashMap<>();
    HttpServletRequest req =
        request(Map.of("Authorization", "Bearer " + token("acme", payload("ok", NOW + 60))), attributes);
    FakeResponse res = new FakeResponse();
    filter(keys).doFilter(req, res.proxy(), (rq, rs) -> {});
    assertSame(attributes.get(AuthstarFilter.CLAIMS_ATTRIBUTE), AuthstarFilter.claims(req).get());
  }

  private static void assertRefused(Exchange x, int status, String challenge, String body) {
    assertFalse(x.reached(), "a refused request must not reach the chain");
    assertEquals(status, x.response.status);
    assertEquals(challenge, x.response.headers.get("www-authenticate"));
    assertEquals("application/json", x.response.contentType);
    assertEquals(body, x.response.body.toString(StandardCharsets.UTF_8));
  }

  private static AuthstarFilter filter(KeySource source) {
    return new AuthstarFilter(
        InternalJwtVerifier.builder(source)
            .expectedTenant("acme")
            .clock(Clock.fixed(Instant.ofEpochSecond(NOW), ZoneOffset.UTC))
            .build());
  }

  /** What one request through the filter did. */
  private static final class Exchange {
    final FakeResponse response = new FakeResponse();
    final AtomicReference<Optional<InternalClaims>> reachedWith = new AtomicReference<>();
    Optional<InternalClaims> claims = Optional.empty();

    boolean reached() {
      return reachedWith.get() != null;
    }
  }

  private static Exchange run(AuthstarFilter filter, Map<String, String> headers)
      throws java.io.IOException, ServletException {
    Exchange x = new Exchange();
    HttpServletRequest req = request(headers, new HashMap<>());
    FilterChain chain = (rq, rs) -> x.reachedWith.set(AuthstarFilter.claims(rq));
    filter.doFilter(req, x.response.proxy(), chain);
    if (x.reached()) {
      x.claims = x.reachedWith.get();
    }
    return x;
  }

  /** A GET request with {@code headers}, matched in any case, and {@code attributes}. */
  private static HttpServletRequest request(Map<String, String> headers, Map<String, Object> attributes) {
    Map<String, String> lower = new HashMap<>();
    headers.forEach((k, v) -> lower.put(k.toLowerCase(Locale.ROOT), v));
    return (HttpServletRequest)
        Proxy.newProxyInstance(
            AuthstarFilterTest.class.getClassLoader(),
            new Class<?>[] {HttpServletRequest.class},
            (proxy, method, args) -> {
              switch (method.getName()) {
                case "getHeader":
                  return lower.get(((String) args[0]).toLowerCase(Locale.ROOT));
                case "getMethod":
                  return "GET";
                case "getAttribute":
                  return attributes.get((String) args[0]);
                case "setAttribute":
                  attributes.put((String) args[0], args[1]);
                  return null;
                case "toString":
                  return "fake request";
                default:
                  throw new UnsupportedOperationException("the filter called " + method);
              }
            });
  }

  /** Records the status, headers, content type, and body the filter writes. */
  private static final class FakeResponse {
    Integer status;
    String contentType;
    final Map<String, String> headers = new HashMap<>();
    final ByteArrayOutputStream body = new ByteArrayOutputStream();

    HttpServletResponse proxy() {
      ServletOutputStream out =
          new ServletOutputStream() {
            @Override
            public boolean isReady() {
              return true;
            }

            @Override
            public void setWriteListener(WriteListener listener) {}

            @Override
            public void write(int b) {
              body.write(b);
            }
          };
      return (HttpServletResponse)
          Proxy.newProxyInstance(
              AuthstarFilterTest.class.getClassLoader(),
              new Class<?>[] {HttpServletResponse.class},
              (proxy, method, args) -> {
                switch (method.getName()) {
                  case "setStatus":
                    status = (Integer) args[0];
                    return null;
                  case "setHeader":
                    headers.put(((String) args[0]).toLowerCase(Locale.ROOT), (String) args[1]);
                    return null;
                  case "setContentType":
                    contentType = (String) args[0];
                    return null;
                  case "setContentLength":
                    return null;
                  case "getOutputStream":
                    return out;
                  case "toString":
                    return "fake response";
                  default:
                    throw new UnsupportedOperationException("the filter called " + method);
                }
              });
    }
  }

  private static Map<String, Object> payload(String status, long exp) {
    Map<String, Object> p = new LinkedHashMap<>();
    p.put("sub", "admin@example.com");
    p.put("idp", "dex");
    p.put("identityHash", "3f2b9c1e7a");
    p.put("enrichmentStatus", status);
    p.put("accountId", "acct-1");
    p.put("roles", List.of("member"));
    p.put("permissions", List.of("tenant:manage"));
    p.put("iat", exp - 120);
    p.put("exp", exp);
    return p;
  }

  private static String token(String tenant, Map<String, Object> payload) throws Exception {
    JWSHeader header =
        new JWSHeader.Builder(JWSAlgorithm.ES256).keyID(key.getKeyID()).customParam("tenant", tenant).build();
    JWSObject jws = new JWSObject(header, new Payload(payload));
    jws.sign(new ECDSASigner(key));
    return jws.serialize();
  }
}
