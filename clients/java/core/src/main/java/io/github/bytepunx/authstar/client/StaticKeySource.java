package io.github.bytepunx.authstar.client;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.jwk.Curve;
import com.nimbusds.jose.jwk.ECKey;
import com.nimbusds.jose.jwk.JWK;
import com.nimbusds.jose.jwk.JWKSet;
import java.security.interfaces.ECPublicKey;
import java.text.ParseException;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/**
 * A fixed key set, such as one read from a JWKS file at start-up. Immutable, so safe for
 * concurrent use. It ignores the tenant it is asked for.
 */
public final class StaticKeySource implements KeySource {
  private final Map<String, ECPublicKey> keys;

  private StaticKeySource(Map<String, ECPublicKey> keys) {
    this.keys = Collections.unmodifiableMap(new LinkedHashMap<>(keys));
  }

  /** A source holding {@code keys}, each P-256 public key under its {@code kid}. */
  public static StaticKeySource of(Map<String, ECPublicKey> keys) {
    Objects.requireNonNull(keys, "keys");
    keys.forEach(
        (kid, key) -> {
          Objects.requireNonNull(kid, "kid");
          Objects.requireNonNull(key, "key of kid " + kid);
        });
    return new StaticKeySource(keys);
  }

  /**
   * A source holding the EC P-256 keys of a JWKS document, as portcullis serves it. Entries of
   * another key type or curve are left out. A document that does not parse, or a P-256 entry
   * whose point is not valid, is refused with {@link ErrorReason#KEY_RESOLUTION_FAILED}.
   */
  public static StaticKeySource fromJwks(String jwks) throws AuthstarJwtException {
    return new StaticKeySource(parseJwks(jwks));
  }

  /**
   * The EC P-256 keys of a JWKS document by {@code kid}, as {@link #fromJwks} reads them; for a
   * key source that fetches the document itself.
   */
  public static Map<String, ECPublicKey> parseJwks(String jwks) throws AuthstarJwtException {
    Objects.requireNonNull(jwks, "jwks");
    JWKSet set;
    try {
      set = JWKSet.parse(jwks);
    } catch (ParseException e) {
      throw new AuthstarJwtException(
          ErrorReason.KEY_RESOLUTION_FAILED, "JWKS does not parse: " + e.getMessage(), e);
    }
    Map<String, ECPublicKey> keys = new LinkedHashMap<>();
    for (JWK jwk : set.getKeys()) {
      if (!(jwk instanceof ECKey) || !Curve.P_256.equals(((ECKey) jwk).getCurve())) {
        continue;
      }
      try {
        keys.put(jwk.getKeyID() == null ? "" : jwk.getKeyID(), ((ECKey) jwk).toECPublicKey());
      } catch (JOSEException e) {
        throw new AuthstarJwtException(
            ErrorReason.KEY_RESOLUTION_FAILED,
            "JWKS key " + jwk.getKeyID() + " is not a valid P-256 point: " + e.getMessage(),
            e);
      }
    }
    return keys;
  }

  /** The {@code kid}s this source holds. */
  public Set<String> kids() {
    return keys.keySet();
  }

  /** The key {@code kid} names, or {@link ErrorReason#UNKNOWN_KID}; {@code tenant} is ignored. */
  @Override
  public ECPublicKey key(String tenant, String kid) throws AuthstarJwtException {
    ECPublicKey key = kid == null ? null : keys.get(kid);
    if (key == null) {
      throw new AuthstarJwtException(ErrorReason.UNKNOWN_KID, "no key has kid \"" + kid + "\"");
    }
    return key;
  }
}
