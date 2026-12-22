namespace Authstar.Client.AspNetCore;

/// <summary>The claim types the authstar scheme puts on its <see cref="System.Security.Claims.ClaimsPrincipal"/>.</summary>
/// <remarks>
/// Roles and permissions have types of their own, so a role never satisfies a permission
/// check nor the reverse. The identity's role claim type is <see cref="Role"/>, so
/// <c>IsInRole</c> and <c>[Authorize(Roles = ...)]</c> read authstar roles and never
/// permissions. The subject, which is the email, is also the identity's name
/// (<see cref="System.Security.Claims.ClaimTypes.Name"/>), its
/// <see cref="System.Security.Claims.ClaimTypes.NameIdentifier"/>, and its
/// <see cref="System.Security.Claims.ClaimTypes.Email"/>.
/// </remarks>
public static class AuthstarClaimTypes
{
    /// <summary>One application-owned role per claim.</summary>
    public const string Role = "authstar:role";

    /// <summary>One authstar-owned permission per claim.</summary>
    public const string Permission = "authstar:permission";

    /// <summary>The tenant, from the verified protected header.</summary>
    public const string Tenant = "authstar:tenant";

    /// <summary>The identity provider, such as <c>dex</c> or <c>api-key</c>.</summary>
    public const string Idp = "authstar:idp";

    /// <summary>The identity hash portcullis computes for the identity.</summary>
    public const string IdentityHash = "authstar:identityHash";

    /// <summary><c>ok</c>, or <c>degraded</c> on portcullis's fail-open token.</summary>
    public const string EnrichmentStatus = "authstar:enrichmentStatus";

    /// <summary>The account's ID, absent on a degraded token.</summary>
    public const string AccountId = "authstar:accountId";

    /// <summary>The API key's ID, only on a token minted from an API key.</summary>
    public const string ApiKeyId = "authstar:apiKeyId";
}
