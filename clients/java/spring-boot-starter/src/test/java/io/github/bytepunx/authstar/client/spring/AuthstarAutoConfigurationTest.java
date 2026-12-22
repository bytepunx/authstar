package io.github.bytepunx.authstar.client.spring;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.ECDSASigner;
import com.nimbusds.jose.jwk.Curve;
import com.nimbusds.jose.jwk.ECKey;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.gen.ECKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import io.github.bytepunx.authstar.client.AuthstarJwtException;
import io.github.bytepunx.authstar.client.ErrorReason;
import io.github.bytepunx.authstar.client.InternalClaims;
import io.github.bytepunx.authstar.client.InternalJwtVerifier;
import io.github.bytepunx.authstar.client.JwksKeySource;
import io.github.bytepunx.authstar.client.KeySource;
import io.github.bytepunx.authstar.client.PerTenantJwksKeySource;
import io.github.bytepunx.authstar.client.StaticKeySource;
import jakarta.servlet.Filter;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.test.context.assertj.AssertableWebApplicationContext;
import org.springframework.boot.test.context.runner.WebApplicationContextRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

class AuthstarAutoConfigurationTest {
  private static ECKey acme;
  private static String jwks;

  @BeforeAll
  static void keys() throws JOSEException {
    acme = new ECKeyGenerator(Curve.P_256).keyID("acme-1").generate();
    jwks = new JWKSet(acme.toPublicJWK()).toString();
  }

  private final WebApplicationContextRunner runner =
      new WebApplicationContextRunner()
          .withConfiguration(
              AutoConfigurations.of(
                  SecurityAutoConfiguration.class,
                  ServletWebSecurityAutoConfiguration.class,
                  UserDetailsServiceAutoConfiguration.class,
                  AuthstarAutoConfiguration.class))
          .withUserConfiguration(WebApp.class);

  private WebApplicationContextRunner configured() {
    return runner.withPropertyValues("authstar.tenant=acme", "authstar.jwks=" + jwks);
  }

  @Test
  void aValidTokenAuthenticatesWithRolesAndPermissionsKeptApart() {
    configured()
        .run(
            ctx ->
                mvc(ctx)
                    .perform(get("/me").header("Authorization", "Bearer " + token("acme", "ok", 3600)))
                    .andExpect(status().isOk())
                    .andExpect(
                        content()
                            .string("ada@example.com|ok|PERMISSION_billing:manage,ROLE_editor")));
  }

  @Test
  void springBootMakesNoInMemoryUserBesideTheStarter() {
    configured().run(ctx -> assertThat(ctx).doesNotHaveBean(UserDetailsService.class));
  }

  @Test
  void aDegradedTokenReachesTheHandlerWithNoAuthorities() {
    configured()
        .run(
            ctx ->
                mvc(ctx)
                    .perform(
                        get("/me").header("Authorization", "Bearer " + token("acme", "degraded", 3600)))
                    .andExpect(status().isOk())
                    .andExpect(content().string("ada@example.com|degraded|")));
  }

  @Test
  void anExpiredTokenIsRefused401() {
    configured()
        .run(
            ctx ->
                mvc(ctx)
                    .perform(get("/me").header("Authorization", "Bearer " + token("acme", "ok", -60)))
                    .andExpect(status().isUnauthorized())
                    .andExpect(header().string("WWW-Authenticate", "Bearer error=\"invalid_token\""))
                    .andExpect(content().string("{\"error\":\"unauthorized\",\"reason\":\"expired\"}")));
  }

  @Test
  void aTokenForAnotherTenantIsRefused401() {
    configured()
        .run(
            ctx ->
                mvc(ctx)
                    .perform(
                        get("/me").header("Authorization", "Bearer " + token("globex", "ok", 3600)))
                    .andExpect(status().isUnauthorized())
                    .andExpect(header().string("WWW-Authenticate", "Bearer error=\"invalid_token\""))
                    .andExpect(
                        content().string("{\"error\":\"unauthorized\",\"reason\":\"wrong-tenant\"}")));
  }

  @Test
  void aRequestWithNoTokenIsAnswered401WithABearerChallenge() {
    configured()
        .run(
            ctx ->
                mvc(ctx)
                    .perform(get("/me"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(header().string("WWW-Authenticate", "Bearer"))
                    .andExpect(content().string("{\"error\":\"unauthorized\"}")));
  }

  @Test
  void anotherSchemeIsNoToken() {
    configured()
        .run(
            ctx ->
                mvc(ctx)
                    .perform(get("/me").header("Authorization", "Basic YWRhOnB3"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(header().string("WWW-Authenticate", "Bearer")));
  }

  @Test
  void keysThatCannotBeReadAreAnswered503() {
    runner
        .withPropertyValues("authstar.tenant=acme")
        .withUserConfiguration(UnreadableKeys.class)
        .run(
            ctx ->
                mvc(ctx)
                    .perform(get("/me").header("Authorization", "Bearer " + token("acme", "ok", 3600)))
                    .andExpect(status().isServiceUnavailable())
                    .andExpect(
                        content()
                            .string(
                                "{\"error\":\"unavailable\",\"reason\":\"key-resolution-failed\"}")));
  }

  @Test
  void aWebSocketUpgradeRequestIsVerifiedAsAnyOther() {
    configured()
        .run(
            ctx -> {
              MockMvc mvc = mvc(ctx);
              mvc.perform(upgrade().header("Authorization", "Bearer " + token("acme", "ok", 3600)))
                  .andExpect(status().isOk())
                  .andExpect(
                      content().string("ada@example.com|ok|PERMISSION_billing:manage,ROLE_editor"));
              mvc.perform(upgrade())
                  .andExpect(status().isUnauthorized())
                  .andExpect(header().string("WWW-Authenticate", "Bearer"));
              mvc.perform(upgrade().header("Authorization", "Bearer " + token("acme", "ok", -60)))
                  .andExpect(status().isUnauthorized());
            });
  }

  @Test
  void thePrefixesComeFromProperties() {
    configured()
        .withPropertyValues("authstar.role-prefix=APP_", "authstar.permission-prefix=AUTHSTAR_")
        .run(
            ctx ->
                mvc(ctx)
                    .perform(get("/me").header("Authorization", "Bearer " + token("acme", "ok", 3600)))
                    .andExpect(status().isOk())
                    .andExpect(
                        content().string("ada@example.com|ok|APP_editor,AUTHSTAR_billing:manage")));
  }

  @Test
  void anyTenantAcceptsEveryTenantWhoseKeysVerify() {
    runner
        .withPropertyValues("authstar.any-tenant=true", "authstar.jwks=" + jwks)
        .run(
            ctx ->
                mvc(ctx)
                    .perform(
                        get("/me").header("Authorization", "Bearer " + token("globex", "ok", 3600)))
                    .andExpect(status().isOk()));
  }

  @Test
  void aJwksUrlConfiguresTheFixedJwksSource() {
    runner
        .withPropertyValues(
            "authstar.tenant=acme",
            "authstar.jwks-url=https://authstar.acme.example/.well-known/jwks.json")
        .run(
            ctx -> {
              assertThat(ctx).hasNotFailed();
              assertThat(ctx.getBean(KeySource.class)).isInstanceOf(JwksKeySource.class);
              assertThat(((JwksKeySource) ctx.getBean(KeySource.class)).url())
                  .isEqualTo("https://authstar.acme.example/.well-known/jwks.json");
            });
  }

  @Test
  void aDomainResolverBeanConfiguresThePerTenantSourceForAnyTenant() {
    runner
        .withUserConfiguration(Domains.class)
        .run(
            ctx -> {
              assertThat(ctx).hasNotFailed();
              assertThat(ctx.getBean(KeySource.class)).isInstanceOf(PerTenantJwksKeySource.class);
              assertThat(ctx).hasSingleBean(InternalJwtVerifier.class);
            });
  }

  @Test
  void noKeysFailsTheStartWithWhatToSet() {
    runner
        .withPropertyValues("authstar.tenant=acme")
        .run(
            ctx ->
                assertThat(ctx)
                    .getFailure()
                    .rootCause()
                    .hasMessageContaining("no keys to verify the internal JWT with")
                    .hasMessageContaining("authstar.jwks-url"));
  }

  @Test
  void keysGivenTwiceFailTheStart() {
    runner
        .withPropertyValues(
            "authstar.tenant=acme",
            "authstar.jwks=" + jwks,
            "authstar.jwks-url=https://authstar.acme.example/.well-known/jwks.json")
        .run(
            ctx ->
                assertThat(ctx)
                    .getFailure()
                    .rootCause()
                    .hasMessageContaining("configured more than once"));
  }

  @Test
  void noTenantFailsTheStartWithWhatToSet() {
    runner
        .withPropertyValues("authstar.jwks=" + jwks)
        .run(
            ctx ->
                assertThat(ctx)
                    .getFailure()
                    .rootCause()
                    .hasMessageContaining("authstar.tenant")
                    .hasMessageContaining("authstar.any-tenant"));
  }

  @Test
  void theApplicationsOwnChainReplacesTheStartersAndKeepsItsVerifier() {
    configured()
        .withUserConfiguration(OwnChain.class)
        .run(
            ctx -> {
              assertThat(ctx).hasNotFailed();
              assertThat(ctx).hasSingleBean(SecurityFilterChain.class);
              assertThat(ctx).hasBean("ownChain");
              assertThat(ctx).hasSingleBean(InternalJwtVerifier.class);
              assertThat(ctx.getBean(KeySource.class)).isInstanceOf(StaticKeySource.class);
            });
  }

  private static MockHttpServletRequestBuilder upgrade() {
    return get("/ws")
        .header("Connection", "Upgrade")
        .header("Upgrade", "websocket")
        .header("Sec-WebSocket-Version", "13")
        .header("Sec-WebSocket-Key", "dGhlIHNhbXBsZSBub25jZQ==");
  }

  private static MockMvc mvc(AssertableWebApplicationContext ctx) {
    assertThat(ctx).hasNotFailed();
    return MockMvcBuilders.webAppContextSetup(ctx)
        .addFilters(ctx.getBean("springSecurityFilterChain", Filter.class))
        .build();
  }

  /** A token signed with acme's key for {@code tenant}, expiring {@code expiresIn} seconds from now. */
  private static String token(String tenant, String enrichmentStatus, long expiresIn)
      throws JOSEException {
    Instant now = Instant.now();
    boolean degraded = "degraded".equals(enrichmentStatus);
    JWTClaimsSet claims =
        new JWTClaimsSet.Builder()
            .subject("ada@example.com")
            .claim("idp", "google")
            .claim("identityHash", "h-ada")
            .claim("enrichmentStatus", enrichmentStatus)
            .claim("roles", degraded ? List.of() : List.of("editor"))
            .claim("permissions", degraded ? List.of() : List.of("billing:manage"))
            .issueTime(Date.from(now))
            .expirationTime(Date.from(now.plusSeconds(expiresIn)))
            .build();
    SignedJWT jwt =
        new SignedJWT(
            new JWSHeader.Builder(JWSAlgorithm.ES256)
                .keyID(acme.getKeyID())
                .customParam("tenant", tenant)
                .build(),
            claims);
    jwt.sign(new ECDSASigner(acme));
    return jwt.serialize();
  }

  @Configuration(proxyBeanMethods = false)
  @EnableWebMvc
  @Import(MeController.class)
  static class WebApp {}

  @RestController
  static class MeController {
    @GetMapping({"/me", "/ws"})
    String me(@AuthenticationPrincipal InternalClaims claims, Authentication authentication) {
      String authorities =
          authentication.getAuthorities().stream()
              .map(GrantedAuthority::getAuthority)
              .sorted()
              .collect(Collectors.joining(","));
      return claims.email() + "|" + claims.enrichmentStatus().value() + "|" + authorities;
    }
  }

  @Configuration(proxyBeanMethods = false)
  static class UnreadableKeys {
    @Bean
    KeySource unreadableKeys() {
      return (tenant, kid) -> {
        throw new AuthstarJwtException(ErrorReason.KEY_RESOLUTION_FAILED, "jwks endpoint is down");
      };
    }
  }

  @Configuration(proxyBeanMethods = false)
  static class Domains {
    @Bean
    PerTenantJwksKeySource.DomainResolver domains() {
      return tenant -> "acme".equals(tenant) ? "acme.example" : null;
    }
  }

  @Configuration(proxyBeanMethods = false)
  static class OwnChain {
    @Bean
    SecurityFilterChain ownChain(HttpSecurity http) throws Exception {
      return http.authorizeHttpRequests(a -> a.anyRequest().permitAll()).build();
    }
  }
}
