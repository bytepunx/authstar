using Microsoft.AspNetCore.Authentication;

namespace Authstar.Client.AspNetCore;

/// <summary>How the authstar scheme finds its keys and which tenant it serves; give exactly one of <see cref="JwksUrl"/>, <see cref="ResolveTenantDomain"/>, and <see cref="KeySource"/>.</summary>
/// <remarks>
/// To give the JWKS fetches a client from <c>IHttpClientFactory</c>, configure the options
/// with it: <c>services.AddOptions&lt;AuthstarAuthenticationOptions&gt;(scheme).Configure&lt;IHttpClientFactory&gt;((o, f) =&gt; o.HttpClient = f.CreateClient("authstar"))</c>.
/// </remarks>
public sealed class AuthstarAuthenticationOptions : AuthenticationSchemeOptions
{
    private readonly object _gate = new();
    private InternalJwtVerifier? _verifier;

    /// <summary>The tenant's JWKS URL, <c>https://&lt;tenant-host&gt;/.well-known/jwks.json</c>, for a service reached at the tenant's host; needs <see cref="ExpectedTenant"/>.</summary>
    public string? JwksUrl { get; set; }

    /// <summary>The tenant this service serves; a token for another is refused as <c>wrong-tenant</c>.</summary>
    public string? ExpectedTenant { get; set; }

    /// <summary>
    /// The per-tenant mode, for a service reached at its own address serving every tenant: answers a
    /// tenant's domain, or null for a tenant the service does not serve. Each tenant's keys are fetched
    /// from <c>https://authstar.&lt;domain&gt;/.well-known/jwks.json</c>, and a token of any tenant the
    /// resolver answers is accepted unless <see cref="ExpectedTenant"/> pins one.
    /// </summary>
    /// <remarks>
    /// It must refuse every tenant the service does not serve: each tenant it answers gets a cache row
    /// and its own fetches for the life of the scheme.
    /// </remarks>
    public Func<string, CancellationToken, ValueTask<string?>>? ResolveTenantDomain { get; set; }

    /// <summary>Any key source, such as a <see cref="StaticKeySource"/>; needs <see cref="ExpectedTenant"/> or <see cref="AnyTenant"/>.</summary>
    public IKeySource? KeySource { get; set; }

    /// <summary>With <see cref="KeySource"/>, accept a token of any tenant, for a source whose keys already belong to the tenant the header names.</summary>
    public bool AnyTenant { get; set; }

    /// <summary>The client the JWKS fetches use; a shared one with a 10-second timeout and no redirects when not given.</summary>
    public HttpClient? HttpClient { get; set; }

    /// <inheritdoc />
    public override void Validate()
    {
        base.Validate();
        var modes = (JwksUrl is null ? 0 : 1) + (ResolveTenantDomain is null ? 0 : 1) + (KeySource is null ? 0 : 1);
        if (modes != 1)
        {
            throw new InvalidOperationException("authstar authentication needs exactly one of JwksUrl, ResolveTenantDomain, and KeySource; set the one that says where the tenant's keys are");
        }
        if (JwksUrl is not null)
        {
            if (string.IsNullOrEmpty(ExpectedTenant))
            {
                throw new InvalidOperationException("authstar authentication with JwksUrl needs ExpectedTenant, the tenant whose host serves that JWKS");
            }
            if (!Uri.TryCreate(JwksUrl, UriKind.Absolute, out var url) || url.Scheme != Uri.UriSchemeHttps)
            {
                throw new InvalidOperationException($"authstar authentication's JwksUrl {JwksUrl} is not an https:// URL; give https://<tenant-host>/.well-known/jwks.json");
            }
        }
        if (KeySource is not null && !AnyTenant && string.IsNullOrEmpty(ExpectedTenant))
        {
            throw new InvalidOperationException("authstar authentication with KeySource needs ExpectedTenant, or AnyTenant for a per-tenant source");
        }
    }

    /// <summary>The verifier these options make, built once so that its key cache outlives each request.</summary>
    internal InternalJwtVerifier Verifier()
    {
        if (_verifier is { } made)
        {
            return made;
        }
        lock (_gate)
        {
            return _verifier ??= Build();
        }
    }

    private InternalJwtVerifier Build()
    {
        var time = TimeProvider ?? TimeProvider.System;
        IKeySource keys;
        bool anyTenant;
        if (JwksUrl is not null)
        {
            keys = new JwksKeySource(JwksUrl, HttpClient, time);
            anyTenant = false;
        }
        else if (ResolveTenantDomain is not null)
        {
            keys = new PerTenantJwksKeySource(ResolveTenantDomain, HttpClient, time);
            anyTenant = string.IsNullOrEmpty(ExpectedTenant);
        }
        else
        {
            keys = KeySource!;
            anyTenant = AnyTenant;
        }
        return new InternalJwtVerifier(new InternalJwtVerifierOptions
        {
            KeySource = keys,
            ExpectedTenant = anyTenant ? null : ExpectedTenant,
            AnyTenant = anyTenant,
            TimeProvider = time,
        });
    }
}
