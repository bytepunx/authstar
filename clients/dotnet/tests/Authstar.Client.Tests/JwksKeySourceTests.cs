using System.Net;
using System.Security.Cryptography;
using System.Text.Json.Nodes;
using Xunit;

namespace Authstar.Client.Tests;

public sealed class JwksKeySourceTests
{
    private const string Url = "https://acme.example/.well-known/jwks.json";
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public void RefusesAUrlThatIsNotHttps()
    {
        Assert.Throws<ArgumentException>(() => new JwksKeySource("http://acme.example/.well-known/jwks.json"));
        Assert.Throws<ArgumentException>(() => new JwksKeySource("/.well-known/jwks.json"));
    }

    [Fact]
    public async Task AnswersFromTheCacheWithinTenMinutes()
    {
        var keys = new TestKeys("k1");
        var handler = new FakeJwksHandler(_ => FakeJwksHandler.Json(keys.Jwks()));
        var clock = new ManualTimeProvider();
        var source = new JwksKeySource(Url, new HttpClient(handler), clock);

        Assert.Equal("k1", (await source.GetKeyAsync("acme", "k1", Ct)).Kid);
        clock.Advance(TimeSpan.FromMinutes(9));
        Assert.Equal("k1", (await source.GetKeyAsync("acme", "k1", Ct)).Kid);

        Assert.Equal(1, handler.Requests);
        Assert.Equal(new Uri(Url), handler.LastUrl);
    }

    [Fact]
    public async Task FetchesAgainOnceTenMinutesHavePassed()
    {
        var keys = new TestKeys("k1");
        var handler = new FakeJwksHandler(_ => FakeJwksHandler.Json(keys.Jwks()));
        var clock = new ManualTimeProvider();
        var source = new JwksKeySource(Url, new HttpClient(handler), clock);

        await source.GetKeyAsync("acme", "k1", Ct);
        clock.Advance(TimeSpan.FromMinutes(10) + TimeSpan.FromSeconds(1));
        await source.GetKeyAsync("acme", "k1", Ct);

        Assert.Equal(2, handler.Requests);
    }

    [Fact]
    public async Task PicksUpARotatedKeyOnANewKidAfterTheCooldown()
    {
        var keys = new TestKeys("k1");
        var handler = new FakeJwksHandler(_ => FakeJwksHandler.Json(keys.Jwks()));
        var clock = new ManualTimeProvider();
        var source = new JwksKeySource(Url, new HttpClient(handler), clock);

        await source.GetKeyAsync("acme", "k1", Ct);
        keys.Add("k2");
        clock.Advance(TimeSpan.FromSeconds(31));

        Assert.Equal("k2", (await source.GetKeyAsync("acme", "k2", Ct)).Kid);
        Assert.Equal(2, handler.Requests);
    }

    [Fact]
    public async Task AnswersAnUnknownKidFromTheCacheWithinTheCooldown()
    {
        var keys = new TestKeys("k1");
        var handler = new FakeJwksHandler(_ => FakeJwksHandler.Json(keys.Jwks()));
        var clock = new ManualTimeProvider();
        var source = new JwksKeySource(Url, new HttpClient(handler), clock);

        await source.GetKeyAsync("acme", "k1", Ct);
        clock.Advance(TimeSpan.FromSeconds(10));
        var refused = await Assert.ThrowsAsync<AuthstarJwtException>(() => source.GetKeyAsync("acme", "forged", Ct).AsTask());

        Assert.Equal(ErrorReason.UnknownKid, refused.Reason);
        Assert.Equal(1, handler.Requests);
    }

    [Fact]
    public async Task AnUnknownKidAfterAFetchIsUnknownKid()
    {
        var keys = new TestKeys("k1");
        var handler = new FakeJwksHandler(_ => FakeJwksHandler.Json(keys.Jwks()));
        var source = new JwksKeySource(Url, new HttpClient(handler), new ManualTimeProvider());

        var refused = await Assert.ThrowsAsync<AuthstarJwtException>(() => source.GetKeyAsync("acme", "nope", Ct).AsTask());

        Assert.Equal(ErrorReason.UnknownKid, refused.Reason);
        Assert.Equal(1, handler.Requests);
    }

    [Theory]
    [InlineData(HttpStatusCode.InternalServerError)]
    [InlineData(HttpStatusCode.NotFound)]
    [InlineData(HttpStatusCode.Found)]
    public async Task AFailedFetchIsKeyResolutionFailed(HttpStatusCode status)
    {
        var handler = new FakeJwksHandler(_ => new HttpResponseMessage(status));
        var source = new JwksKeySource(Url, new HttpClient(handler), new ManualTimeProvider());

        var refused = await Assert.ThrowsAsync<AuthstarJwtException>(() => source.GetKeyAsync("acme", "k1", Ct).AsTask());

        Assert.Equal(ErrorReason.KeyResolutionFailed, refused.Reason);
    }

    [Fact]
    public async Task AnUnreachableHostIsKeyResolutionFailed()
    {
        Func<HttpRequestMessage, HttpResponseMessage> refuse = _ => throw new HttpRequestException("connection refused");
        var handler = new FakeJwksHandler(refuse);
        var source = new JwksKeySource(Url, new HttpClient(handler), new ManualTimeProvider());

        var refused = await Assert.ThrowsAsync<AuthstarJwtException>(() => source.GetKeyAsync("acme", "k1", Ct).AsTask());

        Assert.Equal(ErrorReason.KeyResolutionFailed, refused.Reason);
        Assert.IsType<HttpRequestException>(refused.InnerException);
    }

    [Theory]
    [InlineData("not json")]
    [InlineData("{\"nokeys\":[]}")]
    public async Task ADocumentThatDoesNotParseIsKeyResolutionFailed(string body)
    {
        var handler = new FakeJwksHandler(_ => FakeJwksHandler.Json(body));
        var source = new JwksKeySource(Url, new HttpClient(handler), new ManualTimeProvider());

        var refused = await Assert.ThrowsAsync<AuthstarJwtException>(() => source.GetKeyAsync("acme", "k1", Ct).AsTask());

        Assert.Equal(ErrorReason.KeyResolutionFailed, refused.Reason);
    }

    [Fact]
    public async Task ADocumentOverOneMebibyteIsKeyResolutionFailed()
    {
        var body = "{\"keys\":[],\"pad\":\"" + new string('a', JwksKeySource.MaxDocumentBytes) + "\"}";
        var handler = new FakeJwksHandler(_ => FakeJwksHandler.Json(body));
        var source = new JwksKeySource(Url, new HttpClient(handler), new ManualTimeProvider());

        var refused = await Assert.ThrowsAsync<AuthstarJwtException>(() => source.GetKeyAsync("acme", "k1", Ct).AsTask());

        Assert.Equal(ErrorReason.KeyResolutionFailed, refused.Reason);
    }

    [Fact]
    public async Task ConcurrentMissesShareOneFetch()
    {
        var keys = new TestKeys("k1");
        var gate = new TaskCompletionSource();
        var handler = new FakeJwksHandler(async _ =>
        {
            await gate.Task;
            return FakeJwksHandler.Json(keys.Jwks());
        });
        var source = new JwksKeySource(Url, new HttpClient(handler), new ManualTimeProvider());

        var lookups = Enumerable.Range(0, 8).Select(_ => source.GetKeyAsync("acme", "k1", Ct).AsTask()).ToArray();
        gate.SetResult();
        await Task.WhenAll(lookups);

        Assert.Equal(1, handler.Requests);
    }
}

/// <summary>P-256 key pairs, named by kid, and the JWKS document of their public halves.</summary>
internal sealed class TestKeys
{
    private readonly List<(string Kid, ECDsa Key)> _keys = [];

    public TestKeys(params string[] kids)
    {
        foreach (var kid in kids)
        {
            Add(kid);
        }
    }

    public void Add(string kid) => _keys.Add((kid, ECDsa.Create(ECCurve.NamedCurves.nistP256)));

    public string Jwks()
    {
        var keys = new JsonArray();
        foreach (var (kid, key) in _keys)
        {
            var p = key.ExportParameters(false);
            keys.Add(new JsonObject
            {
                ["kty"] = "EC",
                ["crv"] = "P-256",
                ["alg"] = "ES256",
                ["use"] = "sig",
                ["kid"] = kid,
                ["x"] = System.Buffers.Text.Base64Url.EncodeToString(p.Q.X),
                ["y"] = System.Buffers.Text.Base64Url.EncodeToString(p.Q.Y),
            });
        }
        return new JsonObject { ["keys"] = keys }.ToJsonString();
    }
}

/// <summary>An HTTP handler that answers every request with what its function gives, counting requests.</summary>
internal sealed class FakeJwksHandler : HttpMessageHandler
{
    private readonly Func<HttpRequestMessage, Task<HttpResponseMessage>> _answer;
    private int _requests;

    public FakeJwksHandler(Func<HttpRequestMessage, HttpResponseMessage> answer)
        : this(request => Task.FromResult(answer(request)))
    {
    }

    public FakeJwksHandler(Func<HttpRequestMessage, Task<HttpResponseMessage>> answer) => _answer = answer;

    public int Requests => Volatile.Read(ref _requests);

    public List<Uri> Urls { get; } = [];

    public Uri? LastUrl
    {
        get
        {
            lock (Urls)
            {
                return Urls.LastOrDefault();
            }
        }
    }

    public static HttpResponseMessage Json(string body) => new(HttpStatusCode.OK)
    {
        Content = new StringContent(body, System.Text.Encoding.UTF8, "application/json"),
    };

    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        Interlocked.Increment(ref _requests);
        lock (Urls)
        {
            Urls.Add(request.RequestUri!);
        }
        return _answer(request);
    }
}

/// <summary>A clock that moves only when a test advances it.</summary>
internal sealed class ManualTimeProvider : TimeProvider
{
    private DateTimeOffset _now = DateTimeOffset.FromUnixTimeSeconds(1_767_225_600);

    public ManualTimeProvider()
    {
    }

    public ManualTimeProvider(DateTimeOffset now) => _now = now;

    public override DateTimeOffset GetUtcNow() => _now;

    public void Advance(TimeSpan by) => _now += by;
}
