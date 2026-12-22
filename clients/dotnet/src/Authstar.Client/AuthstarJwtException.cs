namespace Authstar.Client;

/// <summary>A refused internal JWT, carrying the contract's reason code.</summary>
public sealed class AuthstarJwtException : Exception
{
    /// <summary>Makes a refusal for <paramref name="reason"/> with a message saying what failed.</summary>
    public AuthstarJwtException(ErrorReason reason, string message)
        : base(Compose(reason, message))
    {
        Reason = reason;
    }

    /// <summary>Makes a refusal for <paramref name="reason"/> that keeps the exception that caused it.</summary>
    public AuthstarJwtException(ErrorReason reason, string message, Exception? innerException)
        : base(Compose(reason, message), innerException)
    {
        Reason = reason;
    }

    /// <summary>Why the token was refused.</summary>
    public ErrorReason Reason { get; }

    /// <summary>The reason's code as the contract spells it, such as <c>unknown-kid</c>.</summary>
    public string Code => Reason.ToCode();

    /// <summary>The HTTP status a framework answers this refusal with: 503 for <see cref="ErrorReason.KeyResolutionFailed"/>, else 401.</summary>
    public int HttpStatus => Reason.ToHttpStatus();

    private static string Compose(ErrorReason reason, string message) =>
        $"authstar internal JWT refused ({reason.ToCode()}): {message}";
}
