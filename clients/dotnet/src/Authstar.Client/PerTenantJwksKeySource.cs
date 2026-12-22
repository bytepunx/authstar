using System.Collections.Concurrent;
using System.Text.RegularExpressions;

namespace Authstar.Client;

/// <summary>
/// The keys of whichever tenant a token's header names, for a service reached at its own address
/// and serving every tenant, such as tower, keep, or herald; safe for concurrent use.
/// </summary>
/// <remarks>
/// <para>
/// It reads the token's unverified header <c>tenant</c> only to choose which tenant's keys to try,
/// as <c>kid</c> chooses the key. A tenant that is not one DNS label is refused as
/// <see cref="ErrorReason.MissingClaim"/> before anything else, so a crafted header cannot steer
/// the URL or the resolver. The resolver the caller gives answers the tenant's domain, once per
/// tenant, and the keys are fetched from <c>https://authstar.&lt;domain&gt;/.well-known/jwks.json</c>
/// through a <see cref="JwksKeySource"/> kept for that tenant, with its cache and cooldown.
/// </para>
/// <para>
/// The resolver must refuse, by answering null, every tenant the service does not serve. Each
/// tenant it answers gets a cache row and its own fetches, kept for the life of the source, so a
/// resolver that answers any label, such as one built on a wildcard domain, lets forged headers
/// add a row and an outbound fetch per label.
/// </para>
/// <para>
/// The keys already belong to the tenant the header names, so verify with
/// <see cref="InternalJwtVerifierOptions.AnyTenant"/> set, and read the verified tenant from the
/// claims.
/// </para>
/// </remarks>
public sealed partial class PerTenantJwksKeySource : IKeySource
{
    private readonly Func<string, CancellationToken, ValueTask<string?>> _resolveDomain;
    private readonly HttpClient? _http;
    private readonly TimeProvider? _time;
    private readonly ConcurrentDictionary<string, Lazy<Task<JwksKeySource?>>> _tenants = new(StringComparer.Ordinal);

    /// <summary>Makes a source that asks <paramref name="resolveDomain"/> for each tenant's domain.</summary>
    /// <param name="resolveDomain">Answers a tenant's registered domain, such as <c>acme.example</c>, or null for a tenant the service does not serve.</param>
    /// <param name="httpClient">The client each tenant's <see cref="JwksKeySource"/> fetches with, which the caller owns; when null, the one <see cref="JwksKeySource"/> shares.</param>
    /// <param name="timeProvider">The clock the caches and cooldowns run on; the system clock when null.</param>
    public PerTenantJwksKeySource(
        Func<string, CancellationToken, ValueTask<string?>> resolveDomain,
        HttpClient? httpClient = null,
        TimeProvider? timeProvider = null)
    {
        ArgumentNullException.ThrowIfNull(resolveDomain);
        _resolveDomain = resolveDomain;
        _http = httpClient;
        _time = timeProvider;
    }

    /// <summary>The key whose ID is <paramref name="kid"/> in <paramref name="tenant"/>'s key set.</summary>
    /// <exception cref="AuthstarJwtException">
    /// <see cref="ErrorReason.MissingClaim"/>: the tenant is not one DNS label;
    /// <see cref="ErrorReason.KeyResolutionFailed"/>: the resolver does not know the tenant, answered
    /// a domain that is not a host name, failed, or the keys could not be fetched;
    /// <see cref="ErrorReason.UnknownKid"/>: no key of the tenant has that ID.
    /// </exception>
    public async ValueTask<SigningKey> GetKeyAsync(string tenant, string kid, CancellationToken cancellationToken = default)
    {
        if (tenant is null || !TenantLabel().IsMatch(tenant))
        {
            throw new AuthstarJwtException(ErrorReason.MissingClaim, "the header's tenant is not one DNS label (lower-case letters, digits, and inner hyphens), so no URL is built from it");
        }

        var lazy = _tenants.GetOrAdd(tenant, t => new Lazy<Task<JwksKeySource?>>(() => ResolveAsync(t)));
        JwksKeySource? source;
        try
        {
            source = await lazy.Value.WaitAsync(cancellationToken).ConfigureAwait(false);
        }
        catch (Exception) when (!cancellationToken.IsCancellationRequested)
        {
            // A resolver that failed is asked again on the next request rather than cached.
            _tenants.TryRemove(new KeyValuePair<string, Lazy<Task<JwksKeySource?>>>(tenant, lazy));
            throw;
        }

        if (source is null)
        {
            // An unknown tenant is not cached, so a forged label adds no row.
            _tenants.TryRemove(new KeyValuePair<string, Lazy<Task<JwksKeySource?>>>(tenant, lazy));
            throw new AuthstarJwtException(ErrorReason.KeyResolutionFailed, $"the domain resolver does not know tenant {tenant}; register its domain with the resolver if this service serves it");
        }
        return await source.GetKeyAsync(tenant, kid, cancellationToken).ConfigureAwait(false);
    }

    private async Task<JwksKeySource?> ResolveAsync(string tenant)
    {
        string? domain;
        try
        {
            // The resolution is shared by every request for the tenant, so no one caller's
            // cancellation stops it.
            domain = await _resolveDomain(tenant, CancellationToken.None).ConfigureAwait(false);
        }
        catch (Exception e)
        {
            throw new AuthstarJwtException(ErrorReason.KeyResolutionFailed, $"the domain resolver failed for tenant {tenant}; the token may be fine, retry once the resolver answers", e);
        }
        if (domain is null)
        {
            return null;
        }
        domain = domain.Trim().TrimEnd('.').ToLowerInvariant();
        if (Uri.CheckHostName(domain) != UriHostNameType.Dns || !domain.Contains('.'))
        {
            throw new AuthstarJwtException(ErrorReason.KeyResolutionFailed, $"the domain resolver answered \"{domain}\" for tenant {tenant}, which is not a host name; answer the tenant's registered domain, such as acme.example");
        }
        return new JwksKeySource(new Uri($"https://authstar.{domain}/.well-known/jwks.json"), _http, _time);
    }

    [GeneratedRegex(@"^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\z", RegexOptions.CultureInvariant)]
    private static partial Regex TenantLabel();
}
