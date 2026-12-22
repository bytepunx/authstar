using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Microsoft.Net.Http.Headers;

namespace Authstar.Client.AspNetCore;

/// <summary>Authenticates a request by its <c>Authorization: Bearer</c> internal JWT and answers as clients/conformance says.</summary>
/// <remarks>
/// No token is no result, so other schemes may run; its challenge is 401 with
/// <c>WWW-Authenticate: Bearer</c>. A refused token fails, and its challenge is 401 with
/// <c>WWW-Authenticate: Bearer error="invalid_token"</c>, or 503 when the keys could not be read
/// (<c>key-resolution-failed</c>). A degraded token authenticates, with no role or permission claims.
/// </remarks>
public sealed partial class AuthstarAuthenticationHandler : AuthenticationHandler<AuthstarAuthenticationOptions>
{
    private const string BearerPrefix = "Bearer ";

    /// <summary>Makes the handler; ASP.NET Core makes one per request.</summary>
    public AuthstarAuthenticationHandler(IOptionsMonitor<AuthstarAuthenticationOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : base(options, logger, encoder)
    {
    }

    /// <inheritdoc />
    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var token = BearerToken(Request.Headers.Authorization.ToString());
        if (token is null)
        {
            return AuthenticateResult.NoResult();
        }

        InternalClaims claims;
        try
        {
            claims = await Options.Verifier().VerifyAsync(token, Context.RequestAborted).ConfigureAwait(false);
        }
        catch (AuthstarJwtException e)
        {
            Context.Features.Set<IAuthstarRefusalFeature>(new AuthstarRefusalFeature(e.Reason));
            if (e.Reason == ErrorReason.KeyResolutionFailed)
            {
                LogKeysUnreadable(Logger, e.Code, e);
            }
            else
            {
                LogRefused(Logger, e.Code);
            }
            return AuthenticateResult.Fail(e);
        }

        Context.Features.Set<IAuthstarClaimsFeature>(new AuthstarClaimsFeature(claims));
        var principal = new ClaimsPrincipal(Identity(claims, Scheme.Name));
        return AuthenticateResult.Success(new AuthenticationTicket(principal, Scheme.Name));
    }

    /// <inheritdoc />
    protected override async Task HandleChallengeAsync(AuthenticationProperties properties)
    {
        await HandleAuthenticateOnceSafeAsync().ConfigureAwait(false);
        var refusal = Context.Features.Get<IAuthstarRefusalFeature>();
        if (refusal?.Reason == ErrorReason.KeyResolutionFailed)
        {
            Response.StatusCode = StatusCodes.Status503ServiceUnavailable;
            return;
        }
        Response.StatusCode = StatusCodes.Status401Unauthorized;
        Response.Headers.Append(HeaderNames.WWWAuthenticate, refusal is null ? "Bearer" : "Bearer error=\"invalid_token\"");
    }

    /// <summary>The token of an <c>Authorization: Bearer</c> header, the scheme in any case; null when there is none.</summary>
    internal static string? BearerToken(string header)
    {
        if (header.Length <= BearerPrefix.Length
            || !header.StartsWith(BearerPrefix, StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }
        var token = header[BearerPrefix.Length..].Trim();
        return token.Length == 0 ? null : token;
    }

    private static ClaimsIdentity Identity(InternalClaims claims, string scheme)
    {
        var list = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, claims.Sub),
            new(ClaimTypes.Name, claims.Sub),
            new(ClaimTypes.Email, claims.Email),
            new(AuthstarClaimTypes.Tenant, claims.Tenant),
            new(AuthstarClaimTypes.Idp, claims.Idp),
            new(AuthstarClaimTypes.IdentityHash, claims.IdentityHash),
            new(AuthstarClaimTypes.EnrichmentStatus, claims.IsDegraded ? "degraded" : "ok"),
        };
        if (claims.AccountId is { } accountId)
        {
            list.Add(new Claim(AuthstarClaimTypes.AccountId, accountId));
        }
        if (claims.ApiKeyId is { } apiKeyId)
        {
            list.Add(new Claim(AuthstarClaimTypes.ApiKeyId, apiKeyId));
        }
        list.AddRange(claims.Roles.Select(role => new Claim(AuthstarClaimTypes.Role, role)));
        list.AddRange(claims.Permissions.Select(permission => new Claim(AuthstarClaimTypes.Permission, permission)));
        return new ClaimsIdentity(list, scheme, ClaimTypes.Name, AuthstarClaimTypes.Role);
    }

    [LoggerMessage(Level = LogLevel.Debug, Message = "token refused {Reason}")]
    private static partial void LogRefused(ILogger logger, string reason);

    [LoggerMessage(Level = LogLevel.Warning, Message = "keys unreadable {Reason}")]
    private static partial void LogKeysUnreadable(ILogger logger, string reason, Exception err);
}
