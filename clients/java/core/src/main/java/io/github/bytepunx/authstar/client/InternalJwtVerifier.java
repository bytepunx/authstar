package io.github.bytepunx.authstar.client;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.ECDSAVerifier;
import com.nimbusds.jose.util.Base64URL;
import com.nimbusds.jose.util.JSONObjectUtils;
import java.math.BigDecimal;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.interfaces.ECPublicKey;
import java.text.ParseException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Verifies portcullis's internal JWT against a {@link KeySource} and returns its claims, as the
 * contract in {@code clients/conformance/README.md} says.
 *
 * <p>It refuses a token with an {@link AuthstarJwtException} carrying the contract's reason. A
 * degraded token is returned as claims, never refused. Immutable, so one verifier serves every
 * request:
 *
 * <pre>{@code
 * InternalJwtVerifier verifier = InternalJwtVerifier.builder(keys).expectedTenant("acme").build();
 * InternalClaims claims = verifier.verify(token);
 * }</pre>
 */
public final class InternalJwtVerifier {
  /** How far past {@code exp} a token is still accepted. */
  public static final Duration LEEWAY = Duration.ofSeconds(5);

  private static final JWSHeader ES256 = new JWSHeader(JWSAlgorithm.ES256);

  private final KeySource keys;
  private final String expectedTenant;
  private final Clock clock;

  private InternalJwtVerifier(Builder b) {
    this.keys = b.keys;
    this.expectedTenant = b.expectedTenant;
    this.clock = b.clock;
  }

  /** A builder for a verifier that reads keys from {@code keys}. */
  public static Builder builder(KeySource keys) {
    return new Builder(keys);
  }

  /**
   * Verifies {@code token}, the compact JWT without its {@code Bearer } prefix, at the clock's
   * time, and returns its claims.
   */
  public InternalClaims verify(String token) throws AuthstarJwtException {
    if (token == null) {
      throw refuse(ErrorReason.MALFORMED, "token is null");
    }
    String[] parts = token.split("\\.", -1);
    if (parts.length != 3) {
      throw refuse(ErrorReason.MALFORMED, "token has " + parts.length + " segments, want 3");
    }
    Map<String, Object> header = decodeObject("header", parts[0]);
    Map<String, Object> payload = decodeObject("payload", parts[1]);
    try {
      Base64.getUrlDecoder().decode(parts[2]);
    } catch (IllegalArgumentException e) {
      throw refuse(ErrorReason.MALFORMED, "signature is not base64url", e);
    }

    Object alg = header.get("alg");
    if (!"ES256".equals(alg)) {
      throw refuse(ErrorReason.WRONG_ALGORITHM, "header alg is " + describe(alg) + ", want \"ES256\"");
    }
    String tenant = requiredString(header, "tenant", "header");
    Object kidValue = header.get("kid");
    if (kidValue != null && !(kidValue instanceof String)) {
      throw refuse(ErrorReason.UNKNOWN_KID, "header kid is not a string");
    }
    String kid = kidValue == null ? "" : (String) kidValue;

    ECPublicKey key;
    try {
      key = keys.key(tenant, kid);
    } catch (AuthstarJwtException e) {
      throw e;
    } catch (RuntimeException e) {
      throw refuse(ErrorReason.KEY_RESOLUTION_FAILED, "key source failed: " + e.getMessage(), e);
    }
    if (key == null) {
      throw refuse(ErrorReason.KEY_RESOLUTION_FAILED, "key source answered no key for kid \"" + kid + "\"");
    }
    if (!verifyEs256(key, parts[0] + "." + parts[1], parts[2])) {
      throw refuse(ErrorReason.SIGNATURE_INVALID, "signature does not verify under kid \"" + kid + "\"");
    }

    InternalClaims claims = readClaims(payload, tenant);

    Instant now = clock.instant();
    Instant expiry = Instant.ofEpochSecond(claims.exp());
    if (now.isAfter(expiry.plus(LEEWAY))) {
      throw refuse(ErrorReason.EXPIRED, "token expired at " + expiry);
    }
    if (expectedTenant != null && !expectedTenant.equals(tenant)) {
      throw refuse(
          ErrorReason.WRONG_TENANT,
          "token is for tenant \"" + tenant + "\", want \"" + expectedTenant + "\"");
    }
    return claims;
  }

  private static boolean verifyEs256(ECPublicKey key, String signingInput, String signature) {
    try {
      return new ECDSAVerifier(key)
          .verify(ES256, signingInput.getBytes(StandardCharsets.US_ASCII), new Base64URL(signature));
    } catch (JOSEException e) {
      return false;
    }
  }

  private static Map<String, Object> decodeObject(String what, String segment)
      throws AuthstarJwtException {
    byte[] data;
    try {
      data = Base64.getUrlDecoder().decode(segment);
    } catch (IllegalArgumentException e) {
      throw refuse(ErrorReason.MALFORMED, what + " is not base64url", e);
    }
    try {
      Map<String, Object> obj = JSONObjectUtils.parse(new String(data, StandardCharsets.UTF_8));
      if (obj == null) {
        throw refuse(ErrorReason.MALFORMED, what + " is not a JSON object");
      }
      return obj;
    } catch (ParseException | RuntimeException e) {
      throw refuse(ErrorReason.MALFORMED, what + " is not a JSON object", e);
    }
  }

  private static InternalClaims readClaims(Map<String, Object> p, String tenant)
      throws AuthstarJwtException {
    InternalClaims.Builder b =
        InternalClaims.builder()
            .tenant(tenant)
            .sub(requiredString(p, "sub", "payload"))
            .idp(requiredString(p, "idp", "payload"))
            .identityHash(requiredString(p, "identityHash", "payload"));
    String status = requiredString(p, "enrichmentStatus", "payload");
    b.enrichmentStatus(
        EnrichmentStatus.fromValue(status)
            .orElseThrow(
                () ->
                    missing(
                        "payload", "enrichmentStatus", "is \"" + status + "\", want \"ok\" or \"degraded\"")));
    Object exp = p.get("exp");
    if (exp == null) {
      throw missing("payload", "exp", "is missing");
    }
    b.exp(integer(exp, "exp"));
    Object iat = p.get("iat");
    if (iat != null) {
      b.iat(integer(iat, "iat"));
    }
    b.accountId(optionalString(p, "accountId"));
    b.apiKeyId(optionalString(p, "apiKeyId"));
    Object isNew = p.get("isNewAccount");
    if (isNew != null) {
      if (!(isNew instanceof Boolean)) {
        throw missing("payload", "isNewAccount", "is of the wrong type");
      }
      b.isNewAccount((Boolean) isNew);
    }
    b.roles(stringList(p.get("roles"), "roles"));
    b.permissions(stringList(p.get("permissions"), "permissions"));
    b.organizationMemberships(memberships(p.get("organizationMemberships")));
    b.usage(p.get("usage"));
    return b.build();
  }

  private static List<InternalClaims.OrganizationMembership> memberships(Object value)
      throws AuthstarJwtException {
    List<InternalClaims.OrganizationMembership> out = new ArrayList<>();
    if (value == null) {
      return out;
    }
    if (!(value instanceof List)) {
      throw missing("payload", "organizationMemberships", "is of the wrong type");
    }
    for (Object e : (List<?>) value) {
      if (!(e instanceof Map)) {
        throw missing("payload", "organizationMemberships", "is of the wrong type");
      }
      Map<?, ?> m = (Map<?, ?>) e;
      Object id = m.get("organizationId");
      if (!(id instanceof String)) {
        throw missing("payload", "organizationMemberships", "has an entry with no organizationId");
      }
      out.add(
          new InternalClaims.OrganizationMembership(
              (String) id, stringList(m.get("roles"), "organizationMemberships")));
    }
    return out;
  }

  private static List<String> stringList(Object value, String name) throws AuthstarJwtException {
    List<String> out = new ArrayList<>();
    if (value == null) {
      return out;
    }
    if (!(value instanceof List)) {
      throw missing("payload", name, "is of the wrong type");
    }
    for (Object e : (List<?>) value) {
      if (!(e instanceof String)) {
        throw missing("payload", name, "is of the wrong type");
      }
      out.add((String) e);
    }
    return out;
  }

  private static String optionalString(Map<String, Object> obj, String name)
      throws AuthstarJwtException {
    Object v = obj.get(name);
    if (v == null) {
      return null;
    }
    if (!(v instanceof String)) {
      throw missing("payload", name, "is of the wrong type");
    }
    return (String) v;
  }

  private static long integer(Object value, String name) throws AuthstarJwtException {
    if (value instanceof Long || value instanceof Integer || value instanceof Short || value instanceof Byte) {
      return ((Number) value).longValue();
    }
    if (value instanceof Number) {
      try {
        BigInteger i = new BigDecimal(value.toString()).toBigIntegerExact();
        return i.longValueExact();
      } catch (ArithmeticException | NumberFormatException e) {
        throw missing("payload", name, "is not an integer");
      }
    }
    throw missing("payload", name, "is not an integer");
  }

  private static String requiredString(Map<String, Object> obj, String name, String where)
      throws AuthstarJwtException {
    Object v = obj.get(name);
    if (v == null) {
      throw missing(where, name, "is missing");
    }
    if (!(v instanceof String)) {
      throw missing(where, name, "is not a string");
    }
    if (((String) v).isEmpty()) {
      throw missing(where, name, "is empty");
    }
    return (String) v;
  }

  private static String describe(Object value) {
    if (value == null) {
      return "absent";
    }
    return value instanceof String ? "\"" + value + "\"" : String.valueOf(value);
  }

  private static AuthstarJwtException missing(String where, String name, String why) {
    return refuse(ErrorReason.MISSING_CLAIM, where + " " + name + " " + why);
  }

  private static AuthstarJwtException refuse(ErrorReason reason, String message) {
    return new AuthstarJwtException(reason, message);
  }

  private static AuthstarJwtException refuse(ErrorReason reason, String message, Throwable cause) {
    return new AuthstarJwtException(reason, message, cause);
  }

  /** Builds an {@link InternalJwtVerifier}; not thread-safe, unlike what it builds. */
  public static final class Builder {
    private final KeySource keys;
    private String expectedTenant;
    private boolean anyTenant;
    private Clock clock = Clock.systemUTC();

    private Builder(KeySource keys) {
      this.keys = Objects.requireNonNull(keys, "keys");
    }

    /** The tenant the caller serves: a token for another is refused as {@code wrong-tenant}. */
    public Builder expectedTenant(String tenant) {
      this.expectedTenant = Objects.requireNonNull(tenant, "tenant");
      this.anyTenant = false;
      return this;
    }

    /**
     * Accepts a token of any tenant, for a per-tenant key source whose keys already belong to the
     * tenant the header names; the tenant is then not checked against an expected one.
     */
    public Builder anyTenant() {
      this.expectedTenant = null;
      this.anyTenant = true;
      return this;
    }

    /** The clock whose time tokens are verified at; the system's UTC clock by default. */
    public Builder clock(Clock clock) {
      this.clock = Objects.requireNonNull(clock, "clock");
      return this;
    }

    /** The verifier; one of {@link #expectedTenant} and {@link #anyTenant} must have been given. */
    public InternalJwtVerifier build() {
      if (expectedTenant == null && !anyTenant) {
        throw new IllegalStateException(
            "InternalJwtVerifier needs expectedTenant(tenant), or anyTenant() for a per-tenant key source");
      }
      return new InternalJwtVerifier(this);
    }
  }
}
