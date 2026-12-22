using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;

namespace Authstar.Client.AspNetCore;

/// <summary>The authstar scheme's defaults.</summary>
public static class AuthstarAuthenticationDefaults
{
    /// <summary>The scheme's name when none is given.</summary>
    public const string AuthenticationScheme = "Authstar";
}

/// <summary>Adds the authstar scheme and reads the claims it verified.</summary>
public static class AuthstarAuthenticationExtensions
{
    /// <summary>Adds authentication with the authstar scheme as its default, configured by <paramref name="configure"/>.</summary>
    public static AuthenticationBuilder AddAuthstarAuthentication(this IServiceCollection services, Action<AuthstarAuthenticationOptions> configure)
    {
        ArgumentNullException.ThrowIfNull(services);
        return services.AddAuthentication(AuthstarAuthenticationDefaults.AuthenticationScheme).AddAuthstar(configure);
    }

    /// <summary>Adds the authstar scheme under its default name, configured by <paramref name="configure"/>.</summary>
    public static AuthenticationBuilder AddAuthstar(this AuthenticationBuilder builder, Action<AuthstarAuthenticationOptions> configure) =>
        builder.AddAuthstar(AuthstarAuthenticationDefaults.AuthenticationScheme, configure);

    /// <summary>Adds the authstar scheme under <paramref name="scheme"/>, configured by <paramref name="configure"/>.</summary>
    public static AuthenticationBuilder AddAuthstar(this AuthenticationBuilder builder, string scheme, Action<AuthstarAuthenticationOptions> configure)
    {
        ArgumentNullException.ThrowIfNull(builder);
        ArgumentNullException.ThrowIfNull(scheme);
        ArgumentNullException.ThrowIfNull(configure);
        return builder.AddScheme<AuthstarAuthenticationOptions, AuthstarAuthenticationHandler>(scheme, "authstar", configure);
    }

    /// <summary>The typed claims the authstar scheme verified on this request; null when it verified none.</summary>
    public static InternalClaims? GetAuthstarClaims(this HttpContext context)
    {
        ArgumentNullException.ThrowIfNull(context);
        return context.Features.Get<IAuthstarClaimsFeature>()?.Claims;
    }
}

/// <summary>The typed claims of the internal JWT the authstar scheme verified on a request.</summary>
public interface IAuthstarClaimsFeature
{
    /// <summary>The verified claims.</summary>
    InternalClaims Claims { get; }
}

/// <summary>Why the authstar scheme refused a request's token.</summary>
public interface IAuthstarRefusalFeature
{
    /// <summary>The contract's reason for the refusal.</summary>
    ErrorReason Reason { get; }
}

internal sealed record AuthstarClaimsFeature(InternalClaims Claims) : IAuthstarClaimsFeature;

internal sealed record AuthstarRefusalFeature(ErrorReason Reason) : IAuthstarRefusalFeature;
