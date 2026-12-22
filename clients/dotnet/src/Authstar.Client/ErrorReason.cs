namespace Authstar.Client;

/// <summary>Why a token was refused: one reason per refusal, as clients/conformance names them.</summary>
public enum ErrorReason
{
    /// <summary>Not three base64url segments, or a header or payload that is not JSON (<c>malformed</c>).</summary>
    Malformed,

    /// <summary>More than 5 seconds past <c>exp</c> (<c>expired</c>).</summary>
    Expired,

    /// <summary>The signature does not verify under the key its <c>kid</c> names (<c>signature-invalid</c>).</summary>
    SignatureInvalid,

    /// <summary>No key in the tenant's key set has the token's <c>kid</c> (<c>unknown-kid</c>).</summary>
    UnknownKid,

    /// <summary>The header's <c>alg</c> is not <c>ES256</c> (<c>wrong-algorithm</c>).</summary>
    WrongAlgorithm,

    /// <summary>The header's <c>tenant</c> is not the tenant the caller expects (<c>wrong-tenant</c>).</summary>
    WrongTenant,

    /// <summary>A required claim, or the header's <c>tenant</c>, is missing or of the wrong type (<c>missing-claim</c>).</summary>
    MissingClaim,

    /// <summary>The key set could not be read (<c>key-resolution-failed</c>).</summary>
    KeyResolutionFailed,
}

/// <summary>The contract's spelling and HTTP answer of each <see cref="ErrorReason"/>.</summary>
public static class ErrorReasonExtensions
{
    /// <summary>The reason's code as the contract spells it, such as <c>key-resolution-failed</c>.</summary>
    public static string ToCode(this ErrorReason reason) => reason switch
    {
        ErrorReason.Malformed => "malformed",
        ErrorReason.Expired => "expired",
        ErrorReason.SignatureInvalid => "signature-invalid",
        ErrorReason.UnknownKid => "unknown-kid",
        ErrorReason.WrongAlgorithm => "wrong-algorithm",
        ErrorReason.WrongTenant => "wrong-tenant",
        ErrorReason.MissingClaim => "missing-claim",
        ErrorReason.KeyResolutionFailed => "key-resolution-failed",
        _ => throw new ArgumentOutOfRangeException(nameof(reason), reason, "not a reason the contract names"),
    };

    /// <summary>The HTTP status a framework answers the reason with: 503 when the keys could not be read, else 401.</summary>
    public static int ToHttpStatus(this ErrorReason reason) =>
        reason == ErrorReason.KeyResolutionFailed ? 503 : 401;
}
