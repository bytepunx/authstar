package io.github.bytepunx.authstar.client;

import java.util.Optional;

/** Whether tower enriched the token: ok, or degraded when portcullis failed open. */
public enum EnrichmentStatus {
  /** A fully enriched token. */
  OK("ok"),
  /**
   * portcullis's fail-open token, when tower was unreachable: a real identity with no account,
   * memberships, roles, permissions, or usage.
   */
  DEGRADED("degraded");

  private final String value;

  EnrichmentStatus(String value) {
    this.value = value;
  }

  /** The status as the token spells it, {@code ok} or {@code degraded}. */
  public String value() {
    return value;
  }

  /** The status the token's value names, or empty when it names none. */
  public static Optional<EnrichmentStatus> fromValue(String value) {
    for (EnrichmentStatus s : values()) {
      if (s.value.equals(value)) {
        return Optional.of(s);
      }
    }
    return Optional.empty();
  }

  @Override
  public String toString() {
    return value;
  }
}
