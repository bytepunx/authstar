package io.github.bytepunx.authstar.client;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * The verified internal JWT's claims, immutable. Lists are never null; an optional claim the
 * token omits is an empty {@link Optional}. {@link #roles()} and {@link #permissions()} stay
 * apart: roles are the application's open vocabulary, permissions authstar's closed one.
 */
public final class InternalClaims {
  /** An organization the account belongs to and its roles there. */
  public record OrganizationMembership(String organizationId, List<String> roles) {
    /** A membership; {@code roles} is copied and cannot be changed. */
    public OrganizationMembership {
      Objects.requireNonNull(organizationId, "organizationId");
      roles = List.copyOf(roles);
    }
  }

  private final String sub;
  private final String idp;
  private final String identityHash;
  private final String tenant;
  private final EnrichmentStatus enrichmentStatus;
  private final String accountId;
  private final List<OrganizationMembership> organizationMemberships;
  private final List<String> roles;
  private final List<String> permissions;
  private final Object usage;
  private final Boolean isNewAccount;
  private final String apiKeyId;
  private final long iat;
  private final long exp;

  private InternalClaims(Builder b) {
    this.sub = Objects.requireNonNull(b.sub, "sub");
    this.idp = Objects.requireNonNull(b.idp, "idp");
    this.identityHash = Objects.requireNonNull(b.identityHash, "identityHash");
    this.tenant = Objects.requireNonNull(b.tenant, "tenant");
    this.enrichmentStatus = Objects.requireNonNull(b.enrichmentStatus, "enrichmentStatus");
    this.accountId = b.accountId;
    this.organizationMemberships = List.copyOf(b.organizationMemberships);
    this.roles = List.copyOf(b.roles);
    this.permissions = List.copyOf(b.permissions);
    this.usage = freeze(b.usage);
    this.isNewAccount = b.isNewAccount;
    this.apiKeyId = b.apiKeyId;
    this.iat = b.iat;
    this.exp = b.exp;
  }

  /** A builder for claims, for tests and for code that makes claims itself. */
  public static Builder builder() {
    return new Builder();
  }

  /** The subject, which is the user's email. */
  public String sub() {
    return sub;
  }

  /** The user's email, which the token carries as {@code sub}. */
  public String email() {
    return sub;
  }

  /** The identity provider, such as {@code dex} or {@code api-key}. */
  public String idp() {
    return idp;
  }

  /** portcullis's hash of the identity. */
  public String identityHash() {
    return identityHash;
  }

  /** The tenant, from the verified protected header. */
  public String tenant() {
    return tenant;
  }

  /** Whether tower enriched the token. */
  public EnrichmentStatus enrichmentStatus() {
    return enrichmentStatus;
  }

  /** Whether this is portcullis's fail-open token, with no account, roles, or permissions. */
  public boolean isDegraded() {
    return enrichmentStatus == EnrichmentStatus.DEGRADED;
  }

  /** The account's ID, empty when the token has none. */
  public Optional<String> accountId() {
    return Optional.ofNullable(accountId);
  }

  /** The account's organizations and its roles in each. */
  public List<OrganizationMembership> organizationMemberships() {
    return organizationMemberships;
  }

  /** The application's roles, an open vocabulary the application owns. */
  public List<String> roles() {
    return roles;
  }

  /** authstar's permissions, a closed vocabulary; never merged with {@link #roles()}. */
  public List<String> permissions() {
    return permissions;
  }

  /**
   * tower's usage document as a JSON value: an unmodifiable {@code Map}, {@code List},
   * {@code String}, {@code Number}, or {@code Boolean}; empty when the token has none.
   */
  public Optional<Object> usage() {
    return Optional.ofNullable(usage);
  }

  /** True on the account's first sign-in; empty when the token says nothing. */
  public Optional<Boolean> isNewAccount() {
    return Optional.ofNullable(isNewAccount);
  }

  /** The API key's ID on a token minted from one, else empty. */
  public Optional<String> apiKeyId() {
    return Optional.ofNullable(apiKeyId);
  }

  /** When the token was issued, in seconds since the Unix epoch. */
  public long iat() {
    return iat;
  }

  /** When the token expires, in seconds since the Unix epoch. */
  public long exp() {
    return exp;
  }

  /**
   * The claims as a JSON object with portcullis's names, an absent optional claim as
   * {@code null} and an absent list as an empty one, as the conformance vectors hold them.
   */
  public Map<String, Object> toMap() {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("sub", sub);
    m.put("idp", idp);
    m.put("identityHash", identityHash);
    m.put("tenant", tenant);
    m.put("enrichmentStatus", enrichmentStatus.value());
    m.put("accountId", accountId);
    List<Object> memberships = new ArrayList<>();
    for (OrganizationMembership om : organizationMemberships) {
      Map<String, Object> e = new LinkedHashMap<>();
      e.put("organizationId", om.organizationId());
      e.put("roles", om.roles());
      memberships.add(Collections.unmodifiableMap(e));
    }
    m.put("organizationMemberships", Collections.unmodifiableList(memberships));
    m.put("roles", roles);
    m.put("permissions", permissions);
    m.put("usage", usage);
    m.put("isNewAccount", isNewAccount);
    m.put("apiKeyId", apiKeyId);
    m.put("iat", iat);
    m.put("exp", exp);
    return Collections.unmodifiableMap(m);
  }

  @Override
  public boolean equals(Object o) {
    return o instanceof InternalClaims && toMap().equals(((InternalClaims) o).toMap());
  }

  @Override
  public int hashCode() {
    return toMap().hashCode();
  }

  @Override
  public String toString() {
    return "InternalClaims" + toMap();
  }

  /** A JSON value made unmodifiable all the way down. */
  private static Object freeze(Object value) {
    if (value instanceof Map) {
      Map<String, Object> m = new LinkedHashMap<>();
      ((Map<?, ?>) value).forEach((k, v) -> m.put(String.valueOf(k), freeze(v)));
      return Collections.unmodifiableMap(m);
    }
    if (value instanceof List) {
      List<Object> l = new ArrayList<>();
      for (Object v : (List<?>) value) {
        l.add(freeze(v));
      }
      return Collections.unmodifiableList(l);
    }
    return value;
  }

  /** Builds {@link InternalClaims}; not thread-safe. */
  public static final class Builder {
    private String sub;
    private String idp;
    private String identityHash;
    private String tenant;
    private EnrichmentStatus enrichmentStatus;
    private String accountId;
    private List<OrganizationMembership> organizationMemberships = List.of();
    private List<String> roles = List.of();
    private List<String> permissions = List.of();
    private Object usage;
    private Boolean isNewAccount;
    private String apiKeyId;
    private long iat;
    private long exp;

    private Builder() {}

    /** Sets {@code sub}, the email. */
    public Builder sub(String sub) {
      this.sub = sub;
      return this;
    }

    /** Sets {@code idp}. */
    public Builder idp(String idp) {
      this.idp = idp;
      return this;
    }

    /** Sets {@code identityHash}. */
    public Builder identityHash(String identityHash) {
      this.identityHash = identityHash;
      return this;
    }

    /** Sets the tenant. */
    public Builder tenant(String tenant) {
      this.tenant = tenant;
      return this;
    }

    /** Sets {@code enrichmentStatus}. */
    public Builder enrichmentStatus(EnrichmentStatus enrichmentStatus) {
      this.enrichmentStatus = enrichmentStatus;
      return this;
    }

    /** Sets {@code accountId}, or null for none. */
    public Builder accountId(String accountId) {
      this.accountId = accountId;
      return this;
    }

    /** Sets {@code organizationMemberships}. */
    public Builder organizationMemberships(List<OrganizationMembership> organizationMemberships) {
      this.organizationMemberships = Objects.requireNonNull(organizationMemberships);
      return this;
    }

    /** Sets {@code roles}. */
    public Builder roles(List<String> roles) {
      this.roles = Objects.requireNonNull(roles);
      return this;
    }

    /** Sets {@code permissions}. */
    public Builder permissions(List<String> permissions) {
      this.permissions = Objects.requireNonNull(permissions);
      return this;
    }

    /** Sets {@code usage}, a JSON value, or null for none. */
    public Builder usage(Object usage) {
      this.usage = usage;
      return this;
    }

    /** Sets {@code isNewAccount}, or null for none. */
    public Builder isNewAccount(Boolean isNewAccount) {
      this.isNewAccount = isNewAccount;
      return this;
    }

    /** Sets {@code apiKeyId}, or null for none. */
    public Builder apiKeyId(String apiKeyId) {
      this.apiKeyId = apiKeyId;
      return this;
    }

    /** Sets {@code iat}. */
    public Builder iat(long iat) {
      this.iat = iat;
      return this;
    }

    /** Sets {@code exp}. */
    public Builder exp(long exp) {
      this.exp = exp;
      return this;
    }

    /** The claims; {@code sub}, {@code idp}, {@code identityHash}, the tenant, and the status are required. */
    public InternalClaims build() {
      return new InternalClaims(this);
    }
  }
}
