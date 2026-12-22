using System.Security.Cryptography;

namespace Authstar.Client;

/// <summary>Answers the public key a token's <c>kid</c> names; every implementation is safe for concurrent use.</summary>
/// <remarks>
/// <c>tenant</c> is the token's unverified header <c>tenant</c>, given so that a per-tenant source
/// can choose which tenant's keys to look in; a source for one key set ignores it. A source
/// refuses with an <see cref="AuthstarJwtException"/> whose reason is
/// <see cref="ErrorReason.UnknownKid"/> or <see cref="ErrorReason.KeyResolutionFailed"/>; any
/// other exception it throws is taken as <see cref="ErrorReason.KeyResolutionFailed"/>.
/// </remarks>
public interface IKeySource
{
    /// <summary>The key of <paramref name="tenant"/>'s key set whose ID is <paramref name="kid"/>.</summary>
    ValueTask<SigningKey> GetKeyAsync(string tenant, string kid, CancellationToken cancellationToken = default);
}

/// <summary>One ES256 public key of a tenant's key set, named by its <c>kid</c>; immutable and safe for concurrent use.</summary>
public sealed class SigningKey
{
    private readonly ECParameters _parameters;

    /// <summary>Makes a key from the P-256 point's coordinates, each 32 bytes big-endian.</summary>
    /// <exception cref="ArgumentException">The coordinates are not a point on P-256.</exception>
    public SigningKey(string kid, ReadOnlySpan<byte> x, ReadOnlySpan<byte> y)
    {
        ArgumentNullException.ThrowIfNull(kid);
        Kid = kid;
        _parameters = new ECParameters
        {
            Curve = ECCurve.NamedCurves.nistP256,
            Q = new ECPoint { X = FieldElement(x, nameof(x)), Y = FieldElement(y, nameof(y)) },
        };
        try
        {
            using var ecdsa = ECDsa.Create(_parameters);
        }
        catch (CryptographicException e)
        {
            throw new ArgumentException($"key {kid} is not a point on P-256", e);
        }
    }

    /// <summary>The key's ID, which a token's header names.</summary>
    public string Kid { get; }

    /// <summary>Whether <paramref name="signature"/>, a raw 64-byte ES256 signature (r then s), signs <paramref name="data"/>.</summary>
    public bool Verify(ReadOnlySpan<byte> data, ReadOnlySpan<byte> signature)
    {
        if (signature.Length != 64)
        {
            return false;
        }
        // An ECDsa instance is not documented as safe for concurrent use, so each call makes
        // its own from the immutable parameters.
        using var ecdsa = ECDsa.Create(_parameters);
        return ecdsa.VerifyData(data, signature, HashAlgorithmName.SHA256, DSASignatureFormat.IeeeP1363FixedFieldConcatenation);
    }

    private static byte[] FieldElement(ReadOnlySpan<byte> value, string name)
    {
        // A JWK's coordinate is 32 bytes; tolerate a leading zero too many or too few.
        while (value.Length > 32 && value[0] == 0)
        {
            value = value[1..];
        }
        if (value.Length > 32)
        {
            throw new ArgumentException($"coordinate is {value.Length} bytes, want 32", name);
        }
        var padded = new byte[32];
        value.CopyTo(padded.AsSpan(32 - value.Length));
        return padded;
    }
}
