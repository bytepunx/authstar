using System.Text.Json.Nodes;
using Xunit;

namespace Authstar.Client.Tests;

public sealed class PerTenantJwksKeySourceTests
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task FetchesEachTenantsJwksFromItsAuthstarHost()
    {
        var acme = new TestKeys("acme-1");
        var globex = new TestKeys("globex-1");
        var handler = new FakeJwksHandler(request => FakeJwksHandler.Json(request.RequestUri!.Host switch
        {
            "authstar.acme.example" => acme.Jwks(),
            "authstar.globex.test" => globex.Jwks(),
            var host => throw new InvalidOperationException($"unexpected host {host}"),
        }));
        var source = new PerTenantJwksKeySource(Domains(("acme", "acme.example"), ("globex", "globex.test")), new HttpClient(handler), new ManualTimeProvider());

        Assert.Equal("acme-1", (await source.GetKeyAsync("acme", "acme-1", Ct)).Kid);
        Assert.Equal("globex-1", (await source.GetKeyAsync("globex", "globex-1", Ct)).Kid);
        var crossed = await Assert.ThrowsAsync<AuthstarJwtException>(() => source.GetKeyAsync("acme", "globex-1", Ct).AsTask());

        Assert.Equal(ErrorReason.UnknownKid, crossed.Reason);
        Assert.Equal(
            [new Uri("https://authstar.acme.example/.well-known/jwks.json"), new Uri("https://authstar.globex.test/.well-known/jwks.json")],
            handler.Urls);
    }

    [Fact]
    public async Task AsksTheResolverOncePerTenant()
    {
        var keys = new TestKeys("k1");
        var handler = new FakeJwksHandler(_ => FakeJwksHandler.Json(keys.Jwks()));
        var asked = 0;
        var source = new PerTenantJwksKeySource(
            (tenant, _) =>
            {
                Interlocked.Increment(ref asked);
                return ValueTask.FromResult<string?>("acme.example");
            },
            new HttpClient(handler),
            new ManualTimeProvider());

        await Task.WhenAll(Enumerable.Range(0, 8).Select(_ => source.GetKeyAsync("acme", "k1", Ct).AsTask()));

        Assert.Equal(1, asked);
        Assert.Equal(1, handler.Requests);
    }

    [Theory]
    [InlineData("acme.evil")]
    [InlineData("acme/evil")]
    [InlineData("Acme")]
    [InlineData("-acme")]
    [InlineData("acme-")]
    [InlineData("acme\n")]
    [InlineData("")]
    public async Task RefusesATenantThatIsNotOneDnsLabelBeforeAnyRequest(string tenant)
    {
        var handler = new FakeJwksHandler(NoRequest);
        var asked = 0;
        var source = new PerTenantJwksKeySource(
            (_, _) =>
            {
                asked++;
                return ValueTask.FromResult<string?>("acme.example");
            },
            new HttpClient(handler),
            new ManualTimeProvider());

        var refused = await Assert.ThrowsAsync<AuthstarJwtException>(() => source.GetKeyAsync(tenant, "k1", Ct).AsTask());

        Assert.Equal(ErrorReason.MissingClaim, refused.Reason);
        Assert.Equal(0, asked);
        Assert.Equal(0, handler.Requests);
    }

    [Fact]
    public async Task ATenantTheResolverDoesNotKnowIsKeyResolutionFailed()
    {
        var handler = new FakeJwksHandler(NoRequest);
        var source = new PerTenantJwksKeySource(Domains(("acme", "acme.example")), new HttpClient(handler), new ManualTimeProvider());

        var refused = await Assert.ThrowsAsync<AuthstarJwtException>(() => source.GetKeyAsync("globex", "k1", Ct).AsTask());

        Assert.Equal(ErrorReason.KeyResolutionFailed, refused.Reason);
        Assert.Equal(0, handler.Requests);
    }

    [Theory]
    [InlineData("evil.example/path")]
    [InlineData("evil.example:8443")]
    [InlineData("localhost")]
    [InlineData("")]
    public async Task ADomainThatIsNotAHostNameIsKeyResolutionFailed(string domain)
    {
        var handler = new FakeJwksHandler(NoRequest);
        var source = new PerTenantJwksKeySource(Domains(("acme", domain)), new HttpClient(handler), new ManualTimeProvider());

        var refused = await Assert.ThrowsAsync<AuthstarJwtException>(() => source.GetKeyAsync("acme", "k1", Ct).AsTask());

        Assert.Equal(ErrorReason.KeyResolutionFailed, refused.Reason);
        Assert.Equal(0, handler.Requests);
    }

    [Fact]
    public async Task AResolverThatFailsIsKeyResolutionFailedAndAskedAgain()
    {
        var keys = new TestKeys("k1");
        var handler = new FakeJwksHandler(_ => FakeJwksHandler.Json(keys.Jwks()));
        var calls = 0;
        var source = new PerTenantJwksKeySource(
            (_, _) => ++calls == 1
                ? ValueTask.FromException<string?>(new InvalidOperationException("tenant store down"))
                : ValueTask.FromResult<string?>("acme.example"),
            new HttpClient(handler),
            new ManualTimeProvider());

        var refused = await Assert.ThrowsAsync<AuthstarJwtException>(() => source.GetKeyAsync("acme", "k1", Ct).AsTask());
        Assert.Equal(ErrorReason.KeyResolutionFailed, refused.Reason);

        Assert.Equal("k1", (await source.GetKeyAsync("acme", "k1", Ct)).Kid);
        Assert.Equal(2, calls);
    }

    [Fact]
    public async Task VerifiesAConformanceTokenWithAnyTenant()
    {
        var conformance = FindConformanceDir();
        var jwks = File.ReadAllText(Path.Combine(conformance, "jwks.json"));
        var vector = JsonNode.Parse(File.ReadAllText(Path.Combine(conformance, "vectors.json")))!["vectors"]!
            .AsArray()
            .Single(v => v!["name"]!.GetValue<string>() == "valid")!;
        var at = DateTimeOffset.FromUnixTimeSeconds(vector["at"]!.GetValue<long>());
        var handler = new FakeJwksHandler(_ => FakeJwksHandler.Json(jwks));
        var verifier = new InternalJwtVerifier(new InternalJwtVerifierOptions
        {
            KeySource = new PerTenantJwksKeySource(Domains(("acme", "acme.example")), new HttpClient(handler), new ManualTimeProvider(at)),
            AnyTenant = true,
            TimeProvider = new FixedTimeProvider(at),
        });

        var claims = await verifier.VerifyAsync(vector["token"]!.GetValue<string>(), Ct);

        Assert.Equal("acme", claims.Tenant);
        Assert.True(JsonNode.DeepEquals(vector["claims"], ConformanceTests.ToContractJson(claims)));
        Assert.Equal(new Uri("https://authstar.acme.example/.well-known/jwks.json"), handler.LastUrl);
    }

    private static HttpResponseMessage NoRequest(HttpRequestMessage request) =>
        throw new InvalidOperationException($"no request is made, but {request.RequestUri} was asked for");

    private static Func<string, CancellationToken, ValueTask<string?>> Domains(params (string Tenant, string Domain)[] domains)
    {
        var byTenant = domains.ToDictionary(d => d.Tenant, d => d.Domain);
        return (tenant, _) => ValueTask.FromResult(byTenant.GetValueOrDefault(tenant));
    }

    private static string FindConformanceDir()
    {
        for (var dir = new DirectoryInfo(AppContext.BaseDirectory); dir is not null; dir = dir.Parent)
        {
            var candidate = Path.Combine(dir.FullName, "conformance");
            if (File.Exists(Path.Combine(candidate, "vectors.json")) && File.Exists(Path.Combine(candidate, "jwks.json")))
            {
                return candidate;
            }
        }
        throw new DirectoryNotFoundException($"no conformance/vectors.json above {AppContext.BaseDirectory}");
    }
}
