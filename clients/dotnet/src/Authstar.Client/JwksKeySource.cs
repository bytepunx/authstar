using System.Net.Http.Headers;

namespace Authstar.Client;

/// <summary>
/// The keys of one fixed JWKS URL, such as <c>https://&lt;tenant-host&gt;/.well-known/jwks.json</c>,
/// fetched over HTTPS and cached as clients/conformance says; safe for concurrent use.
/// </summary>
/// <remarks>
/// A key is answered from the cache for <see cref="CacheFor"/> after the fetch that brought it. A
/// <c>kid</c> the cache lacks is fetched for once more, so a key rotation needs no restart, unless
/// the last fetch was within <see cref="RefetchCooldown"/>, so forged <c>kid</c>s cannot make the
/// source fetch on every request. A fetch that fails, or a document that does not parse, is
/// <see cref="ErrorReason.KeyResolutionFailed"/>, never <see cref="ErrorReason.UnknownKid"/>.
/// Concurrent requests that miss the cache share one fetch.
/// </remarks>
public sealed class JwksKeySource : IKeySource
{
    /// <summary>How long a fetched key set is answered from the cache.</summary>
    public static readonly TimeSpan CacheFor = TimeSpan.FromMinutes(10);

    /// <summary>How long after a fetch an unknown <c>kid</c> is answered from the cache rather than fetched for.</summary>
    public static readonly TimeSpan RefetchCooldown = TimeSpan.FromSeconds(30);

    /// <summary>The largest JWKS document the source reads.</summary>
    public const int MaxDocumentBytes = 1 << 20;

    // Shared by every source made without a client of the caller's: one connection pool for
    // the process, a 10-second timeout, and no redirects, so a fetch never leaves the HTTPS
    // URL it was given.
    private static readonly Lazy<HttpClient> DefaultClient = new(() =>
        new HttpClient(new SocketsHttpHandler
        {
            AllowAutoRedirect = false,
            PooledConnectionLifetime = TimeSpan.FromMinutes(10),
        })
        {
            Timeout = TimeSpan.FromSeconds(10),
        });

    private readonly HttpClient _http;
    private readonly TimeProvider _time;
    private readonly SemaphoreSlim _fetchLock = new(1, 1);
    private volatile Snapshot? _snapshot;

    /// <summary>Makes a source of the keys at <paramref name="jwksUrl"/>.</summary>
    /// <param name="jwksUrl">The JWKS URL; it must be <c>https://</c>.</param>
    /// <param name="httpClient">The client to fetch with, such as one from <c>IHttpClientFactory</c>, which the caller owns; when null, a client shared by the process with a 10-second timeout and no redirects.</param>
    /// <param name="timeProvider">The clock the cache and the cooldown run on; the system clock when null.</param>
    /// <exception cref="ArgumentException"><paramref name="jwksUrl"/> is not an absolute <c>https://</c> URL.</exception>
    public JwksKeySource(Uri jwksUrl, HttpClient? httpClient = null, TimeProvider? timeProvider = null)
    {
        ArgumentNullException.ThrowIfNull(jwksUrl);
        if (!jwksUrl.IsAbsoluteUri || jwksUrl.Scheme != Uri.UriSchemeHttps)
        {
            throw new ArgumentException($"the JWKS URL {jwksUrl} is not https://; give the tenant's https://<host>/.well-known/jwks.json", nameof(jwksUrl));
        }
        Url = jwksUrl;
        _http = httpClient ?? DefaultClient.Value;
        _time = timeProvider ?? TimeProvider.System;
    }

    /// <summary>Makes a source of the keys at <paramref name="jwksUrl"/>, as the <see cref="Uri"/> overload does.</summary>
    /// <exception cref="ArgumentException"><paramref name="jwksUrl"/> is not an absolute <c>https://</c> URL.</exception>
    public JwksKeySource(string jwksUrl, HttpClient? httpClient = null, TimeProvider? timeProvider = null)
        : this(ParseUrl(jwksUrl), httpClient, timeProvider)
    {
    }

    /// <summary>The JWKS URL the source fetches.</summary>
    public Uri Url { get; }

    /// <summary>The key whose ID is <paramref name="kid"/>, from the cache or a fetch; the tenant is not consulted.</summary>
    /// <exception cref="AuthstarJwtException">
    /// <see cref="ErrorReason.UnknownKid"/>: no key has that ID, after a fetch or within the cooldown;
    /// <see cref="ErrorReason.KeyResolutionFailed"/>: the keys could not be fetched or read.
    /// </exception>
    public async ValueTask<SigningKey> GetKeyAsync(string tenant, string kid, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(kid);

        var current = _snapshot;
        if (current is not null && Fresh(current) && current.Keys.TryGetValue(kid, out var cached))
        {
            return cached;
        }

        await _fetchLock.WaitAsync(cancellationToken).ConfigureAwait(false);
        try
        {
            // Another request may have fetched while this one waited.
            current = _snapshot;
            if (current is not null && Fresh(current))
            {
                if (current.Keys.TryGetValue(kid, out var key))
                {
                    return key;
                }
                if (_time.GetUtcNow() - current.FetchedAt < RefetchCooldown)
                {
                    throw UnknownKid(kid);
                }
            }

            var keys = await FetchAsync(cancellationToken).ConfigureAwait(false);
            _snapshot = new Snapshot(keys, _time.GetUtcNow());
            return keys.TryGetValue(kid, out var fetched) ? fetched : throw UnknownKid(kid);
        }
        finally
        {
            _fetchLock.Release();
        }
    }

    private bool Fresh(Snapshot snapshot) => _time.GetUtcNow() - snapshot.FetchedAt < CacheFor;

    private async Task<IReadOnlyDictionary<string, SigningKey>> FetchAsync(CancellationToken cancellationToken)
    {
        byte[] body;
        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, Url);
            request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
            using var response = await _http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken).ConfigureAwait(false);
            if (!response.IsSuccessStatusCode)
            {
                throw Failed($"answered {(int)response.StatusCode}");
            }
            if (response.Content.Headers.ContentLength > MaxDocumentBytes)
            {
                throw Failed($"answered a document of {response.Content.Headers.ContentLength} bytes, more than {MaxDocumentBytes}");
            }
            body = await ReadCappedAsync(response.Content, cancellationToken).ConfigureAwait(false);
        }
        catch (AuthstarJwtException)
        {
            throw;
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException or IOException)
        {
            throw new AuthstarJwtException(ErrorReason.KeyResolutionFailed, $"fetching the JWKS at {Url} failed; check the host is reachable over HTTPS", e);
        }

        try
        {
            return JwksDocument.Parse(body);
        }
        catch (AuthstarJwtException e)
        {
            throw new AuthstarJwtException(ErrorReason.KeyResolutionFailed, $"the JWKS at {Url} could not be read; check the URL serves portcullis's /.well-known/jwks.json", e);
        }
    }

    private async Task<byte[]> ReadCappedAsync(HttpContent content, CancellationToken cancellationToken)
    {
        await using var stream = await content.ReadAsStreamAsync(cancellationToken).ConfigureAwait(false);
        using var buffer = new MemoryStream();
        var chunk = new byte[16 * 1024];
        int read;
        while ((read = await stream.ReadAsync(chunk, cancellationToken).ConfigureAwait(false)) > 0)
        {
            if (buffer.Length + read > MaxDocumentBytes)
            {
                throw Failed($"answered a document of more than {MaxDocumentBytes} bytes");
            }
            buffer.Write(chunk, 0, read);
        }
        return buffer.ToArray();
    }

    private AuthstarJwtException Failed(string what) =>
        new(ErrorReason.KeyResolutionFailed, $"the JWKS at {Url} {what}; check the URL serves portcullis's /.well-known/jwks.json");

    private AuthstarJwtException UnknownKid(string kid) =>
        new(ErrorReason.UnknownKid, $"no key at {Url} has kid {kid}; the token may be forged or signed by a key the JWKS no longer serves");

    private static Uri ParseUrl(string jwksUrl)
    {
        ArgumentNullException.ThrowIfNull(jwksUrl);
        return Uri.TryCreate(jwksUrl, UriKind.Absolute, out var url)
            ? url
            : throw new ArgumentException($"the JWKS URL {jwksUrl} is not an absolute URL; give the tenant's https://<host>/.well-known/jwks.json", nameof(jwksUrl));
    }

    private sealed record Snapshot(IReadOnlyDictionary<string, SigningKey> Keys, DateTimeOffset FetchedAt);
}
