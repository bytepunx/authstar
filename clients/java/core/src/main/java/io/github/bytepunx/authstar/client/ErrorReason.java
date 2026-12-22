package io.github.bytepunx.authstar.client;

import java.util.Optional;

/**
 * The contract's code for why a token was refused, spelt the same in every client, with the
 * HTTP status a middleware answers it with.
 */
public enum ErrorReason {
  /** Not three base64url segments, or a header or payload that is not JSON. */
  MALFORMED("malformed", 401),
  /** More than 5 seconds past {@code exp}. */
  EXPIRED("expired", 401),
  /** The signature does not verify under the key its {@code kid} names. */
  SIGNATURE_INVALID("signature-invalid", 401),
  /** No key in the tenant's key set has the token's {@code kid}. */
  UNKNOWN_KID("unknown-kid", 401),
  /** The header's {@code alg} is not {@code ES256}. */
  WRONG_ALGORITHM("wrong-algorithm", 401),
  /** The header's {@code tenant} is not the tenant the caller expects. */
  WRONG_TENANT("wrong-tenant", 401),
  /** A required claim, or the header's {@code tenant}, is missing or of the wrong type. */
  MISSING_CLAIM("missing-claim", 401),
  /** The key set could not be read: the service's fault, not the token's, so 503. */
  KEY_RESOLUTION_FAILED("key-resolution-failed", 503);

  private final String code;
  private final int httpStatus;

  ErrorReason(String code, int httpStatus) {
    this.code = code;
    this.httpStatus = httpStatus;
  }

  /** The contract's reason code, such as {@code wrong-tenant}. */
  public String code() {
    return code;
  }

  /** The HTTP status a middleware answers this refusal with: 401, or 503. */
  public int httpStatus() {
    return httpStatus;
  }

  /** The reason the contract's code names, or empty when it names none. */
  public static Optional<ErrorReason> fromCode(String code) {
    for (ErrorReason r : values()) {
      if (r.code.equals(code)) {
        return Optional.of(r);
      }
    }
    return Optional.empty();
  }

  @Override
  public String toString() {
    return code;
  }
}
