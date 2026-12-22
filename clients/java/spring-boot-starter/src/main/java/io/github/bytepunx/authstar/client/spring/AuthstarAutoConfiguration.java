package io.github.bytepunx.authstar.client.spring;

import io.github.bytepunx.authstar.client.AuthstarJwtException;
import io.github.bytepunx.authstar.client.InternalJwtVerifier;
import io.github.bytepunx.authstar.client.JwksKeySource;
import io.github.bytepunx.authstar.client.KeySource;
import io.github.bytepunx.authstar.client.PerTenantJwksKeySource;
import io.github.bytepunx.authstar.client.StaticKeySource;
import io.github.bytepunx.authstar.client.servlet.AuthstarFilter;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationManagerResolver;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.ProviderNotFoundException;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;

/**
 * Configures, from {@link AuthstarProperties}, an {@link InternalJwtVerifier} and a stateless
 * {@link SecurityFilterChain} in which {@link AuthstarAuthenticationFilter} authenticates every
 * request by its internal JWT.
 *
 * <p>Each bean backs off for one of the application's own: a {@link KeySource}, an {@link
 * InternalJwtVerifier}, a {@link SecurityFilterChain}, or an {@link AuthenticationManager}. It
 * runs before Spring Boot's security auto-configuration, so Spring Boot's default chain and
 * generated user back off for it.
 */
@AutoConfiguration(
    before = {ServletWebSecurityAutoConfiguration.class, UserDetailsServiceAutoConfiguration.class})
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@ConditionalOnClass({SecurityFilterChain.class, HttpSecurity.class})
@EnableConfigurationProperties(AuthstarProperties.class)
public class AuthstarAutoConfiguration {

  /**
   * The key source the properties name: the per-tenant source when the application gives a {@link
   * PerTenantJwksKeySource.DomainResolver} bean, else {@code authstar.jwks-url}, else {@code
   * authstar.jwks}. Exactly one of them, or the application's own {@link KeySource}, is needed.
   */
  @Bean
  @ConditionalOnMissingBean({KeySource.class, InternalJwtVerifier.class})
  public KeySource authstarKeySource(
      AuthstarProperties properties,
      ObjectProvider<PerTenantJwksKeySource.DomainResolver> resolver)
      throws AuthstarJwtException {
    PerTenantJwksKeySource.DomainResolver domains = resolver.getIfUnique();
    boolean url = hasText(properties.getJwksUrl());
    boolean jwks = hasText(properties.getJwks());
    int given = (domains != null ? 1 : 0) + (url ? 1 : 0) + (jwks ? 1 : 0);
    if (given == 0) {
      throw new IllegalStateException(
          "authstar: no keys to verify the internal JWT with: set authstar.jwks-url, set authstar.jwks"
              + " to a JWKS document, give a PerTenantJwksKeySource.DomainResolver bean, or give a"
              + " KeySource or InternalJwtVerifier bean of your own");
    }
    if (given > 1) {
      throw new IllegalStateException(
          "authstar: keys are configured more than once: give only one of authstar.jwks-url,"
              + " authstar.jwks, and a PerTenantJwksKeySource.DomainResolver bean");
    }
    if (domains != null) {
      return PerTenantJwksKeySource.builder(domains).timeout(properties.getJwksTimeout()).build();
    }
    if (url) {
      return JwksKeySource.builder(properties.getJwksUrl())
          .timeout(properties.getJwksTimeout())
          .build();
    }
    return StaticKeySource.fromJwks(properties.getJwks());
  }

  /**
   * The verifier, for {@code authstar.tenant}, or any tenant with {@code authstar.any-tenant} or
   * the per-tenant key source and no tenant set.
   */
  @Bean
  @ConditionalOnMissingBean
  public InternalJwtVerifier authstarJwtVerifier(AuthstarProperties properties, KeySource keys) {
    InternalJwtVerifier.Builder builder = InternalJwtVerifier.builder(keys);
    if (hasText(properties.getTenant())) {
      if (properties.isAnyTenant()) {
        throw new IllegalStateException(
            "authstar: set authstar.tenant or authstar.any-tenant, not both");
      }
      return builder.expectedTenant(properties.getTenant()).build();
    }
    if (properties.isAnyTenant() || keys instanceof PerTenantJwksKeySource) {
      return builder.anyTenant().build();
    }
    throw new IllegalStateException(
        "authstar: set authstar.tenant to the tenant tokens must be for, or authstar.any-tenant=true"
            + " to accept every tenant whose keys verify");
  }

  /**
   * A stateless chain that authenticates every request by its internal JWT, answering one with no
   * token 401 with {@code WWW-Authenticate: Bearer}. It backs off for the application's own chain.
   */
  @Bean
  @ConditionalOnMissingBean(SecurityFilterChain.class)
  public SecurityFilterChain authstarSecurityFilterChain(
      HttpSecurity http, InternalJwtVerifier verifier, AuthstarProperties properties)
      throws Exception {
    AuthstarAuthenticationFilter filter =
        new AuthstarAuthenticationFilter(
            verifier, properties.getRolePrefix(), properties.getPermissionPrefix());
    return http.csrf(AbstractHttpConfigurer::disable)
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .requestCache(AbstractHttpConfigurer::disable)
        .authorizeHttpRequests(a -> a.anyRequest().authenticated())
        .exceptionHandling(
            e ->
                e.authenticationEntryPoint(
                    (request, response, ex) -> AuthstarFilter.writeError(response, null)))
        .addFilterBefore(filter, AnonymousAuthenticationFilter.class)
        .build();
  }

  /**
   * An authentication manager that refuses every authentication it is asked for, since the
   * internal JWT is verified by {@link AuthstarAuthenticationFilter}, never through a manager. Its
   * presence makes Spring Boot's {@link UserDetailsServiceAutoConfiguration} back off, so no
   * in-memory user is made and no generated password is logged. It backs off for the
   * application's own manager, provider, or user details service.
   */
  @Bean
  @ConditionalOnMissingBean({
    AuthenticationManager.class,
    AuthenticationProvider.class,
    UserDetailsService.class,
    AuthenticationManagerResolver.class
  })
  public AuthenticationManager authstarAuthenticationManager() {
    return authentication -> {
      throw new ProviderNotFoundException(
          "authstar verifies the internal JWT in its filter; no authentication manager is configured");
    };
  }

  private static boolean hasText(String s) {
    return s != null && !s.isBlank();
  }
}
