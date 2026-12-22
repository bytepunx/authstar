package io.github.bytepunx.authstar.client.spring;

import io.github.bytepunx.authstar.client.AuthstarJwtException;
import io.github.bytepunx.authstar.client.InternalClaims;
import io.github.bytepunx.authstar.client.InternalJwtVerifier;
import io.github.bytepunx.authstar.client.servlet.AuthstarFilter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Objects;
import java.util.Optional;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * A Spring Security filter that verifies the request's {@code Authorization: Bearer} token and puts
 * an {@link AuthstarAuthenticationToken} holding its claims in the security context.
 *
 * <p>A refused token is answered at once as the contract says: 401 with {@code WWW-Authenticate:
 * Bearer}, or 503 when the keys cannot be read. A request with no token goes on with the context
 * empty, so the chain's authorization rules decide; the starter's own chain answers it 401. A
 * degraded token is authenticated, with no roles or permissions.
 *
 * <p>The starter adds it to the chain it configures. An application with a {@code
 * SecurityFilterChain} of its own adds it there, with the starter's verifier and properties:
 *
 * <pre>{@code
 * http.addFilterBefore(
 *     new AuthstarAuthenticationFilter(verifier, properties.getRolePrefix(), properties.getPermissionPrefix()),
 *     AnonymousAuthenticationFilter.class);
 * }</pre>
 */
public final class AuthstarAuthenticationFilter extends OncePerRequestFilter {
  private final InternalJwtVerifier verifier;
  private final String rolePrefix;
  private final String permissionPrefix;
  private final SecurityContextHolderStrategy contexts =
      SecurityContextHolder.getContextHolderStrategy();

  /** A filter that verifies with {@code verifier} and names authorities with the two prefixes. */
  public AuthstarAuthenticationFilter(
      InternalJwtVerifier verifier, String rolePrefix, String permissionPrefix) {
    this.verifier = Objects.requireNonNull(verifier, "verifier");
    this.rolePrefix = Objects.requireNonNull(rolePrefix, "rolePrefix");
    this.permissionPrefix = Objects.requireNonNull(permissionPrefix, "permissionPrefix");
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    Optional<String> token = AuthstarFilter.bearerToken(request.getHeader("Authorization"));
    if (token.isEmpty()) {
      chain.doFilter(request, response);
      return;
    }
    InternalClaims claims;
    try {
      claims = verifier.verify(token.get());
    } catch (AuthstarJwtException e) {
      contexts.clearContext();
      AuthstarFilter.writeError(response, e.reason());
      return;
    }
    SecurityContext context = contexts.createEmptyContext();
    context.setAuthentication(new AuthstarAuthenticationToken(claims, rolePrefix, permissionPrefix));
    contexts.setContext(context);
    request.setAttribute(AuthstarFilter.CLAIMS_ATTRIBUTE, claims);
    chain.doFilter(request, response);
  }
}
