/**
 * The Spring Boot starter: from {@code authstar.*} properties it configures an internal JWT
 * verifier and a Spring Security filter chain that puts an {@link
 * io.github.bytepunx.authstar.client.spring.AuthstarAuthenticationToken} holding the token's claims
 * in the security context, with the token's roles and permissions as authorities kept apart by
 * prefix ({@code ROLE_} and {@code PERMISSION_} by default).
 */
package io.github.bytepunx.authstar.client.spring;
