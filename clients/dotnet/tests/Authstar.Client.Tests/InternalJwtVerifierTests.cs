using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Nodes;
using Xunit;

namespace Authstar.Client.Tests;

public sealed class InternalJwtVerifierTests
{
    private const string Tenant = "acme";
    private const long Now = 1_767_225_600;

    private static readonly TestSigner Signer = new("kid-1");

    [Fact]
    public async Task AValidTokenReturnsItsClaimsWithRolesAndPermissionsApart()
    {
        var claims = await Verify(Signer.Token(Payload()));

        Assert.Equal("admin@example.com", claims.Sub);
        Assert.Equal(claims.Sub, claims.Email);
        Assert.Equal(Tenant, claims.Tenant);
        Assert.Equal(EnrichmentStatus.Ok, claims.EnrichmentStatus);
        Assert.False(claims.IsDegraded);
        Assert.Equal("acct-1", claims.AccountId);
        Assert.Equal(new[] { "member" }, claims.Roles);
        Assert.Equal(new[] { "tenant:manage" }, claims.Permissions);
        Assert.Empty(claims.OrganizationMemberships);
        Assert.Null(claims.Usage);
        Assert.Null(claims.IsNewAccount);
        Assert.Null(claims.ApiKeyId);
        Assert.Equal(Now - 10, claims.Iat);
        Assert.Equal(Now + 50, claims.Exp);
    }

    [Fact]
    public async Task ADegradedTokenReturnsClaimsAndThrowsNothing()
    {
        var payload = Payload();
        payload["enrichmentStatus"] = "degraded";
        payload.Remove("accountId");
        payload["roles"] = new JsonArray();
        payload["permissions"] = new JsonArray();

        var claims = await Verify(Signer.Token(payload));

        Assert.True(claims.IsDegraded);
        Assert.Equal(EnrichmentStatus.Degraded, claims.EnrichmentStatus);
        Assert.Null(claims.AccountId);
        Assert.Empty(claims.Roles);
        Assert.Empty(claims.Permissions);
        Assert.Equal("admin@example.com", claims.Email);
    }

    [Fact]
    public async Task TheClaimsListsCannotBeChanged()
    {
        var claims = await Verify(Signer.Token(Payload()));

        Assert.Throws<NotSupportedException>(() => ((IList<string>)claims.Roles).Add("admin"));
        Assert.Throws<NotSupportedException>(() => ((IList<string>)claims.Permissions).Add("tenant:manage"));
    }

    [Fact]
    public async Task OrganizationMembershipsUsageAndOptionalClaimsAreRead()
    {
        var payload = Payload();
        payload["organizationMemberships"] = new JsonArray(
            new JsonObject { ["organizationId"] = "org-1", ["roles"] = new JsonArray("manager") });
        payload["usage"] = new JsonObject { ["seats"] = 3 };
        payload["isNewAccount"] = true;
        payload["apiKeyId"] = "key-1";

        var claims = await Verify(Signer.Token(payload));

        var membership = Assert.Single(claims.OrganizationMemberships);
        Assert.Equal("org-1", membership.OrganizationId);
        Assert.Equal(new[] { "manager" }, membership.Roles);
        Assert.Equal(3, claims.Usage!.Value.GetProperty("seats").GetInt32());
        Assert.True(claims.IsNewAccount);
        Assert.Equal("key-1", claims.ApiKeyId);
    }

    [Fact]
    public async Task ATokenIsAcceptedUpToFiveSecondsPastExpAndRefusedAfter()
    {
        var payload = Payload();
        payload["exp"] = Now - 5;
        await Verify(Signer.Token(payload));

        payload["exp"] = Now - 6;
        await AssertRefused(ErrorReason.Expired, Signer.Token(payload));
    }

    [Fact]
    public async Task ATokenForAnotherTenantIsWrongTenant()
    {
        await AssertRefused(ErrorReason.WrongTenant, Signer.Token(Payload(), tenant: "globex"));
    }

    [Fact]
    public async Task AnyTenantAcceptsATokenOfAnyTenant()
    {
        var verifier = new InternalJwtVerifier(new InternalJwtVerifierOptions
        {
            KeySource = Signer.Keys,
            AnyTenant = true,
            TimeProvider = new FixedTimeProvider(DateTimeOffset.FromUnixTimeSeconds(Now)),
        });

        var claims = await verifier.VerifyAsync(Signer.Token(Payload(), tenant: "globex"), TestContext.Current.CancellationToken);

        Assert.Equal("globex", claims.Tenant);
    }

    [Fact]
    public void AVerifierNeedsAnExpectedTenantUnlessAnyTenant()
    {
        Assert.Throws<ArgumentException>(() => new InternalJwtVerifier(new InternalJwtVerifierOptions { KeySource = Signer.Keys }));
        Assert.Throws<ArgumentException>(() => new InternalJwtVerifier(new InternalJwtVerifierOptions { KeySource = Signer.Keys, ExpectedTenant = "" }));
    }

    [Theory]
    [InlineData("HS256")]
    [InlineData("none")]
    [InlineData("RS256")]
    public async Task AnAlgorithmOtherThanEs256IsRefusedBeforeAnyKeyIsLookedUp(string alg)
    {
        var keys = new CountingKeySource(Signer.Keys);

        await AssertRefused(ErrorReason.WrongAlgorithm, Signer.Token(Payload(), alg: alg), keys);

        Assert.Equal(0, keys.Calls);
    }

    [Fact]
    public async Task AHeaderWithNoTenantOrAnEmptyOneIsMissingClaim()
    {
        await AssertRefused(ErrorReason.MissingClaim, Signer.Token(Payload(), tenant: null));
        await AssertRefused(ErrorReason.MissingClaim, Signer.Token(Payload(), tenant: ""));
    }

    [Fact]
    public async Task AKidNoKeyHasIsUnknownKid()
    {
        await AssertRefused(ErrorReason.UnknownKid, new TestSigner("kid-2").Token(Payload()));
        await AssertRefused(ErrorReason.UnknownKid, Signer.Token(Payload(), kid: null));
    }

    [Fact]
    public async Task ASignatureByAnotherKeyUnderTheSameKidIsSignatureInvalid()
    {
        await AssertRefused(ErrorReason.SignatureInvalid, new TestSigner("kid-1").Token(Payload()));
    }

    [Fact]
    public async Task ASignatureOfTheWrongLengthIsSignatureInvalid()
    {
        var token = Signer.Token(Payload());
        var shortened = token[..token.LastIndexOf('.')] + "." + Encode(new byte[63]);

        await AssertRefused(ErrorReason.SignatureInvalid, shortened);
    }

    [Fact]
    public async Task AKeySourceThatFailsIsKeyResolutionFailedKeepingTheCause()
    {
        var cause = new HttpRequestException("connection refused");

        var refused = await AssertRefused(ErrorReason.KeyResolutionFailed, Signer.Token(Payload()), new FailingKeySource(cause));

        Assert.Same(cause, refused.InnerException);
        Assert.Equal(503, refused.HttpStatus);
    }

    [Fact]
    public async Task AKeySourcesOwnRefusalIsPassedOn()
    {
        var refusal = new AuthstarJwtException(ErrorReason.KeyResolutionFailed, "JWKS unreachable");

        var refused = await AssertRefused(ErrorReason.KeyResolutionFailed, Signer.Token(Payload()), new FailingKeySource(refusal));

        Assert.Same(refusal, refused);
    }

    [Theory]
    [InlineData("sub")]
    [InlineData("idp")]
    [InlineData("identityHash")]
    [InlineData("enrichmentStatus")]
    [InlineData("exp")]
    public async Task ARequiredClaimMissingIsMissingClaim(string claim)
    {
        var payload = Payload();
        payload.Remove(claim);

        await AssertRefused(ErrorReason.MissingClaim, Signer.Token(payload));
    }

    [Theory]
    [InlineData("enrichmentStatus", "\"bogus\"")]
    [InlineData("exp", "\"soon\"")]
    [InlineData("exp", "1.5")]
    [InlineData("sub", "42")]
    [InlineData("roles", "\"member\"")]
    [InlineData("permissions", "[1]")]
    [InlineData("accountId", "7")]
    [InlineData("isNewAccount", "\"yes\"")]
    [InlineData("organizationMemberships", "[{\"roles\":[]}]")]
    public async Task AClaimOfTheWrongTypeIsMissingClaim(string claim, string json)
    {
        var payload = Payload();
        payload[claim] = JsonNode.Parse(json);

        await AssertRefused(ErrorReason.MissingClaim, Signer.Token(payload));
    }

    [Theory]
    [InlineData("a.b")]
    [InlineData("a.b.c.d")]
    [InlineData("")]
    public async Task ATokenWithoutThreeSegmentsIsMalformed(string token)
    {
        await AssertRefused(ErrorReason.Malformed, token);
    }

    [Fact]
    public async Task APayloadThatIsNotJsonOrASignatureThatIsNotBase64UrlIsMalformed()
    {
        var parts = Signer.Token(Payload()).Split('.');

        await AssertRefused(ErrorReason.Malformed, $"{parts[0]}.{Encode(Encoding.UTF8.GetBytes("not json"))}.{parts[2]}");
        await AssertRefused(ErrorReason.Malformed, $"{parts[0]}.{Encode(Encoding.UTF8.GetBytes("[1]"))}.{parts[2]}");
        await AssertRefused(ErrorReason.Malformed, $"{parts[0]}.{parts[1]}.!!");
    }

    [Theory]
    [InlineData(ErrorReason.Malformed, "malformed", 401)]
    [InlineData(ErrorReason.Expired, "expired", 401)]
    [InlineData(ErrorReason.SignatureInvalid, "signature-invalid", 401)]
    [InlineData(ErrorReason.UnknownKid, "unknown-kid", 401)]
    [InlineData(ErrorReason.WrongAlgorithm, "wrong-algorithm", 401)]
    [InlineData(ErrorReason.WrongTenant, "wrong-tenant", 401)]
    [InlineData(ErrorReason.MissingClaim, "missing-claim", 401)]
    [InlineData(ErrorReason.KeyResolutionFailed, "key-resolution-failed", 503)]
    public void EachReasonHasTheContractsCodeAndItsHttpStatus(ErrorReason reason, string code, int status)
    {
        Assert.Equal(code, reason.ToCode());
        Assert.Equal(status, reason.ToHttpStatus());
        var refused = new AuthstarJwtException(reason, "test");
        Assert.Equal(code, refused.Code);
        Assert.Contains(code, refused.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void AJwksDocumentKeepsItsP256KeysAndLeavesOthersOut()
    {
        var json = $$"""
            {"keys": [
              {{Signer.Jwk}},
              {"kty": "RSA", "kid": "rsa-1", "n": "AQAB", "e": "AQAB"},
              {"kty": "EC", "crv": "P-384", "kid": "p384-1", "x": "AA", "y": "AA"}
            ]}
            """;

        var keys = JwksDocument.Parse(json);

        Assert.Equal(new[] { "kid-1" }, keys.Keys);
    }

    [Theory]
    [InlineData("not json")]
    [InlineData("{}")]
    [InlineData("{\"keys\": {}}")]
    [InlineData("{\"keys\": [{\"kty\": \"EC\", \"crv\": \"P-256\", \"kid\": \"k\", \"x\": \"AAAA\", \"y\": \"AAAA\"}]}")]
    [InlineData("{\"keys\": [{\"kty\": \"EC\", \"crv\": \"P-256\", \"x\": \"AAAA\", \"y\": \"AAAA\"}]}")]
    [InlineData("{\"keys\": [{\"kty\": \"EC\", \"crv\": \"P-256\", \"kid\": \"k\", \"x\": \"++==\", \"y\": \"AAAA\"}]}")]
    public void AJwksDocumentThatDoesNotParseIsKeyResolutionFailed(string json)
    {
        var refused = Assert.Throws<AuthstarJwtException>(() => JwksDocument.Parse(json));

        Assert.Equal(ErrorReason.KeyResolutionFailed, refused.Reason);
    }

    [Fact]
    public void AStaticKeySourceRefusesTwoKeysWithOneKid()
    {
        Assert.Throws<ArgumentException>(() => new StaticKeySource([Signer.Key, new TestSigner("kid-1").Key]));
    }

    private static JsonObject Payload() => new()
    {
        ["sub"] = "admin@example.com",
        ["idp"] = "dex",
        ["identityHash"] = "3f2b9c1e7a",
        ["enrichmentStatus"] = "ok",
        ["accountId"] = "acct-1",
        ["roles"] = new JsonArray("member"),
        ["permissions"] = new JsonArray("tenant:manage"),
        ["iat"] = Now - 10,
        ["exp"] = Now + 50,
    };

    private static ValueTask<InternalClaims> Verify(string token, IKeySource? keys = null) =>
        new InternalJwtVerifier(new InternalJwtVerifierOptions
        {
            KeySource = keys ?? Signer.Keys,
            ExpectedTenant = Tenant,
            TimeProvider = new FixedTimeProvider(DateTimeOffset.FromUnixTimeSeconds(Now)),
        }).VerifyAsync(token, TestContext.Current.CancellationToken);

    private static async Task<AuthstarJwtException> AssertRefused(ErrorReason reason, string token, IKeySource? keys = null)
    {
        var refused = await Assert.ThrowsAsync<AuthstarJwtException>(() => Verify(token, keys).AsTask());
        Assert.Equal(reason, refused.Reason);
        return refused;
    }

    internal static string Encode(byte[] bytes) => System.Buffers.Text.Base64Url.EncodeToString(bytes);

    private sealed class CountingKeySource(IKeySource inner) : IKeySource
    {
        public int Calls { get; private set; }

        public ValueTask<SigningKey> GetKeyAsync(string tenant, string kid, CancellationToken cancellationToken = default)
        {
            Calls++;
            return inner.GetKeyAsync(tenant, kid, cancellationToken);
        }
    }

    private sealed class FailingKeySource(Exception error) : IKeySource
    {
        public ValueTask<SigningKey> GetKeyAsync(string tenant, string kid, CancellationToken cancellationToken = default) =>
            ValueTask.FromException<SigningKey>(error);
    }
}

/// <summary>A P-256 key that mints ES256 tokens the way portcullis does, for tests.</summary>
internal sealed class TestSigner
{
    private readonly ECDsa _ecdsa = ECDsa.Create(ECCurve.NamedCurves.nistP256);

    public TestSigner(string kid)
    {
        Kid = kid;
        var q = _ecdsa.ExportParameters(includePrivateParameters: false).Q;
        Key = new SigningKey(kid, q.X, q.Y);
        Keys = new StaticKeySource([Key]);
        Jwk = new JsonObject
        {
            ["kty"] = "EC",
            ["crv"] = "P-256",
            ["alg"] = "ES256",
            ["kid"] = kid,
            ["x"] = InternalJwtVerifierTests.Encode(q.X!),
            ["y"] = InternalJwtVerifierTests.Encode(q.Y!),
        }.ToJsonString();
    }

    public string Kid { get; }

    public SigningKey Key { get; }

    public StaticKeySource Keys { get; }

    public string Jwk { get; }

    /// <summary>A token of <paramref name="payload"/>; a null tenant or kid leaves it out of the header.</summary>
    public string Token(JsonObject payload, string? tenant = "acme", string alg = "ES256", string? kid = "")
    {
        var header = new JsonObject { ["typ"] = "JWT", ["alg"] = alg };
        if (kid is not null)
        {
            header["kid"] = kid.Length == 0 ? Kid : kid;
        }
        if (tenant is not null)
        {
            header["tenant"] = tenant;
        }
        var signingInput = InternalJwtVerifierTests.Encode(Encoding.UTF8.GetBytes(header.ToJsonString()))
            + "." + InternalJwtVerifierTests.Encode(Encoding.UTF8.GetBytes(payload.ToJsonString()));
        var signature = _ecdsa.SignData(Encoding.ASCII.GetBytes(signingInput), HashAlgorithmName.SHA256, DSASignatureFormat.IeeeP1363FixedFieldConcatenation);
        return signingInput + "." + InternalJwtVerifierTests.Encode(signature);
    }
}
