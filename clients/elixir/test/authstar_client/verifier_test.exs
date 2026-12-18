defmodule AuthstarClient.VerifierTest do
  @moduledoc false
  use ExUnit.Case, async: true

  alias AuthstarClient.{Claims, Error, StaticKeys}
  alias AuthstarClient.Claims.OrganizationMembership

  @now 1_767_225_600
  @kid "test-key"

  # A key source that answers whatever it was made with, for the errors a fetching source gives.
  defmodule FixedSource do
    @moduledoc false
    @behaviour AuthstarClient.KeySource
    defstruct [:answer]
    @impl true
    def key(%__MODULE__{answer: answer}, _tenant, _kid), do: answer
  end

  setup_all do
    {pub, priv} = :crypto.generate_key(:ecdh, :secp256r1)
    {other_pub, _} = :crypto.generate_key(:ecdh, :secp256r1)
    %{priv: priv, keys: StaticKeys.new(%{@kid => pub, "other" => other_pub})}
  end

  defp header(overrides \\ %{}),
    do:
      Map.merge(%{"typ" => "JWT", "alg" => "ES256", "kid" => @kid, "tenant" => "acme"}, overrides)

  defp payload(overrides \\ %{}) do
    Map.merge(
      %{
        "sub" => "admin@example.com",
        "idp" => "dex",
        "identityHash" => "3f2b9c1e7a",
        "enrichmentStatus" => "ok",
        "accountId" => "acct-1",
        "roles" => ["member"],
        "permissions" => ["tenant:manage"],
        "iat" => @now - 10,
        "exp" => @now + 50
      },
      overrides
    )
  end

  defp b64(data), do: Base.url_encode64(data, padding: false)

  defp drop(map, key), do: Map.delete(map, key)

  defp sign(priv, header, payload) do
    input = b64(Jason.encode!(header)) <> "." <> b64(Jason.encode!(payload))
    der = :crypto.sign(:ecdsa, :sha256, input, [priv, :secp256r1])
    {:"ECDSA-Sig-Value", r, s} = :public_key.der_decode(:"ECDSA-Sig-Value", der)
    input <> "." <> b64(<<r::unsigned-big-256, s::unsigned-big-256>>)
  end

  defp verify(ctx, token, opts \\ []),
    do:
      AuthstarClient.verify_internal_jwt(
        token,
        ctx.keys,
        "acme",
        Keyword.put_new(opts, :at, @now)
      )

  defp reason({:error, %Error{reason: reason}}), do: reason

  describe "a token that verifies" do
    test "returns its claims, roles and permissions apart", ctx do
      assert {:ok, %Claims{} = c} = verify(ctx, sign(ctx.priv, header(), payload()))
      assert c.tenant == "acme"
      assert c.enrichment_status == :ok
      assert c.roles == ["member"]
      assert c.permissions == ["tenant:manage"]
      assert c.account_id == "acct-1"
      assert c.organization_memberships == []
      assert Claims.email(c) == "admin@example.com"
      refute Claims.degraded?(c)
    end

    test "a degraded token returns {:ok, claims} with empty lists", ctx do
      p =
        payload(%{"enrichmentStatus" => "degraded"})
        |> drop("accountId")
        |> drop("roles")
        |> drop("permissions")

      assert {:ok, c} = verify(ctx, sign(ctx.priv, header(), p))
      assert c.enrichment_status == :degraded
      assert Claims.degraded?(c)
      assert c.account_id == nil
      assert c.roles == []
      assert c.permissions == []
      assert c.usage == nil
    end

    test "reads memberships, usage, isNewAccount, and apiKeyId", ctx do
      p =
        payload(%{
          "organizationMemberships" => [
            %{"organizationId" => "org-1", "roles" => ["owner"]},
            %{"organizationId" => "org-2"}
          ],
          "usage" => %{"calls" => 3},
          "isNewAccount" => true,
          "apiKeyId" => "key-1"
        })

      assert {:ok, c} = verify(ctx, sign(ctx.priv, header(), p))

      assert c.organization_memberships == [
               %OrganizationMembership{organization_id: "org-1", roles: ["owner"]},
               %OrganizationMembership{organization_id: "org-2", roles: []}
             ]

      assert c.usage == %{"calls" => 3}
      assert c.is_new_account == true
      assert c.api_key_id == "key-1"
    end

    test "verifies at a DateTime", ctx do
      at = DateTime.from_unix!(@now)
      assert {:ok, _} = verify(ctx, sign(ctx.priv, header(), payload()), at: at)
    end

    test "any_tenant accepts another tenant's token", ctx do
      token = sign(ctx.priv, header(%{"tenant" => "other"}), payload())
      assert reason(verify(ctx, token)) == :wrong_tenant
      assert {:ok, %Claims{tenant: "other"}} = verify(ctx, token, any_tenant: true)
    end
  end

  describe "exp" do
    test "is accepted up to 5 seconds past it", ctx do
      token = sign(ctx.priv, header(), payload(%{"exp" => @now - 5}))
      assert {:ok, _} = verify(ctx, token)
    end

    test "is refused more than 5 seconds past it", ctx do
      token = sign(ctx.priv, header(), payload(%{"exp" => @now - 6}))
      assert reason(verify(ctx, token)) == :expired
    end

    test "is checked against the clock by default", ctx do
      token = sign(ctx.priv, header(), payload())
      assert reason(AuthstarClient.verify_internal_jwt(token, ctx.keys, "acme")) == :expired
    end
  end

  describe "the header" do
    test "alg other than ES256 is wrong_algorithm", ctx do
      for alg <- ["HS256", "none", "RS256", nil] do
        h = if alg, do: header(%{"alg" => alg}), else: drop(header(), "alg")
        assert reason(verify(ctx, sign(ctx.priv, h, payload()))) == :wrong_algorithm
      end
    end

    test "a missing, empty, or non-string tenant is missing_claim", ctx do
      for h <- [drop(header(), "tenant"), header(%{"tenant" => ""}), header(%{"tenant" => 7})] do
        assert reason(verify(ctx, sign(ctx.priv, h, payload()))) == :missing_claim
      end
    end

    test "a kid no key has is unknown_kid", ctx do
      assert reason(verify(ctx, sign(ctx.priv, header(%{"kid" => "nope"}), payload()))) ==
               :unknown_kid

      assert reason(verify(ctx, sign(ctx.priv, drop(header(), "kid"), payload()))) == :unknown_kid
      assert reason(verify(ctx, sign(ctx.priv, header(%{"kid" => 1}), payload()))) == :unknown_kid
    end
  end

  describe "the signature" do
    test "under another key's kid is signature_invalid", ctx do
      token = sign(ctx.priv, header(%{"kid" => "other"}), payload())
      assert reason(verify(ctx, token)) == :signature_invalid
    end

    test "over a changed payload is signature_invalid", ctx do
      [h, _p, s] = ctx.priv |> sign(header(), payload()) |> String.split(".")
      forged = Enum.join([h, b64(Jason.encode!(payload(%{"roles" => ["admin"]}))), s], ".")
      assert reason(verify(ctx, forged)) == :signature_invalid
    end

    test "of the wrong length is signature_invalid", ctx do
      [h, p, _s] = ctx.priv |> sign(header(), payload()) |> String.split(".")
      assert reason(verify(ctx, Enum.join([h, p, b64("short")], "."))) == :signature_invalid
    end
  end

  describe "the claims" do
    test "a missing required claim is missing_claim", ctx do
      for name <- ["sub", "idp", "identityHash", "enrichmentStatus", "exp"] do
        token = sign(ctx.priv, header(), drop(payload(), name))
        assert reason(verify(ctx, token)) == :missing_claim, name
      end
    end

    test "a claim of the wrong type is missing_claim", ctx do
      for {name, value} <- [
            {"sub", 1},
            {"exp", "soon"},
            {"exp", 1.5},
            {"enrichmentStatus", "partial"},
            {"accountId", 1},
            {"roles", "member"},
            {"permissions", [1]},
            {"organizationMemberships", [%{"roles" => []}]},
            {"organizationMemberships", [%{"organizationId" => "o", "roles" => "x"}]},
            {"isNewAccount", "yes"},
            {"apiKeyId", false},
            {"iat", "then"}
          ] do
        token = sign(ctx.priv, header(), payload(%{name => value}))
        assert reason(verify(ctx, token)) == :missing_claim, "#{name}: #{inspect(value)}"
      end
    end
  end

  describe "a token that cannot be parsed" do
    test "is malformed", ctx do
      [h, p, s] = ctx.priv |> sign(header(), payload()) |> String.split(".")

      for token <- [
            "",
            "a.b",
            Enum.join([h, p, s, s], "."),
            Enum.join(["!!!", p, s], "."),
            Enum.join([b64("not json"), p, s], "."),
            Enum.join([b64("[1]"), p, s], "."),
            Enum.join([h, b64("{"), s], "."),
            Enum.join([h, p, "***"], "."),
            Enum.join([h <> "=", p, s], ".")
          ] do
        assert reason(verify(ctx, token)) == :malformed, token
      end
    end
  end

  describe "a key source's refusal" do
    test "is returned as it is", ctx do
      token = sign(ctx.priv, header(), payload())
      refusal = {:error, Error.new(:key_resolution_failed, "fetch failed")}
      keys = %FixedSource{answer: refusal}
      assert AuthstarClient.verify_internal_jwt(token, keys, "acme", at: @now) == refusal
    end

    test "that is not an Error is key_resolution_failed", ctx do
      token = sign(ctx.priv, header(), payload())
      keys = %FixedSource{answer: {:error, :timeout}}

      assert reason(AuthstarClient.verify_internal_jwt(token, keys, "acme", at: @now)) ==
               :key_resolution_failed
    end
  end

  describe "AuthstarClient.Error" do
    test "spells each reason as the contract does and gives its HTTP status" do
      assert Error.code(:signature_invalid) == "signature-invalid"
      assert Error.code(Error.new(:key_resolution_failed)) == "key-resolution-failed"
      assert Error.http_status(:key_resolution_failed) == 503

      for reason <- Error.reasons() -- [:key_resolution_failed] do
        assert Error.http_status(reason) == 401
      end

      assert Exception.message(Error.new(:expired, "at 5")) == "authstar: expired: at 5"
      assert Exception.message(Error.new(:expired)) == "authstar: expired"
    end
  end

  describe "StaticKeys" do
    @jwks Path.expand("../../../conformance/jwks.json", __DIR__)

    test "reads the conformance JWKS's two keys" do
      assert {:ok, %StaticKeys{keys: keys}} = StaticKeys.from_jwks(File.read!(@jwks))
      assert map_size(keys) == 2
    end

    test "leaves out entries of another key type or curve" do
      doc = %{"keys" => [%{"kty" => "RSA", "kid" => "r"}, %{"kty" => "EC", "crv" => "P-384"}]}
      assert {:ok, %StaticKeys{keys: keys}} = StaticKeys.from_jwks(doc)
      assert keys == %{}
    end

    test "refuses a document that does not parse, has no keys, or a point off the curve" do
      [first | _] = File.read!(@jwks) |> Jason.decode!() |> Map.fetch!("keys")
      off_curve = Map.put(first, "y", first["x"])
      short = Map.put(first, "x", b64("short"))

      for doc <- [
            "not json",
            %{},
            %{"keys" => "x"},
            %{"keys" => [off_curve]},
            %{"keys" => [short]},
            %{"keys" => [Map.delete(first, "x")]}
          ] do
        assert {:error, %Error{reason: :key_resolution_failed}} = StaticKeys.from_jwks(doc)
      end

      assert_raise Error, fn -> StaticKeys.from_jwks!("not json") end
    end

    test "answers unknown_kid for a kid it lacks" do
      keys = StaticKeys.from_jwks!(File.read!(@jwks))
      assert {:error, %Error{reason: :unknown_kid}} = StaticKeys.key(keys, "acme", "nope")
    end
  end
end
