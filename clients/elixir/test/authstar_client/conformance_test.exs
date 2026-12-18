defmodule AuthstarClient.ConformanceTest do
  @moduledoc false
  use ExUnit.Case, async: true

  alias AuthstarClient.{Claims, Error, StaticKeys}

  # The vectors live beside every client, in clients/conformance, so a change there runs
  # this test too.
  @dir Path.expand("../../../conformance", __DIR__)
  @jwks Path.join(@dir, "jwks.json")
  @vectors Path.join(@dir, "vectors.json")
  @external_resource @jwks
  @external_resource @vectors

  @keys @jwks |> File.read!() |> StaticKeys.from_jwks!()

  for vector <- @vectors |> File.read!() |> Jason.decode!() |> Map.fetch!("vectors") do
    @vector vector
    test "vector #{vector["name"]}" do
      v = @vector
      result = AuthstarClient.verify_internal_jwt(v["token"], @keys, v["tenant"], at: v["at"])

      case v do
        %{"claims" => want} ->
          assert {:ok, %Claims{} = claims} = result
          assert to_contract(claims) == want

        %{"reason" => want} ->
          assert {:error, %Error{} = error} = result
          assert Error.code(error) == want
      end
    end
  end

  test "the vectors file holds vectors" do
    assert @vectors |> File.read!() |> Jason.decode!() |> Map.fetch!("vectors") != []
  end

  # to_contract converts claims to portcullis's names, an absent value as nil.
  defp to_contract(%Claims{} = c) do
    %{
      "sub" => c.sub,
      "idp" => c.idp,
      "identityHash" => c.identity_hash,
      "tenant" => c.tenant,
      "enrichmentStatus" => Atom.to_string(c.enrichment_status),
      "accountId" => c.account_id,
      "organizationMemberships" =>
        Enum.map(c.organization_memberships, fn m ->
          %{"organizationId" => m.organization_id, "roles" => m.roles}
        end),
      "roles" => c.roles,
      "permissions" => c.permissions,
      "usage" => c.usage,
      "isNewAccount" => c.is_new_account,
      "apiKeyId" => c.api_key_id,
      "iat" => c.iat,
      "exp" => c.exp
    }
  end
end
