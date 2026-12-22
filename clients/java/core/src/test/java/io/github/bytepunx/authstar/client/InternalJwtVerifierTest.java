package io.github.bytepunx.authstar.client;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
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
import com.nimbusds.jose.util.Base64URL;
import com.nimbusds.jose.util.JSONObjectUtils;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

class InternalJwtVerifierTest {
  private static final long NOW = 1_767_225_600L;
  private static ECKey key;
  private static ECKey otherKey;
  private static StaticKeySource keys;

  @BeforeAll
  static void keys() throws Exception {
    key = new ECKeyGenerator(Curve.P_256).keyID("k1").generate();
    otherKey = new ECKeyGenerator(Curve.P_256).keyID("k1").generate();
    keys = StaticKeySource.fromJwks(new JWKSet(key.toPublicJWK()).toString());
  }

  private static InternalJwtVerifier verifier(long at) {
    return InternalJwtVerifier.builder(keys)
        .expectedTenant("acme")
        .clock(Clock.fixed(Instant.ofEpochSecond(at), ZoneOffset.UTC))
        .build();
  }

  private static Map<String, Object> okPayload() {
    Map<String, Object> p = new LinkedHashMap<>();
    p.put("sub", "admin@example.com");
    p.put("idp", "dex");
    p.put("identityHash", "3f2b9c1e7a");
    p.put("enrichmentStatus", "ok");
    p.put("accountId", "acct-1");
    p.put("roles", List.of("member"));
    p.put("permissions", List.of("tenant:manage"));
    p.put("organizationMemberships", List.of(Map.of("organizationId", "org-1", "roles", List.of("owner"))));
    p.put("usage", Map.of("seats", 3));
    p.put("isNewAccount", true);
    p.put("iat", NOW - 10);
    p.put("exp", NOW + 50);
    return p;
  }

  private static String sign(ECKey signer, String tenant, Map<String, Object> payload) throws Exception {
    JWSHeader.Builder h = new JWSHeader.Builder(JWSAlgorithm.ES256).keyID(signer.getKeyID());
    if (tenant != null) {
      h.customParam("tenant", tenant);
    }
    JWSObject jws = new JWSObject(h.build(), new Payload(payload));
    jws.sign(new ECDSASigner(signer));
    return jws.serialize();
  }

  private static String token(Map<String, Object> payload) throws Exception {
    return sign(key, "acme", payload);
  }

  /** A token with a hand-made header and a junk signature, for checks made before any key. */
  private static String rawToken(Map<String, Object> header, Map<String, Object> payload) {
    return Base64URL.encode(JSONObjectUtils.toJSONString(header).getBytes(StandardCharsets.UTF_8))
        + "."
        + Base64URL.encode(JSONObjectUtils.toJSONString(payload).getBytes(StandardCharsets.UTF_8))
        + "."
        + Base64URL.encode(new byte[64]);
  }

  private static ErrorReason refusal(InternalJwtVerifier v, String token) {
    return assertThrows(AuthstarJwtException.class, () -> v.verify(token)).reason();
  }

  @Test
  void validTokenReturnsTypedClaims() throws Exception {
    InternalClaims c = verifier(NOW).verify(token(okPayload()));
    assertEquals("admin@example.com", c.email());
    assertEquals("admin@example.com", c.sub());
    assertEquals("dex", c.idp());
    assertEquals("3f2b9c1e7a", c.identityHash());
    assertEquals("acme", c.tenant());
    assertEquals(EnrichmentStatus.OK, c.enrichmentStatus());
    assertFalse(c.isDegraded());
    assertEquals("acct-1", c.accountId().orElseThrow());
    assertEquals(List.of("member"), c.roles());
    assertEquals(List.of("tenant:manage"), c.permissions());
    assertEquals(
        List.of(new InternalClaims.OrganizationMembership("org-1", List.of("owner"))),
        c.organizationMemberships());
    assertEquals(Map.of("seats", 3L), c.usage().orElseThrow());
    assertEquals(true, c.isNewAccount().orElseThrow());
    assertTrue(c.apiKeyId().isEmpty());
    assertEquals(NOW - 10, c.iat());
    assertEquals(NOW + 50, c.exp());
  }

  @Test
  void claimsCannotBeChanged() throws Exception {
    InternalClaims c = verifier(NOW).verify(token(okPayload()));
    assertThrows(UnsupportedOperationException.class, () -> c.roles().add("admin"));
    assertThrows(UnsupportedOperationException.class, () -> c.permissions().add("x"));
    assertThrows(
        UnsupportedOperationException.class, () -> c.organizationMemberships().get(0).roles().add("x"));
    @SuppressWarnings("unchecked")
    Map<String, Object> usage = (Map<String, Object>) c.usage().orElseThrow();
    assertThrows(UnsupportedOperationException.class, () -> usage.put("seats", 4));
    assertThrows(UnsupportedOperationException.class, () -> c.toMap().put("sub", "x"));
  }

  @Test
  void degradedTokenReturnsClaimsAndThrowsNothing() throws Exception {
    Map<String, Object> p = new LinkedHashMap<>();
    p.put("sub", "admin@example.com");
    p.put("idp", "dex");
    p.put("identityHash", "3f2b9c1e7a");
    p.put("enrichmentStatus", "degraded");
    p.put("iat", NOW);
    p.put("exp", NOW + 60);
    InternalClaims c = verifier(NOW).verify(token(p));
    assertTrue(c.isDegraded());
    assertEquals(EnrichmentStatus.DEGRADED, c.enrichmentStatus());
    assertTrue(c.accountId().isEmpty());
    assertEquals(List.of(), c.roles());
    assertEquals(List.of(), c.permissions());
    assertEquals(List.of(), c.organizationMemberships());
    assertTrue(c.usage().isEmpty());
  }

  @Test
  void expiredPastTheLeeway() throws Exception {
    String t = token(okPayload());
    assertEquals(ErrorReason.EXPIRED, refusal(verifier(NOW + 50 + 6), t));
    verifier(NOW + 50 + 4).verify(t);
  }

  @Test
  void wrongTenant() throws Exception {
    assertEquals(ErrorReason.WRONG_TENANT, refusal(verifier(NOW), sign(key, "globex", okPayload())));
  }

  @Test
  void anyTenantAcceptsEveryTenant() throws Exception {
    InternalJwtVerifier v =
        InternalJwtVerifier.builder(keys)
            .anyTenant()
            .clock(Clock.fixed(Instant.ofEpochSecond(NOW), ZoneOffset.UTC))
            .build();
    assertEquals("globex", v.verify(sign(key, "globex", okPayload())).tenant());
  }

  @Test
  void builderNeedsATenantChoice() {
    assertThrows(IllegalStateException.class, () -> InternalJwtVerifier.builder(keys).build());
  }

  @Test
  void signatureUnderAnotherKeyIsInvalid() throws Exception {
    assertEquals(
        ErrorReason.SIGNATURE_INVALID, refusal(verifier(NOW), sign(otherKey, "acme", okPayload())));
  }

  @Test
  void tamperedPayloadIsInvalid() throws Exception {
    String[] parts = token(okPayload()).split("\\.");
    Map<String, Object> p = okPayload();
    p.put("roles", List.of("admin"));
    String forged =
        parts[0]
            + "."
            + Base64URL.encode(JSONObjectUtils.toJSONString(p).getBytes(StandardCharsets.UTF_8))
            + "."
            + parts[2];
    assertEquals(ErrorReason.SIGNATURE_INVALID, refusal(verifier(NOW), forged));
  }

  @Test
  void unknownKid() throws Exception {
    ECKey stranger = new ECKeyGenerator(Curve.P_256).keyID("k2").generate();
    assertEquals(ErrorReason.UNKNOWN_KID, refusal(verifier(NOW), sign(stranger, "acme", okPayload())));
  }

  @Test
  void kidThatIsNotAStringIsUnknown() {
    Map<String, Object> h = Map.of("alg", "ES256", "kid", 7, "tenant", "acme");
    assertEquals(ErrorReason.UNKNOWN_KID, refusal(verifier(NOW), rawToken(h, okPayload())));
  }

  @Test
  void wrongAlgorithmBeforeAnyKey() {
    KeySource failing =
        (tenant, kid) -> {
          throw new AssertionError("the key source must not be asked");
        };
    InternalJwtVerifier v = InternalJwtVerifier.builder(failing).expectedTenant("acme").build();
    for (String alg : List.of("HS256", "none", "RS256")) {
      Map<String, Object> h = Map.of("alg", alg, "kid", "k1", "tenant", "acme");
      assertEquals(ErrorReason.WRONG_ALGORITHM, refusal(v, rawToken(h, okPayload())), alg);
    }
    Map<String, Object> noAlg = Map.of("kid", "k1", "tenant", "acme");
    assertEquals(ErrorReason.WRONG_ALGORITHM, refusal(v, rawToken(noAlg, okPayload())));
  }

  @Test
  void missingOrEmptyTenant() throws Exception {
    assertEquals(ErrorReason.MISSING_CLAIM, refusal(verifier(NOW), sign(key, null, okPayload())));
    assertEquals(ErrorReason.MISSING_CLAIM, refusal(verifier(NOW), sign(key, "", okPayload())));
  }

  @Test
  void missingRequiredClaims() throws Exception {
    for (String claim : List.of("sub", "idp", "identityHash", "enrichmentStatus", "exp")) {
      Map<String, Object> p = okPayload();
      p.remove(claim);
      assertEquals(ErrorReason.MISSING_CLAIM, refusal(verifier(NOW), token(p)), claim);
    }
  }

  @Test
  void claimsOfTheWrongType() throws Exception {
    Map<String, Object> bad = new LinkedHashMap<>();
    bad.put("sub", 1);
    bad.put("enrichmentStatus", "partial");
    bad.put("exp", "soon");
    bad.put("roles", "member");
    bad.put("permissions", List.of(1));
    bad.put("accountId", 5);
    bad.put("isNewAccount", "yes");
    bad.put("organizationMemberships", List.of("org-1"));
    for (Map.Entry<String, Object> e : bad.entrySet()) {
      Map<String, Object> p = okPayload();
      p.put(e.getKey(), e.getValue());
      assertEquals(ErrorReason.MISSING_CLAIM, refusal(verifier(NOW), token(p)), e.getKey());
    }
  }

  @Test
  void malformedTokens() {
    InternalJwtVerifier v = verifier(NOW);
    assertEquals(ErrorReason.MALFORMED, refusal(v, "a.b"));
    assertEquals(ErrorReason.MALFORMED, refusal(v, "a.b.c.d"));
    assertEquals(ErrorReason.MALFORMED, refusal(v, "!!!.e30.AAAA"));
    assertEquals(ErrorReason.MALFORMED, refusal(v, Base64URL.encode("not json") + ".e30.AAAA"));
    assertEquals(ErrorReason.MALFORMED, refusal(v, Base64URL.encode("[1]") + ".e30.AAAA"));
    assertEquals(ErrorReason.MALFORMED, refusal(v, null));
  }

  @Test
  void keySourceFailureIsKeyResolutionFailed() throws Exception {
    KeySource broken =
        (tenant, kid) -> {
          throw new IllegalStateException("connection refused");
        };
    InternalJwtVerifier v = InternalJwtVerifier.builder(broken).expectedTenant("acme").build();
    assertEquals(ErrorReason.KEY_RESOLUTION_FAILED, refusal(v, token(okPayload())));

    KeySource refusing =
        (tenant, kid) -> {
          throw new AuthstarJwtException(ErrorReason.KEY_RESOLUTION_FAILED, "jwks unreachable");
        };
    InternalJwtVerifier r = InternalJwtVerifier.builder(refusing).expectedTenant("acme").build();
    AuthstarJwtException e = assertThrows(AuthstarJwtException.class, () -> r.verify(token(okPayload())));
    assertEquals(ErrorReason.KEY_RESOLUTION_FAILED, e.reason());
    assertEquals(503, e.httpStatus());
  }

  @Test
  void keySourceIsAskedWithTheHeaderTenantAndKid() throws Exception {
    String[] asked = new String[2];
    java.security.interfaces.ECPublicKey pub = key.toECPublicKey();
    KeySource recording =
        (tenant, kid) -> {
          asked[0] = tenant;
          asked[1] = kid;
          return pub;
        };
    InternalJwtVerifier v =
        InternalJwtVerifier.builder(recording)
            .expectedTenant("acme")
            .clock(Clock.fixed(Instant.ofEpochSecond(NOW), ZoneOffset.UTC))
            .build();
    v.verify(token(okPayload()));
    assertEquals("acme", asked[0]);
    assertEquals("k1", asked[1]);
  }

  @Test
  void reasonCodesAndStatuses() {
    assertEquals("malformed", ErrorReason.MALFORMED.code());
    assertEquals("expired", ErrorReason.EXPIRED.code());
    assertEquals("signature-invalid", ErrorReason.SIGNATURE_INVALID.code());
    assertEquals("unknown-kid", ErrorReason.UNKNOWN_KID.code());
    assertEquals("wrong-algorithm", ErrorReason.WRONG_ALGORITHM.code());
    assertEquals("wrong-tenant", ErrorReason.WRONG_TENANT.code());
    assertEquals("missing-claim", ErrorReason.MISSING_CLAIM.code());
    assertEquals("key-resolution-failed", ErrorReason.KEY_RESOLUTION_FAILED.code());
    for (ErrorReason r : ErrorReason.values()) {
      assertEquals(r == ErrorReason.KEY_RESOLUTION_FAILED ? 503 : 401, r.httpStatus(), r.code());
      assertSame(r, ErrorReason.fromCode(r.code()).orElseThrow());
    }
    assertTrue(ErrorReason.fromCode("nope").isEmpty());
  }

  @Test
  void staticKeySourceRefusesAJwksThatDoesNotParse() {
    for (String bad : List.of("not json", "{}", "{\"keys\": 3}")) {
      AuthstarJwtException e =
          assertThrows(AuthstarJwtException.class, () -> StaticKeySource.fromJwks(bad), bad);
      assertEquals(ErrorReason.KEY_RESOLUTION_FAILED, e.reason(), bad);
    }
  }

  @Test
  void staticKeySourceLeavesOutOtherKeyTypes() throws Exception {
    ECKey p384 = new ECKeyGenerator(Curve.P_384).keyID("big").generate();
    StaticKeySource s =
        StaticKeySource.fromJwks(new JWKSet(List.of(key.toPublicJWK(), p384.toPublicJWK())).toString());
    assertEquals(java.util.Set.of("k1"), s.kids());
  }
}
