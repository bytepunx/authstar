using System.Text.Json.Nodes;
using Xunit;

namespace Authstar.Client.Tests;

/// <summary>Every vector in clients/conformance, verified against its jwks.json at the vector's time.</summary>
public sealed class ConformanceTests
{
    private static readonly string ConformanceDir = FindConformanceDir();

    public static TheoryData<string> VectorNames()
    {
        var data = new TheoryData<string>();
        foreach (var vector in Vectors())
        {
            data.Add(vector["name"]!.GetValue<string>());
        }
        return data;
    }

    [Theory]
    [MemberData(nameof(VectorNames))]
    public async Task Vector(string name)
    {
        var vector = Vectors().Single(v => v["name"]!.GetValue<string>() == name);
        var keys = StaticKeySource.FromJwks(File.ReadAllText(Path.Combine(ConformanceDir, "jwks.json")));
        var verifier = new InternalJwtVerifier(new InternalJwtVerifierOptions
        {
            KeySource = keys,
            ExpectedTenant = vector["tenant"]!.GetValue<string>(),
            TimeProvider = new FixedTimeProvider(DateTimeOffset.FromUnixTimeSeconds(vector["at"]!.GetValue<long>())),
        });
        var token = vector["token"]!.GetValue<string>();

        if (vector["reason"] is { } reason)
        {
            var refused = await Assert.ThrowsAsync<AuthstarJwtException>(() => verifier.VerifyAsync(token, TestContext.Current.CancellationToken).AsTask());
            Assert.Equal(reason.GetValue<string>(), refused.Code);
        }
        else
        {
            var claims = await verifier.VerifyAsync(token, TestContext.Current.CancellationToken);
            var want = vector["claims"]!;
            var got = ToContractJson(claims);
            Assert.True(JsonNode.DeepEquals(want, got), $"claims differ:\nwant {want.ToJsonString()}\ngot  {got.ToJsonString()}");
        }
    }

    [Fact]
    public void EveryVectorHasExactlyOneOfClaimsAndReason()
    {
        Assert.NotEmpty(Vectors());
        foreach (var vector in Vectors())
        {
            Assert.True(vector["claims"] is null ^ vector["reason"] is null, vector["name"]!.GetValue<string>());
        }
    }

    /// <summary>The claims as JSON with portcullis's names: an absent optional value is null, an absent list [].</summary>
    internal static JsonObject ToContractJson(InternalClaims c) => new()
    {
        ["sub"] = c.Sub,
        ["idp"] = c.Idp,
        ["identityHash"] = c.IdentityHash,
        ["tenant"] = c.Tenant,
        ["enrichmentStatus"] = c.EnrichmentStatus == EnrichmentStatus.Ok ? "ok" : "degraded",
        ["accountId"] = c.AccountId,
        ["organizationMemberships"] = new JsonArray(c.OrganizationMemberships
            .Select(m => (JsonNode)new JsonObject
            {
                ["organizationId"] = m.OrganizationId,
                ["roles"] = new JsonArray(m.Roles.Select(r => (JsonNode)JsonValue.Create(r)).ToArray()),
            })
            .ToArray()),
        ["roles"] = new JsonArray(c.Roles.Select(r => (JsonNode)JsonValue.Create(r)).ToArray()),
        ["permissions"] = new JsonArray(c.Permissions.Select(p => (JsonNode)JsonValue.Create(p)).ToArray()),
        ["usage"] = c.Usage is { } usage ? JsonNode.Parse(usage.GetRawText()) : null,
        ["isNewAccount"] = c.IsNewAccount,
        ["apiKeyId"] = c.ApiKeyId,
        ["iat"] = c.Iat,
        ["exp"] = c.Exp,
    };

    private static List<JsonNode> Vectors() =>
        [.. JsonNode.Parse(File.ReadAllText(Path.Combine(ConformanceDir, "vectors.json")))!["vectors"]!.AsArray().Select(v => v!)];

    /// <summary>clients/conformance, found by walking up from the test binary, which runs under bin/.</summary>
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
        throw new DirectoryNotFoundException($"no conformance/vectors.json above {AppContext.BaseDirectory}; run the tests from the repository's clients/dotnet");
    }
}

/// <summary>A clock stopped at one instant.</summary>
internal sealed class FixedTimeProvider(DateTimeOffset now) : TimeProvider
{
    public override DateTimeOffset GetUtcNow() => now;
}
