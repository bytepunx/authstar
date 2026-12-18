defmodule AuthstarClient do
  @moduledoc """
  Verifies authstar's internal JWT, the token portcullis forwards to an upstream.

  The library keeps the contract in `clients/conformance/README.md`: ES256 only, the key
  chosen by `kid`, `exp` enforced with 5 seconds of leeway, and the protected header's
  `tenant` checked against the tenant the caller serves. A degraded token is returned as
  claims, never as an error: the caller decides what a degraded identity may do.

      {:ok, keys} = AuthstarClient.StaticKeys.from_jwks(File.read!("jwks.json"))

      case AuthstarClient.verify_internal_jwt(token, keys, "acme") do
        {:ok, claims} -> AuthstarClient.Claims.email(claims)
        {:error, error} -> AuthstarClient.Error.http_status(error)
      end

  ## Why no JOSE library

  The contract allows one algorithm and forbids choosing it from the token, so the library
  verifies ES256 with OTP's own `:crypto` and `:public_key` rather than a general JOSE
  library such as `jose`, whose algorithm negotiation the contract would have to switch
  off. OTP's crypto is maintained with OTP itself and needs no dependency. The only
  dependency is `jason`, for JSON: the floor, Elixir 1.15, has no JSON module of its own.
  """

  alias AuthstarClient.{Claims, Error, Verifier}

  @doc """
  Verifies portcullis's internal JWT against `keys` and returns its claims.

  `keys` is a key source, a struct whose module implements `AuthstarClient.KeySource`,
  such as `AuthstarClient.StaticKeys`. A token for a tenant other than `expected_tenant`
  is refused as `:wrong_tenant`.

  Options:

    * `:at` - the time to verify at, as Unix seconds or a `DateTime`; the clock by default.
    * `:any_tenant` - when `true`, a token of any tenant is accepted and `expected_tenant`
      is not checked, for a per-tenant key source whose keys already belong to the tenant
      the header names.
  """
  @spec verify_internal_jwt(String.t(), AuthstarClient.KeySource.t(), String.t() | nil, keyword()) ::
          {:ok, Claims.t()} | {:error, Error.t()}
  def verify_internal_jwt(token, keys, expected_tenant, opts \\ []),
    do: Verifier.verify(token, keys, expected_tenant, opts)
end
