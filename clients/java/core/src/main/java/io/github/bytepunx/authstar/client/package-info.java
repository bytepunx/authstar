/**
 * Verifies portcullis's internal JWT and returns its typed claims, as the contract in
 * {@code clients/conformance/README.md} says.
 *
 * <p>{@link io.github.bytepunx.authstar.client.InternalJwtVerifier} makes the contract's checks
 * itself, in its order, so each refusal carries the contract's
 * {@link io.github.bytepunx.authstar.client.ErrorReason}. It leans on Nimbus JOSE + JWT
 * ({@code com.nimbusds:nimbus-jose-jwt}) for three things only: parsing a JWKS's EC keys, parsing
 * the token's JSON, and the ES256 signature check. Nimbus is the most used maintained JOSE
 * library on the JVM, has no transitive dependencies (its JSON parser is shaded), and its
 * {@code ECDSAVerifier} refuses the malformed ECDSA signatures (CVE-2022-21449) some JDKs
 * accepted. Its own JWT processor is not used, because it answers a wrong {@code alg}, a
 * missing {@code tenant}, and an unknown {@code kid} with exceptions that do not map one to one
 * onto the contract's reasons.
 *
 * <p>Every type here is immutable or thread-safe: one verifier and one key source serve every
 * request.
 */
package io.github.bytepunx.authstar.client;
