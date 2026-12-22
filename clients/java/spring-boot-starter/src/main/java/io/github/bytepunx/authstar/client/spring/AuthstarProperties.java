package io.github.bytepunx.authstar.client.spring;

import io.github.bytepunx.authstar.client.JwksKeySource;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The starter's settings, under {@code authstar}: which tenant tokens must be for, where the keys
 * come from, and how roles and permissions are named as authorities.
 *
 * <p>Keys come from exactly one place: a {@code PerTenantJwksKeySource.DomainResolver} bean (the
 * per-tenant source), {@code authstar.jwks-url}, or {@code authstar.jwks}; or from a {@code
 * KeySource} or {@code InternalJwtVerifier} bean of the application's own.
 */
@ConfigurationProperties(prefix = "authstar")
public class AuthstarProperties {
  /** The tenant tokens must be for; a token for another is refused as wrong-tenant. */
  private String tenant;

  /**
   * Accept a token of any tenant. Implied by the per-tenant key source when no tenant is set;
   * otherwise one of tenant and any-tenant is needed.
   */
  private boolean anyTenant;

  /** A fixed https JWKS URL to fetch the keys from, such as the tenant's JWKS endpoint. */
  private String jwksUrl;

  /** A JWKS document, as JSON, to verify with: static keys, which never change. */
  private String jwks;

  /** How long one JWKS fetch may take, for the fixed URL and the per-tenant source. */
  private Duration jwksTimeout = JwksKeySource.DEFAULT_TIMEOUT;

  /** The prefix of the authority each of the token's roles becomes. */
  private String rolePrefix = "ROLE_";

  /** The prefix of the authority each of the token's permissions becomes. */
  private String permissionPrefix = "PERMISSION_";

  /** The tenant tokens must be for, or null. */
  public String getTenant() {
    return tenant;
  }

  /** Sets the tenant tokens must be for. */
  public void setTenant(String tenant) {
    this.tenant = tenant;
  }

  /** Whether a token of any tenant is accepted. */
  public boolean isAnyTenant() {
    return anyTenant;
  }

  /** Sets whether a token of any tenant is accepted. */
  public void setAnyTenant(boolean anyTenant) {
    this.anyTenant = anyTenant;
  }

  /** The fixed JWKS URL, or null. */
  public String getJwksUrl() {
    return jwksUrl;
  }

  /** Sets the fixed JWKS URL. */
  public void setJwksUrl(String jwksUrl) {
    this.jwksUrl = jwksUrl;
  }

  /** The static JWKS document, or null. */
  public String getJwks() {
    return jwks;
  }

  /** Sets the static JWKS document. */
  public void setJwks(String jwks) {
    this.jwks = jwks;
  }

  /** How long one JWKS fetch may take. */
  public Duration getJwksTimeout() {
    return jwksTimeout;
  }

  /** Sets how long one JWKS fetch may take. */
  public void setJwksTimeout(Duration jwksTimeout) {
    this.jwksTimeout = jwksTimeout;
  }

  /** The prefix of a role's authority. */
  public String getRolePrefix() {
    return rolePrefix;
  }

  /** Sets the prefix of a role's authority. */
  public void setRolePrefix(String rolePrefix) {
    this.rolePrefix = rolePrefix;
  }

  /** The prefix of a permission's authority. */
  public String getPermissionPrefix() {
    return permissionPrefix;
  }

  /** Sets the prefix of a permission's authority. */
  public void setPermissionPrefix(String permissionPrefix) {
    this.permissionPrefix = permissionPrefix;
  }
}
