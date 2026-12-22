package io.github.bytepunx.authstar.client;

import java.security.interfaces.ECPublicKey;

/**
 * Answers the ES256 public key a token's {@code kid} names.
 *
 * <p>{@code tenant} is the token's unverified header {@code tenant}, given so that a per-tenant
 * source can choose which tenant's keys to look in; a source for one key set ignores it. A
 * source refuses with {@link ErrorReason#UNKNOWN_KID} when no key has the {@code kid}, and with
 * {@link ErrorReason#KEY_RESOLUTION_FAILED} when it could not read the keys. Any other
 * exception it throws is taken as {@link ErrorReason#KEY_RESOLUTION_FAILED}.
 *
 * <p>Implementations are safe for concurrent use: one source serves every request.
 */
@FunctionalInterface
public interface KeySource {
  /** The P-256 public key {@code kid} names in {@code tenant}'s key set. */
  ECPublicKey key(String tenant, String kid) throws AuthstarJwtException;
}
