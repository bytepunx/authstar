package io.github.bytepunx.authstar.client;

import java.net.http.HttpClient;
import java.security.interfaces.ECPublicKey;
import java.time.Clock;
import java.time.Duration;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;
import java.util.function.Function;
import java.util.regex.Pattern;

/**
 * The key source of a service that serves every tenant at its own address, such as tower, keep,
 * or herald, as the contract's per-tenant key source says.
 *
 * <p>It reads the token's unverified header {@code tenant} only to choose that tenant's keys. A
 * {@code tenant} that is not one DNS label is refused as {@link ErrorReason#MISSING_CLAIM} before
 * the resolver is asked or any URL is built. It asks the caller's {@link DomainResolver} for the
 * tenant's domain once, and fetches {@code https://authstar.<domain>/.well-known/jwks.json}
 * through one {@link JwksKeySource} per tenant, kept for the life of this source, with its cache,
 * refetch, and cooldown. A tenant the resolver does not know is {@link
 * ErrorReason#KEY_RESOLUTION_FAILED}, and is not kept, so a tenant created later is found.
 *
 * <p>The resolver must refuse every tenant the service does not serve: each tenant it answers
 * keeps a JWKS source and fetches its keys.
 *
 * <p>Verify with it through a verifier built with {@link InternalJwtVerifier.Builder#anyTenant()}:
 * a token's signature, made with its own tenant's key, binds it to that tenant. Safe for
 * concurrent use.
 */
public final class PerTenantJwksKeySource implements KeySource {
  private static final Pattern TENANT_LABEL = Pattern.compile("^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$");

  private static final Pattern DOMAIN =
      Pattern.compile("^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)(\\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$");

  /** Answers a tenant's domain, such as {@code acme.com} for tenant {@code acme}. */
  @FunctionalInterface
  public interface DomainResolver {
    /**
     * The domain of {@code tenant}, or null when the service does not serve it. Any exception it
     * throws is taken as {@link ErrorReason#KEY_RESOLUTION_FAILED}.
     */
    String domain(String tenant) throws Exception;
  }

  private final DomainResolver resolver;
  private final Function<String, String> url;
  private final HttpClient client;
  private final Duration timeout;
  private final Clock clock;
  private final ConcurrentMap<String, JwksKeySource> sources = new ConcurrentHashMap<>();

  private PerTenantJwksKeySource(Builder b) {
    this.resolver = b.resolver;
    this.url = b.url;
    this.client = b.client;
    this.timeout = b.timeout;
    this.clock = b.clock;
  }

  /** A source that resolves each tenant's domain with {@code resolver}, with the defaults. */
  public static PerTenantJwksKeySource of(DomainResolver resolver) {
    return builder(resolver).build();
  }

  /** A builder for a source that resolves each tenant's domain with {@code resolver}. */
  public static Builder builder(DomainResolver resolver) {
    return new Builder(resolver);
  }

  /** The JWKS URL of the tenant whose domain is {@code domain}: its reserved authstar host. */
  public static String tenantJwksUrl(String domain) {
    return "https://authstar." + domain + "/.well-known/jwks.json";
  }

  /** The key {@code kid} names in {@code tenant}'s key set. */
  @Override
  public ECPublicKey key(String tenant, String kid) throws AuthstarJwtException {
    return source(tenant).key(tenant, kid);
  }

  private JwksKeySource source(String tenant) throws AuthstarJwtException {
    if (tenant == null || !TENANT_LABEL.matcher(tenant).matches()) {
      throw new AuthstarJwtException(
          ErrorReason.MISSING_CLAIM, "header tenant \"" + tenant + "\" is not one DNS label");
    }
    JwksKeySource kept = sources.get(tenant);
    if (kept != null) {
      return kept;
    }
    // The resolver runs outside any lock, so one slow tenant holds up no other. Two first
    // requests for one tenant at once may both resolve it; the first source kept wins.
    String domain;
    try {
      domain = resolver.domain(tenant);
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      throw failed("resolve the domain of tenant \"" + tenant + "\": interrupted", e);
    } catch (Exception e) {
      throw failed("resolve the domain of tenant \"" + tenant + "\": " + e, e);
    }
    if (domain == null || domain.isEmpty()) {
      throw failed("resolve the domain of tenant \"" + tenant + "\": the resolver answered no domain", null);
    }
    if (!DOMAIN.matcher(domain).matches()) {
      throw failed(
          "the domain \"" + domain + "\" of tenant \"" + tenant + "\" is not a plain lower-case host name",
          null);
    }
    JwksKeySource src;
    try {
      JwksKeySource.Builder b = JwksKeySource.builder(url.apply(domain)).timeout(timeout).clock(clock);
      if (client != null) {
        b.httpClient(client);
      }
      src = b.build();
    } catch (IllegalArgumentException e) {
      throw failed("JWKS source of tenant \"" + tenant + "\": " + e.getMessage(), e);
    }
    JwksKeySource raced = sources.putIfAbsent(tenant, src);
    return raced != null ? raced : src;
  }

  private static AuthstarJwtException failed(String message, Throwable cause) {
    return new AuthstarJwtException(ErrorReason.KEY_RESOLUTION_FAILED, message, cause);
  }

  /** Builds a {@link PerTenantJwksKeySource}; not thread-safe, unlike what it builds. */
  public static final class Builder {
    private final DomainResolver resolver;
    private Function<String, String> url = PerTenantJwksKeySource::tenantJwksUrl;
    private HttpClient client;
    private Duration timeout = JwksKeySource.DEFAULT_TIMEOUT;
    private Clock clock = Clock.systemUTC();

    private Builder(DomainResolver resolver) {
      this.resolver = Objects.requireNonNull(resolver, "resolver");
    }

    /**
     * Builds a tenant's JWKS URL from its domain with {@code url} instead of {@link
     * #tenantJwksUrl}, such as for a test server; the URL must still be {@code https://}.
     */
    public Builder tenantJwksUrl(Function<String, String> url) {
      this.url = Objects.requireNonNull(url, "url");
      return this;
    }

    /** Each tenant's JWKS source fetches with {@code client}, as {@link JwksKeySource.Builder#httpClient}. */
    public Builder httpClient(HttpClient client) {
      this.client = Objects.requireNonNull(client, "client");
      return this;
    }

    /** How long each fetch may take, as {@link JwksKeySource.Builder#timeout}. */
    public Builder timeout(Duration timeout) {
      Objects.requireNonNull(timeout, "timeout");
      if (timeout.isZero() || timeout.isNegative()) {
        throw new IllegalArgumentException("JWKS timeout must be longer than zero, got " + timeout);
      }
      this.timeout = timeout;
      return this;
    }

    /** The clock each tenant's cache and cooldown read, as {@link JwksKeySource.Builder#clock}. */
    public Builder clock(Clock clock) {
      this.clock = Objects.requireNonNull(clock, "clock");
      return this;
    }

    /** The source. */
    public PerTenantJwksKeySource build() {
      return new PerTenantJwksKeySource(this);
    }
  }
}
