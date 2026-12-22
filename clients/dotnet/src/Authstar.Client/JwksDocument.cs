using System.Text.Json;

namespace Authstar.Client;

/// <summary>Reads the EC P-256 keys of a JWKS document, as portcullis serves it at <c>/.well-known/jwks.json</c>.</summary>
public static class JwksDocument
{
    /// <summary>The P-256 keys of <paramref name="json"/>, by <c>kid</c>; entries of another key type or curve are left out.</summary>
    /// <exception cref="AuthstarJwtException">
    /// <see cref="ErrorReason.KeyResolutionFailed"/>: the document does not parse, has no <c>keys</c>
    /// array, or holds a P-256 entry with no <c>kid</c> or a point that is not on the curve.
    /// </exception>
    public static IReadOnlyDictionary<string, SigningKey> Parse(ReadOnlySpan<byte> json)
    {
        try
        {
            using var doc = JsonDocument.Parse(json.ToArray());
            return Parse(doc.RootElement);
        }
        catch (JsonException e)
        {
            throw new AuthstarJwtException(ErrorReason.KeyResolutionFailed, "the JWKS document is not JSON; check the URL serves portcullis's /.well-known/jwks.json", e);
        }
    }

    /// <summary>The P-256 keys of <paramref name="json"/>, by <c>kid</c>; entries of another key type or curve are left out.</summary>
    /// <exception cref="AuthstarJwtException"><see cref="ErrorReason.KeyResolutionFailed"/>, as <see cref="Parse(ReadOnlySpan{byte})"/> says.</exception>
    public static IReadOnlyDictionary<string, SigningKey> Parse(string json)
    {
        ArgumentNullException.ThrowIfNull(json);
        return Parse(System.Text.Encoding.UTF8.GetBytes(json));
    }

    private static Dictionary<string, SigningKey> Parse(JsonElement root)
    {
        if (root.ValueKind != JsonValueKind.Object
            || !root.TryGetProperty("keys", out var keys)
            || keys.ValueKind != JsonValueKind.Array)
        {
            throw Refuse("the JWKS document has no keys array");
        }

        var result = new Dictionary<string, SigningKey>(StringComparer.Ordinal);
        var index = 0;
        foreach (var entry in keys.EnumerateArray())
        {
            if (entry.ValueKind == JsonValueKind.Object
                && Text(entry, "kty") == "EC"
                && Text(entry, "crv") == "P-256")
            {
                result[KidOf(entry, index)] = KeyOf(entry, index);
            }
            index++;
        }
        return result;
    }

    private static string KidOf(JsonElement entry, int index) =>
        Text(entry, "kid") is { Length: > 0 } kid
            ? kid
            : throw Refuse($"JWKS key {index} has no kid");

    private static SigningKey KeyOf(JsonElement entry, int index)
    {
        var kid = KidOf(entry, index);
        try
        {
            var x = Base64Url.Decode(Text(entry, "x") ?? throw Refuse($"JWKS key {index} (kid {kid}) has no x"));
            var y = Base64Url.Decode(Text(entry, "y") ?? throw Refuse($"JWKS key {index} (kid {kid}) has no y"));
            return new SigningKey(kid, x, y);
        }
        catch (FormatException e)
        {
            throw new AuthstarJwtException(ErrorReason.KeyResolutionFailed, $"JWKS key {index} (kid {kid}) has a coordinate that is not base64url", e);
        }
        catch (ArgumentException e)
        {
            throw new AuthstarJwtException(ErrorReason.KeyResolutionFailed, $"JWKS key {index} (kid {kid}) is not a valid P-256 point", e);
        }
    }

    private static string? Text(JsonElement entry, string name) =>
        entry.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String
            ? value.GetString()
            : null;

    private static AuthstarJwtException Refuse(string message) =>
        new(ErrorReason.KeyResolutionFailed, message);
}

/// <summary>Unpadded base64url, as JOSE uses it.</summary>
internal static class Base64Url
{
    /// <summary>The bytes <paramref name="value"/> encodes.</summary>
    /// <exception cref="FormatException">The value is not unpadded base64url.</exception>
    public static byte[] Decode(string value)
    {
        if (value.Contains('=') || value.Contains('+') || value.Contains('/'))
        {
            throw new FormatException("not unpadded base64url");
        }
        return System.Buffers.Text.Base64Url.DecodeFromChars(value);
    }
}
