package io.github.bytepunx.authstar.client.spring;

import io.github.bytepunx.authstar.client.InternalClaims;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.AuthorityUtils;

/**
 * An authenticated internal JWT: its principal is the token's {@link InternalClaims}, its name the
 * email ({@code sub}), and its authorities the token's roles and permissions, each with its own
 * prefix so that the two never mix.
 *
 * <p>Read it in a controller with {@code @AuthenticationPrincipal InternalClaims claims}. A degraded
 * token is authenticated too, with no roles or permissions: check {@link InternalClaims#isDegraded()}
 * where a degraded identity may not act.
 */
public final class AuthstarAuthenticationToken extends AbstractAuthenticationToken {
  private static final long serialVersionUID = 1L;

  /** The claims; transient because they are not serializable, and the starter keeps no session. */
  private final transient InternalClaims claims;

  /** An authentication of {@code claims}, with each role and permission as a prefixed authority. */
  public AuthstarAuthenticationToken(
      InternalClaims claims, String rolePrefix, String permissionPrefix) {
    super(authorities(Objects.requireNonNull(claims, "claims"), rolePrefix, permissionPrefix));
    this.claims = claims;
    setAuthenticated(true);
  }

  /**
   * The authorities of {@code claims}: each role after {@code rolePrefix}, each permission after
   * {@code permissionPrefix}.
   */
  public static List<GrantedAuthority> authorities(
      InternalClaims claims, String rolePrefix, String permissionPrefix) {
    Objects.requireNonNull(rolePrefix, "rolePrefix");
    Objects.requireNonNull(permissionPrefix, "permissionPrefix");
    List<String> names = new ArrayList<>(claims.roles().size() + claims.permissions().size());
    for (String role : claims.roles()) {
      names.add(rolePrefix + role);
    }
    for (String permission : claims.permissions()) {
      names.add(permissionPrefix + permission);
    }
    return AuthorityUtils.createAuthorityList(names);
  }

  /** The token's claims. */
  public InternalClaims getClaims() {
    return claims;
  }

  /** The token's claims, as the principal. */
  @Override
  public InternalClaims getPrincipal() {
    return claims;
  }

  /** None: the token was verified, and is not kept. */
  @Override
  public Object getCredentials() {
    return null;
  }

  /** The email, the token's {@code sub}. */
  @Override
  public String getName() {
    return claims.sub();
  }
}
