using System.Text;
using System.Text.Json;

namespace Authstar.Client;

/// <summary>How an <see cref="InternalJwtVerifier"/> verifies: its keys, the tenant it serves, and its clock.</summary>
public sealed class InternalJwtVerifierOptions
{
    /// <summary>Where the verifier finds the key a token's <c>kid</c> names.</summary>
    public required IKeySource KeySource { get; init; }

    /// <summary>The tenant the caller serves; a token for another is <see cref="ErrorReason.WrongTenant"/>. Needed unless <see cref="AnyTenant"/>.</summary>
    public string? ExpectedTenant { get; init; }

    /// <summary>Accept a token of any tenant, for a per-tenant key source whose keys already belong to the tenant the header names.</summary>
    public bool AnyTenant { get; init; }

    /// <summary>The clock tokens are verified at; the system clock unless a test gives another.</summary>
    public TimeProvider TimeProvider { get; init; } = TimeProvider.System;
}

/// <summary>Verifies portcullis's internal JWT as clients/conformance says and returns its claims; safe for concurrent use.</summary>
public sealed class InternalJwtVerifier
{
    /// <summary>How far past <c>exp</c> a token is still accepted.</summary>
    public static readonly TimeSpan Leeway = TimeSpan.FromSeconds(5);

    private const string Algorithm = "ES256";

    private readonly IKeySource _keys;
    private readonly string? _expectedTenant;
    private readonly bool _anyTenant;
    private readonly TimeProvider _time;

    /// <summary>Makes a verifier with <paramref name="options"/>.</summary>
    /// <exception cref="ArgumentException">No expected tenant is given and <see cref="InternalJwtVerifierOptions.AnyTenant"/> is not set.</exception>
    public InternalJwtVerifier(InternalJwtVerifierOptions options)
    {
        ArgumentNullException.ThrowIfNull(options);
        ArgumentNullException.ThrowIfNull(options.KeySource);
        ArgumentNullException.ThrowIfNull(options.TimeProvider);
        if (!options.AnyTenant && string.IsNullOrEmpty(options.ExpectedTenant))
        {
            throw new ArgumentException("give ExpectedTenant, the tenant this service serves, or set AnyTenant for a per-tenant key source", nameof(options));
        }
        _keys = options.KeySource;
        _expectedTenant = options.ExpectedTenant;
        _anyTenant = options.AnyTenant;
        _time = options.TimeProvider;
    }

    /// <summary>Verifies <paramref name="token"/> and returns its claims; a degraded token is returned as claims, never refused.</summary>
    /// <exception cref="AuthstarJwtException">The token is refused; its <see cref="AuthstarJwtException.Reason"/> says why.</exception>
    public async ValueTask<InternalClaims> VerifyAsync(string token, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(token);

        var parts = token.Split('.');
        if (parts.Length != 3)
        {
            throw Refuse(ErrorReason.Malformed, $"the token has {parts.Length} segments, want 3");
        }
        using var header = DecodeObject("header", parts[0]);
        using var payload = DecodeObject("payload", parts[1]);
        byte[] signature;
        try
        {
            signature = Base64Url.Decode(parts[2]);
        }
        catch (FormatException e)
        {
            throw new AuthstarJwtException(ErrorReason.Malformed, "the signature is not base64url", e);
        }

        var h = header.RootElement;
        if (!h.TryGetProperty("alg", out var alg) || alg.ValueKind != JsonValueKind.String || alg.GetString() != Algorithm)
        {
            throw Refuse(ErrorReason.WrongAlgorithm, $"the header's alg is {Describe(h, "alg")}, want \"{Algorithm}\"");
        }
        var tenant = RequiredString(h, "tenant", "header");
        var kid = "";
        if (h.TryGetProperty("kid", out var kidValue))
        {
            kid = kidValue.ValueKind == JsonValueKind.String
                ? kidValue.GetString()!
                : throw Refuse(ErrorReason.UnknownKid, "the header's kid is not a string");
        }

        var key = await ResolveKeyAsync(tenant, kid, cancellationToken).ConfigureAwait(false);
        var signingInput = Encoding.ASCII.GetBytes(parts[0] + "." + parts[1]);
        if (!key.Verify(signingInput, signature))
        {
            throw Refuse(ErrorReason.SignatureInvalid, $"the signature does not verify under kid {kid}");
        }

        var claims = ReadClaims(payload.RootElement, tenant);

        var expiresAt = DateTimeOffset.FromUnixTimeSeconds(claims.Exp);
        if (_time.GetUtcNow() > expiresAt + Leeway)
        {
            throw Refuse(ErrorReason.Expired, $"the token expired at {expiresAt:O}");
        }
        if (!_anyTenant && tenant != _expectedTenant)
        {
            throw Refuse(ErrorReason.WrongTenant, $"the token is for tenant {tenant}, want {_expectedTenant}");
        }
        return claims;
    }

    private async ValueTask<SigningKey> ResolveKeyAsync(string tenant, string kid, CancellationToken cancellationToken)
    {
        try
        {
            return await _keys.GetKeyAsync(tenant, kid, cancellationToken).ConfigureAwait(false);
        }
        catch (AuthstarJwtException)
        {
            throw;
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception e)
        {
            throw new AuthstarJwtException(ErrorReason.KeyResolutionFailed, $"the key source failed to answer kid {kid} of tenant {tenant}; the token may be fine, retry once the keys can be read", e);
        }
    }

    private static JsonDocument DecodeObject(string what, string segment)
    {
        JsonDocument doc;
        try
        {
            doc = JsonDocument.Parse(Base64Url.Decode(segment));
        }
        catch (FormatException e)
        {
            throw new AuthstarJwtException(ErrorReason.Malformed, $"the {what} is not base64url", e);
        }
        catch (JsonException e)
        {
            throw new AuthstarJwtException(ErrorReason.Malformed, $"the {what} is not JSON", e);
        }
        if (doc.RootElement.ValueKind != JsonValueKind.Object)
        {
            doc.Dispose();
            throw Refuse(ErrorReason.Malformed, $"the {what} is not a JSON object");
        }
        return doc;
    }

    private static InternalClaims ReadClaims(JsonElement p, string tenant)
    {
        var status = RequiredString(p, "enrichmentStatus", "payload") switch
        {
            "ok" => EnrichmentStatus.Ok,
            "degraded" => EnrichmentStatus.Degraded,
            var other => throw Refuse(ErrorReason.MissingClaim, $"the payload's enrichmentStatus is \"{other}\", want \"ok\" or \"degraded\""),
        };
        return new InternalClaims
        {
            Sub = RequiredString(p, "sub", "payload"),
            Idp = RequiredString(p, "idp", "payload"),
            IdentityHash = RequiredString(p, "identityHash", "payload"),
            Tenant = tenant,
            EnrichmentStatus = status,
            Exp = OptionalInteger(p, "exp") ?? throw Missing("payload", "exp", "is missing"),
            Iat = OptionalInteger(p, "iat") ?? 0,
            AccountId = OptionalString(p, "accountId"),
            ApiKeyId = OptionalString(p, "apiKeyId"),
            IsNewAccount = OptionalBool(p, "isNewAccount"),
            Roles = StringList(p, "roles"),
            Permissions = StringList(p, "permissions"),
            OrganizationMemberships = Memberships(p),
            Usage = Present(p, "usage", out var usage) ? usage.Clone() : null,
        };
    }

    private static bool Present(JsonElement obj, string name, out JsonElement value) =>
        obj.TryGetProperty(name, out value) && value.ValueKind != JsonValueKind.Null;

    private static string RequiredString(JsonElement obj, string name, string where)
    {
        if (!Present(obj, name, out var value))
        {
            throw Missing(where, name, "is missing");
        }
        if (value.ValueKind != JsonValueKind.String)
        {
            throw Missing(where, name, "is not a string");
        }
        var text = value.GetString()!;
        return text.Length > 0 ? text : throw Missing(where, name, "is empty");
    }

    private static string? OptionalString(JsonElement obj, string name) =>
        !Present(obj, name, out var value) ? null
        : value.ValueKind == JsonValueKind.String ? value.GetString()
        : throw Missing("payload", name, "is not a string");

    private static bool? OptionalBool(JsonElement obj, string name) =>
        !Present(obj, name, out var value) ? null
        : value.ValueKind is JsonValueKind.True or JsonValueKind.False ? value.GetBoolean()
        : throw Missing("payload", name, "is not a boolean");

    private static long? OptionalInteger(JsonElement obj, string name) =>
        !Present(obj, name, out var value) ? null
        : value.ValueKind == JsonValueKind.Number && value.TryGetInt64(out var n) ? n
        : throw Missing("payload", name, "is not an integer");

    private static IReadOnlyList<string> StringList(JsonElement obj, string name)
    {
        if (!Present(obj, name, out var value))
        {
            return [];
        }
        if (value.ValueKind != JsonValueKind.Array)
        {
            throw Missing("payload", name, "is not a list");
        }
        var items = new string[value.GetArrayLength()];
        var i = 0;
        foreach (var item in value.EnumerateArray())
        {
            items[i++] = item.ValueKind == JsonValueKind.String
                ? item.GetString()!
                : throw Missing("payload", name, "holds an entry that is not a string");
        }
        return Array.AsReadOnly(items);
    }

    private static IReadOnlyList<OrganizationMembership> Memberships(JsonElement obj)
    {
        const string name = "organizationMemberships";
        if (!Present(obj, name, out var value))
        {
            return [];
        }
        if (value.ValueKind != JsonValueKind.Array)
        {
            throw Missing("payload", name, "is not a list");
        }
        var items = new OrganizationMembership[value.GetArrayLength()];
        var i = 0;
        foreach (var item in value.EnumerateArray())
        {
            if (item.ValueKind != JsonValueKind.Object)
            {
                throw Missing("payload", name, "holds an entry that is not an object");
            }
            items[i++] = new OrganizationMembership(
                RequiredString(item, "organizationId", "payload's organizationMemberships entry"),
                StringList(item, "roles"));
        }
        return Array.AsReadOnly(items);
    }

    private static string Describe(JsonElement obj, string name) =>
        obj.TryGetProperty(name, out var value) ? value.GetRawText() : "absent";

    private static AuthstarJwtException Missing(string where, string name, string why) =>
        Refuse(ErrorReason.MissingClaim, $"the {where}'s {name} {why}");

    private static AuthstarJwtException Refuse(ErrorReason reason, string message) => new(reason, message);
}
