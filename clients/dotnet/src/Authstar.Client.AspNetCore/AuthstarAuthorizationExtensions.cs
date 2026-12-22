using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Builder;

namespace Authstar.Client.AspNetCore;

/// <summary>Authorization requirements on authstar roles and permissions, for policies and minimal API endpoints.</summary>
/// <remarks>
/// A role requirement reads only <see cref="AuthstarClaimTypes.Role"/> and a permission
/// requirement only <see cref="AuthstarClaimTypes.Permission"/>, so a role never satisfies a
/// permission check nor the reverse, even when the two share a name. Each requirement is met
/// by any one of the values it names, as <c>RequireClaim</c> is, and needs an authenticated
/// user: no token answers 401, a token without the role or permission answers 403. A degraded
/// token has no roles or permissions by design, so it meets neither and answers 403.
/// </remarks>
public static class AuthstarAuthorizationExtensions
{
    /// <summary>Requires an authenticated user holding any one of <paramref name="roles"/> as an authstar role.</summary>
    public static AuthorizationPolicyBuilder RequireAuthstarRole(this AuthorizationPolicyBuilder policy, params string[] roles) =>
        Require(policy, AuthstarClaimTypes.Role, roles, nameof(roles));

    /// <summary>Requires an authenticated user holding any one of <paramref name="permissions"/> as an authstar permission.</summary>
    public static AuthorizationPolicyBuilder RequireAuthstarPermission(this AuthorizationPolicyBuilder policy, params string[] permissions) =>
        Require(policy, AuthstarClaimTypes.Permission, permissions, nameof(permissions));

    /// <summary>Requires, on an endpoint, an authenticated user holding any one of <paramref name="roles"/> as an authstar role.</summary>
    public static TBuilder RequireAuthstarRole<TBuilder>(this TBuilder builder, params string[] roles)
        where TBuilder : IEndpointConventionBuilder
    {
        ArgumentNullException.ThrowIfNull(builder);
        Check(roles, nameof(roles));
        return builder.RequireAuthorization(policy => policy.RequireAuthstarRole(roles));
    }

    /// <summary>Requires, on an endpoint, an authenticated user holding any one of <paramref name="permissions"/> as an authstar permission.</summary>
    public static TBuilder RequireAuthstarPermission<TBuilder>(this TBuilder builder, params string[] permissions)
        where TBuilder : IEndpointConventionBuilder
    {
        ArgumentNullException.ThrowIfNull(builder);
        Check(permissions, nameof(permissions));
        return builder.RequireAuthorization(policy => policy.RequireAuthstarPermission(permissions));
    }

    /// <summary>Adds the named policy <paramref name="name"/>, met by any one of <paramref name="roles"/> as an authstar role, for <c>[Authorize(Policy = ...)]</c>.</summary>
    public static AuthorizationBuilder AddAuthstarRolePolicy(this AuthorizationBuilder builder, string name, params string[] roles)
    {
        ArgumentNullException.ThrowIfNull(builder);
        ArgumentException.ThrowIfNullOrEmpty(name);
        Check(roles, nameof(roles));
        return builder.AddPolicy(name, policy => policy.RequireAuthstarRole(roles));
    }

    /// <summary>Adds the named policy <paramref name="name"/>, met by any one of <paramref name="permissions"/> as an authstar permission, for <c>[Authorize(Policy = ...)]</c>.</summary>
    public static AuthorizationBuilder AddAuthstarPermissionPolicy(this AuthorizationBuilder builder, string name, params string[] permissions)
    {
        ArgumentNullException.ThrowIfNull(builder);
        ArgumentException.ThrowIfNullOrEmpty(name);
        Check(permissions, nameof(permissions));
        return builder.AddPolicy(name, policy => policy.RequireAuthstarPermission(permissions));
    }

    private static AuthorizationPolicyBuilder Require(AuthorizationPolicyBuilder policy, string claimType, string[] values, string name)
    {
        ArgumentNullException.ThrowIfNull(policy);
        Check(values, name);
        return policy.RequireAuthenticatedUser().RequireClaim(claimType, values);
    }

    private static void Check(string[] values, string name)
    {
        ArgumentNullException.ThrowIfNull(values, name);
        if (values.Length == 0 || values.Any(string.IsNullOrEmpty))
        {
            throw new ArgumentException("give at least one value, and no empty one", name);
        }
    }
}
