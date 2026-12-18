defmodule AuthstarClient.Test.Tokens do
  @moduledoc false
  # Signs internal JWTs with a key made for the test run, for the middleware tests.

  alias AuthstarClient.StaticKeys

  @kid "test-key"

  @doc "Returns a fresh signing key and the static key source that verifies it."
  def keys do
    {pub, priv} = :crypto.generate_key(:ecdh, :secp256r1)
    %{priv: priv, keys: StaticKeys.new(%{@kid => pub})}
  end

  @doc "Returns a token for `tenant`, with `overrides` merged into the payload."
  def token(priv, opts \\ []) do
    tenant = Keyword.get(opts, :tenant, "acme")
    now = Keyword.get(opts, :now, System.os_time(:second))

    payload =
      Map.merge(
        %{
          "sub" => "admin@example.com",
          "idp" => "dex",
          "identityHash" => "3f2b9c1e7a",
          "enrichmentStatus" => "ok",
          "accountId" => "acct-1",
          "roles" => ["member"],
          "permissions" => ["tenant:manage"],
          "iat" => now - 10,
          "exp" => now + 50
        },
        Keyword.get(opts, :payload, %{})
      )

    sign(priv, %{"typ" => "JWT", "alg" => "ES256", "kid" => @kid, "tenant" => tenant}, payload)
  end

  @doc "Returns a degraded token for `tenant`."
  def degraded(priv, opts \\ []),
    do: token(priv, Keyword.put(opts, :payload, %{"enrichmentStatus" => "degraded"}))

  @doc "Returns a token past its `exp` and the leeway."
  def expired(priv, opts \\ []) do
    now = System.os_time(:second)
    token(priv, Keyword.put(opts, :payload, %{"iat" => now - 120, "exp" => now - 60}))
  end

  defp b64(data), do: Base.url_encode64(data, padding: false)

  defp sign(priv, header, payload) do
    input = b64(Jason.encode!(header)) <> "." <> b64(Jason.encode!(payload))
    der = :crypto.sign(:ecdsa, :sha256, input, [priv, :secp256r1])
    {:"ECDSA-Sig-Value", r, s} = :public_key.der_decode(:"ECDSA-Sig-Value", der)
    input <> "." <> b64(<<r::unsigned-big-256, s::unsigned-big-256>>)
  end
end
