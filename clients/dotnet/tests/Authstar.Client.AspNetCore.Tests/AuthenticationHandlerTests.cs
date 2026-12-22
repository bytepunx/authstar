using System.Net;
using System.Net.Http.Headers;
using System.Net.WebSockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Xunit;

namespace Authstar.Client.AspNetCore.Tests;

public sealed class AuthenticationHandlerTests
{
    private const string Tenant = "acme";

    private static readonly TokenMinter Minter = new("kid-1");

    [Fact]
    public async Task AValidTokenReachesTheHandlerWithRolesAndPermissionsAsDistinctClaims()
    {
        await using var app = await StartAsync(Minter.Keys);
        var response = await Get(app, Minter.Token(Payload()));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var me = JsonDocument.Parse(await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken));
        var root = me.RootElement;
        Assert.Equal("admin@example.com", root.GetProperty("name").GetString());
        Assert.Equal("admin@example.com", root.GetProperty("email").GetString());
        Assert.Equal(Tenant, root.GetProperty("tenant").GetString());
        Assert.Equal("ok", root.GetProperty("enrichmentStatus").GetString());
        Assert.Equal(["member"], Strings(root.GetProperty("roles")));
        Assert.Equal(["tenant:manage"], Strings(root.GetProperty("permissions")));
        Assert.True(root.GetProperty("isInRoleMember").GetBoolean());
        Assert.False(root.GetProperty("isInRolePermission").GetBoolean());
        Assert.Equal("acct-1", root.GetProperty("typedAccountId").GetString());
    }

    [Fact]
    public async Task ADegradedTokenReachesTheHandlerWithNoRolesOrPermissions()
    {
        var payload = Payload();
        payload["enrichmentStatus"] = "degraded";
        payload.Remove("accountId");
        payload["roles"] = new JsonArray();
        payload["permissions"] = new JsonArray();
        await using var app = await StartAsync(Minter.Keys);

        var response = await Get(app, Minter.Token(payload));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var me = JsonDocument.Parse(await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken));
        var root = me.RootElement;
        Assert.Equal("degraded", root.GetProperty("enrichmentStatus").GetString());
        Assert.Empty(Strings(root.GetProperty("roles")));
        Assert.Empty(Strings(root.GetProperty("permissions")));
        Assert.True(root.GetProperty("typedDegraded").GetBoolean());
    }

    [Fact]
    public async Task AnExpiredTokenIsRefusedWith401AndInvalidToken()
    {
        var payload = Payload();
        payload["exp"] = DateTimeOffset.UtcNow.ToUnixTimeSeconds() - 60;
        await using var app = await StartAsync(Minter.Keys);

        var response = await Get(app, Minter.Token(payload));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("Bearer error=\"invalid_token\"", Challenge(response));
    }

    [Fact]
    public async Task ATokenForAnotherTenantIsRefusedWith401AndInvalidToken()
    {
        await using var app = await StartAsync(Minter.Keys);

        var response = await Get(app, Minter.Token(Payload(), tenant: "other"));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("Bearer error=\"invalid_token\"", Challenge(response));
    }

    [Fact]
    public async Task AMissingTokenIsChallengedWith401AndBearer()
    {
        await using var app = await StartAsync(Minter.Keys);

        var response = await Get(app, token: null);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("Bearer", Challenge(response));
    }

    [Fact]
    public async Task AnotherAuthorizationSchemeIsTreatedAsNoToken()
    {
        await using var app = await StartAsync(Minter.Keys);
        using var request = new HttpRequestMessage(HttpMethod.Get, "/me");
        request.Headers.Authorization = new AuthenticationHeaderValue("Basic", "dXNlcjpwYXNz");

        var response = await app.GetTestClient().SendAsync(request, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("Bearer", Challenge(response));
    }

    [Fact]
    public async Task TheBearerSchemeIsReadInAnyCase()
    {
        await using var app = await StartAsync(Minter.Keys);
        using var request = new HttpRequestMessage(HttpMethod.Get, "/me");
        request.Headers.TryAddWithoutValidation("Authorization", "bearer " + Minter.Token(Payload()));

        var response = await app.GetTestClient().SendAsync(request, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task KeysThatCannotBeReadAnswer503()
    {
        await using var app = await StartAsync(new FailingKeySource());

        var response = await Get(app, Minter.Token(Payload()));

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.False(response.Headers.Contains("WWW-Authenticate"));
    }

    [Fact]
    public async Task AWebSocketUpgradeWithAValidTokenIsVerifiedAndAccepted()
    {
        await using var app = await StartAsync(Minter.Keys);
        var client = app.GetTestServer().CreateWebSocketClient();
        var token = Minter.Token(Payload());
        client.ConfigureRequest = request => request.Headers.Authorization = "Bearer " + token;

        using var socket = await client.ConnectAsync(new Uri("ws://localhost/ws"), TestContext.Current.CancellationToken);
        var buffer = new byte[256];
        var received = await socket.ReceiveAsync(buffer, TestContext.Current.CancellationToken);

        Assert.Equal("admin@example.com", Encoding.UTF8.GetString(buffer, 0, received.Count));
    }

    [Fact]
    public async Task AWebSocketUpgradeWithNoTokenIsRefused()
    {
        await using var app = await StartAsync(Minter.Keys);
        var client = app.GetTestServer().CreateWebSocketClient();

        var e = await Assert.ThrowsAnyAsync<Exception>(() => client.ConnectAsync(new Uri("ws://localhost/ws"), TestContext.Current.CancellationToken));

        Assert.Contains("401", e.Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task AWebSocketUpgradeWithAnExpiredTokenIsRefused()
    {
        var payload = Payload();
        payload["exp"] = DateTimeOffset.UtcNow.ToUnixTimeSeconds() - 60;
        var token = Minter.Token(payload);
        await using var app = await StartAsync(Minter.Keys);
        var client = app.GetTestServer().CreateWebSocketClient();
        client.ConfigureRequest = request => request.Headers.Authorization = "Bearer " + token;

        var e = await Assert.ThrowsAnyAsync<Exception>(() => client.ConnectAsync(new Uri("ws://localhost/ws"), TestContext.Current.CancellationToken));

        Assert.Contains("401", e.Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task OptionsWithNoKeySourceAreRefusedWithAnActionableMessage()
    {
        await using var app = await StartAsync(configure: o => o.ExpectedTenant = Tenant);

        var e = await Assert.ThrowsAsync<InvalidOperationException>(() => Get(app, Minter.Token(Payload())));

        Assert.Contains("exactly one of JwksUrl, ResolveTenantDomain, and KeySource", e.Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task AJwksUrlThatIsNotHttpsIsRefused()
    {
        await using var app = await StartAsync(configure: o =>
        {
            o.JwksUrl = "http://acme.example.com/.well-known/jwks.json";
            o.ExpectedTenant = Tenant;
        });

        var e = await Assert.ThrowsAsync<InvalidOperationException>(() => Get(app, Minter.Token(Payload())));

        Assert.Contains("https://", e.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void TheBearerTokenIsReadFromTheHeader()
    {
        Assert.Equal("abc", AuthstarAuthenticationHandler.BearerToken("Bearer abc"));
        Assert.Equal("abc", AuthstarAuthenticationHandler.BearerToken("BEARER  abc "));
        Assert.Null(AuthstarAuthenticationHandler.BearerToken("Bearer "));
        Assert.Null(AuthstarAuthenticationHandler.BearerToken("Bearer"));
        Assert.Null(AuthstarAuthenticationHandler.BearerToken(""));
        Assert.Null(AuthstarAuthenticationHandler.BearerToken("Basic abc"));
    }

    private static JsonObject Payload()
    {
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        return new JsonObject
        {
            ["sub"] = "admin@example.com",
            ["idp"] = "dex",
            ["identityHash"] = "hash-1",
            ["enrichmentStatus"] = "ok",
            ["accountId"] = "acct-1",
            ["organizationMemberships"] = new JsonArray(),
            ["roles"] = new JsonArray("member"),
            ["permissions"] = new JsonArray("tenant:manage"),
            ["iat"] = now,
            ["exp"] = now + 60,
        };
    }

    private static async Task<WebApplication> StartAsync(IKeySource? keys = null, Action<AuthstarAuthenticationOptions>? configure = null)
    {
        var builder = WebApplication.CreateSlimBuilder();
        builder.WebHost.UseTestServer();
        builder.Logging.ClearProviders();
        builder.Services.AddAuthorization();
        builder.Services.AddAuthstarAuthentication(configure ?? (o =>
        {
            o.KeySource = keys;
            o.ExpectedTenant = Tenant;
        }));

        var app = builder.Build();
        app.UseWebSockets();
        app.UseAuthentication();
        app.UseAuthorization();
        app.MapGet("/me", (HttpContext context) =>
        {
            var user = context.User;
            var typed = context.GetAuthstarClaims();
            return Results.Json(new Dictionary<string, object?>
            {
                ["name"] = user.Identity?.Name,
                ["email"] = user.FindFirst(System.Security.Claims.ClaimTypes.Email)?.Value,
                ["tenant"] = user.FindFirst(AuthstarClaimTypes.Tenant)?.Value,
                ["enrichmentStatus"] = user.FindFirst(AuthstarClaimTypes.EnrichmentStatus)?.Value,
                ["roles"] = user.FindAll(AuthstarClaimTypes.Role).Select(c => c.Value).ToArray(),
                ["permissions"] = user.FindAll(AuthstarClaimTypes.Permission).Select(c => c.Value).ToArray(),
                ["isInRoleMember"] = user.IsInRole("member"),
                ["isInRolePermission"] = user.IsInRole("tenant:manage"),
                ["typedAccountId"] = typed?.AccountId,
                ["typedDegraded"] = typed?.IsDegraded,
            });
        }).RequireAuthorization();
        app.Map("/ws", async context =>
        {
            if (!context.WebSockets.IsWebSocketRequest)
            {
                context.Response.StatusCode = StatusCodes.Status400BadRequest;
                return;
            }
            using var socket = await context.WebSockets.AcceptWebSocketAsync();
            var name = Encoding.UTF8.GetBytes(context.User.Identity?.Name ?? "");
            await socket.SendAsync(name, WebSocketMessageType.Text, endOfMessage: true, context.RequestAborted);
            await socket.CloseAsync(WebSocketCloseStatus.NormalClosure, "done", context.RequestAborted);
        }).RequireAuthorization();

        await app.StartAsync(TestContext.Current.CancellationToken);
        return app;
    }

    private static async Task<HttpResponseMessage> Get(WebApplication app, string? token)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "/me");
        if (token is not null)
        {
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        }
        return await app.GetTestClient().SendAsync(request, TestContext.Current.CancellationToken);
    }

    private static string Challenge(HttpResponseMessage response) =>
        string.Join(", ", response.Headers.WwwAuthenticate.Select(h => h.ToString()));

    private static string[] Strings(JsonElement array) =>
        array.EnumerateArray().Select(e => e.GetString()!).ToArray();

    private sealed class FailingKeySource : IKeySource
    {
        public ValueTask<SigningKey> GetKeyAsync(string tenant, string kid, CancellationToken cancellationToken = default) =>
            ValueTask.FromException<SigningKey>(new HttpRequestException("connection refused"));
    }
}

/// <summary>Mints ES256 internal JWTs with a fresh P-256 key, and holds that key as a static key source.</summary>
internal sealed class TokenMinter
{
    private readonly ECDsa _ecdsa = ECDsa.Create(ECCurve.NamedCurves.nistP256);

    public TokenMinter(string kid)
    {
        Kid = kid;
        var q = _ecdsa.ExportParameters(includePrivateParameters: false).Q;
        Keys = new StaticKeySource([new SigningKey(kid, q.X, q.Y)]);
    }

    public string Kid { get; }

    public StaticKeySource Keys { get; }

    public string Token(JsonObject payload, string tenant = "acme")
    {
        var header = new JsonObject { ["typ"] = "JWT", ["alg"] = "ES256", ["kid"] = Kid, ["tenant"] = tenant };
        var signingInput = Encode(Encoding.UTF8.GetBytes(header.ToJsonString()))
            + "." + Encode(Encoding.UTF8.GetBytes(payload.ToJsonString()));
        var signature = _ecdsa.SignData(Encoding.ASCII.GetBytes(signingInput), HashAlgorithmName.SHA256, DSASignatureFormat.IeeeP1363FixedFieldConcatenation);
        return signingInput + "." + Encode(signature);
    }

    private static string Encode(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
