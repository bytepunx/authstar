using System.Net;
using System.Net.Http.Headers;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Xunit;

namespace Authstar.Client.AspNetCore.Tests;

public sealed class AuthorizationTests
{
    private const string Tenant = "acme";

    private static readonly TokenMinter Minter = new("kid-authz");

    [Theory]
    [InlineData("/role/member")]
    [InlineData("/mvc/member")]
    public async Task ARoleTheTokenHoldsIsAllowed(string path)
    {
        await using var app = await StartAsync();

        var response = await Get(app, path, Token(roles: ["member"], permissions: []));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Theory]
    [InlineData("/permission/tenant-manage")]
    [InlineData("/mvc/tenant-manage")]
    public async Task APermissionTheTokenHoldsIsAllowed(string path)
    {
        await using var app = await StartAsync();

        var response = await Get(app, path, Token(roles: [], permissions: ["tenant:manage"]));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task AnyOneOfTheNamedRolesIsEnough()
    {
        await using var app = await StartAsync();

        var response = await Get(app, "/role/member-or-owner", Token(roles: ["owner"], permissions: []));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Theory]
    [InlineData("/permission/billing")]
    [InlineData("/mvc/billing-permission")]
    public async Task ARoleNeverSatisfiesAPermissionOfTheSameName(string path)
    {
        await using var app = await StartAsync();

        var response = await Get(app, path, Token(roles: ["billing"], permissions: []));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task APermissionNeverSatisfiesARoleOfTheSameName()
    {
        await using var app = await StartAsync();

        var response = await Get(app, "/role/billing", Token(roles: [], permissions: ["billing"]));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("/role/member")]
    [InlineData("/permission/tenant-manage")]
    [InlineData("/mvc/member")]
    [InlineData("/mvc/tenant-manage")]
    public async Task ADegradedTokenIsRefusedWith403(string path)
    {
        await using var app = await StartAsync();

        var response = await Get(app, path, Token(roles: [], permissions: [], degraded: true));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Theory]
    [InlineData("/role/member")]
    [InlineData("/permission/tenant-manage")]
    [InlineData("/mvc/member")]
    public async Task NoTokenIsChallengedWith401(string path)
    {
        await using var app = await StartAsync();

        var response = await Get(app, path, token: null);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public void ARequirementWithNoValueIsRefused()
    {
        var policy = new AuthorizationPolicyBuilder();

        Assert.Throws<ArgumentException>(() => policy.RequireAuthstarRole());
        Assert.Throws<ArgumentException>(() => policy.RequireAuthstarPermission(""));
    }

    private static string Token(string[] roles, string[] permissions, bool degraded = false)
    {
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var payload = new JsonObject
        {
            ["sub"] = "user@example.com",
            ["idp"] = "dex",
            ["identityHash"] = "hash-1",
            ["enrichmentStatus"] = degraded ? "degraded" : "ok",
            ["organizationMemberships"] = new JsonArray(),
            ["roles"] = new JsonArray(roles.Select(r => (JsonNode?)r).ToArray()),
            ["permissions"] = new JsonArray(permissions.Select(p => (JsonNode?)p).ToArray()),
            ["iat"] = now,
            ["exp"] = now + 60,
        };
        if (!degraded)
        {
            payload["accountId"] = "acct-1";
        }
        return Minter.Token(payload, Tenant);
    }

    private static async Task<WebApplication> StartAsync()
    {
        var builder = WebApplication.CreateSlimBuilder();
        builder.WebHost.UseTestServer();
        builder.Logging.ClearProviders();
        builder.Services.AddAuthstarAuthentication(o =>
        {
            o.KeySource = Minter.Keys;
            o.ExpectedTenant = Tenant;
        });
        builder.Services.AddAuthorizationBuilder()
            .AddAuthstarRolePolicy(AuthzController.MemberPolicy, "member")
            .AddAuthstarPermissionPolicy(AuthzController.TenantManagePolicy, "tenant:manage")
            .AddAuthstarPermissionPolicy(AuthzController.BillingPermissionPolicy, "billing");
        builder.Services.AddControllers().AddApplicationPart(typeof(AuthzController).Assembly);

        var app = builder.Build();
        app.UseAuthentication();
        app.UseAuthorization();
        app.MapGet("/role/member", () => "ok").RequireAuthstarRole("member");
        app.MapGet("/role/member-or-owner", () => "ok").RequireAuthstarRole("member", "owner");
        app.MapGet("/role/billing", () => "ok").RequireAuthstarRole("billing");
        app.MapGet("/permission/tenant-manage", () => "ok").RequireAuthstarPermission("tenant:manage");
        app.MapGet("/permission/billing", () => "ok").RequireAuthstarPermission("billing");
        app.MapControllers();

        await app.StartAsync(TestContext.Current.CancellationToken);
        return app;
    }

    private static async Task<HttpResponseMessage> Get(WebApplication app, string path, string? token)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, path);
        if (token is not null)
        {
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        }
        return await app.GetTestClient().SendAsync(request, TestContext.Current.CancellationToken);
    }
}

/// <summary>An MVC controller whose actions need named authstar policies.</summary>
[ApiController]
[Route("mvc")]
public sealed class AuthzController : ControllerBase
{
    /// <summary>The policy met by the role <c>member</c>.</summary>
    public const string MemberPolicy = "member";

    /// <summary>The policy met by the permission <c>tenant:manage</c>.</summary>
    public const string TenantManagePolicy = "tenant-manage";

    /// <summary>The policy met by the permission <c>billing</c>.</summary>
    public const string BillingPermissionPolicy = "billing-permission";

    /// <summary>Answers ok to a member.</summary>
    [HttpGet("member")]
    [Authorize(Policy = MemberPolicy)]
    public string Member() => "ok";

    /// <summary>Answers ok to a holder of tenant:manage.</summary>
    [HttpGet("tenant-manage")]
    [Authorize(Policy = TenantManagePolicy)]
    public string TenantManage() => "ok";

    /// <summary>Answers ok to a holder of the permission billing.</summary>
    [HttpGet("billing-permission")]
    [Authorize(Policy = BillingPermissionPolicy)]
    public string BillingPermission() => "ok";
}
