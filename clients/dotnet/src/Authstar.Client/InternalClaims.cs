using System.Text.Json;

namespace Authstar.Client;

/// <summary>Whether tower enriched the token: <see cref="Degraded"/> is portcullis's fail-open token.</summary>
public enum EnrichmentStatus
{
    /// <summary>Tower enriched the token: its account, roles, and permissions are real.</summary>
    Ok,

    /// <summary>Tower was unreachable: the identity is real, its account, roles, permissions, and usage are empty.</summary>
    Degraded,
}

/// <summary>One organization the account belongs to, with the roles it holds there.</summary>
/// <param name="OrganizationId">The organization's ID.</param>
/// <param name="Roles">The roles the account holds in that organization.</param>
public sealed record OrganizationMembership(string OrganizationId, IReadOnlyList<string> Roles);

/// <summary>The claims of a verified internal JWT, immutable.</summary>
public sealed record InternalClaims
{
    /// <summary>The subject, which is the account's email.</summary>
    public required string Sub { get; init; }

    /// <summary>The identity provider, such as <c>dex</c> or <c>api-key</c>.</summary>
    public required string Idp { get; init; }

    /// <summary>The identity hash portcullis computes for the identity.</summary>
    public required string IdentityHash { get; init; }

    /// <summary>The tenant, read from the verified protected header.</summary>
    public required string Tenant { get; init; }

    /// <summary>Whether tower enriched the token.</summary>
    public required EnrichmentStatus EnrichmentStatus { get; init; }

    /// <summary>The account's ID, absent on a degraded token.</summary>
    public string? AccountId { get; init; }

    /// <summary>Every organization the account belongs to, each with its own roles; empty when the token has none.</summary>
    public IReadOnlyList<OrganizationMembership> OrganizationMemberships { get; init; } = [];

    /// <summary>The application-owned roles; never merged with <see cref="Permissions"/>.</summary>
    public IReadOnlyList<string> Roles { get; init; } = [];

    /// <summary>The authstar-owned permissions; never merged with <see cref="Roles"/>.</summary>
    public IReadOnlyList<string> Permissions { get; init; } = [];

    /// <summary>Tower's usage document, as JSON, when the token carries one.</summary>
    public JsonElement? Usage { get; init; }

    /// <summary>Whether this login created the account, when the token says.</summary>
    public bool? IsNewAccount { get; init; }

    /// <summary>The API key's ID, present only on a token minted from an API key.</summary>
    public string? ApiKeyId { get; init; }

    /// <summary>When the token was issued, in seconds since the Unix epoch.</summary>
    public long Iat { get; init; }

    /// <summary>When the token expires, in seconds since the Unix epoch.</summary>
    public required long Exp { get; init; }

    /// <summary>The account's email, which is <see cref="Sub"/>: the token has no separate email claim.</summary>
    public string Email => Sub;

    /// <summary>Whether this is portcullis's fail-open token, with empty account, roles, and permissions.</summary>
    public bool IsDegraded => EnrichmentStatus == EnrichmentStatus.Degraded;
}
