namespace Authstar.Client;

/// <summary>A fixed key set the caller holds, such as a JWKS document read at startup; for tests, or a deployment that pins its keys.</summary>
public sealed class StaticKeySource : IKeySource
{
    private readonly IReadOnlyDictionary<string, SigningKey> _keys;

    /// <summary>Makes a source of <paramref name="keys"/>.</summary>
    /// <exception cref="ArgumentException">Two keys share a <c>kid</c>.</exception>
    public StaticKeySource(IEnumerable<SigningKey> keys)
    {
        ArgumentNullException.ThrowIfNull(keys);
        var byKid = new Dictionary<string, SigningKey>(StringComparer.Ordinal);
        foreach (var key in keys)
        {
            if (!byKid.TryAdd(key.Kid, key))
            {
                throw new ArgumentException($"two keys have kid {key.Kid}; each kid names one key", nameof(keys));
            }
        }
        _keys = byKid;
    }

    /// <summary>Makes a source of the P-256 keys of a JWKS document, as portcullis serves it.</summary>
    /// <exception cref="AuthstarJwtException"><see cref="ErrorReason.KeyResolutionFailed"/>: the document does not parse.</exception>
    public static StaticKeySource FromJwks(string json) => new(JwksDocument.Parse(json).Values);

    /// <summary>Makes a source of the P-256 keys of a JWKS document, as portcullis serves it.</summary>
    /// <exception cref="AuthstarJwtException"><see cref="ErrorReason.KeyResolutionFailed"/>: the document does not parse.</exception>
    public static StaticKeySource FromJwks(ReadOnlySpan<byte> json) => new(JwksDocument.Parse(json).Values);

    /// <summary>The key whose ID is <paramref name="kid"/>; the tenant is not consulted.</summary>
    /// <exception cref="AuthstarJwtException"><see cref="ErrorReason.UnknownKid"/>: no key has that ID.</exception>
    public ValueTask<SigningKey> GetKeyAsync(string tenant, string kid, CancellationToken cancellationToken = default) =>
        _keys.TryGetValue(kid, out var key)
            ? ValueTask.FromResult(key)
            : ValueTask.FromException<SigningKey>(new AuthstarJwtException(ErrorReason.UnknownKid, $"no key has kid {kid}; the key set may be stale or the token forged"));
}
