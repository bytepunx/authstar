defmodule AuthstarClient.KeySource do
  @moduledoc """
  A source of the ES256 public keys a token's `kid` names.

  A key source is a struct whose module implements this behaviour; the verifier calls
  `c:key/3` on the struct it is given. `tenant` is the token's unverified header `tenant`,
  given so that a per-tenant source can choose which tenant's keys to look in; a source of
  one key set ignores it. A key is an uncompressed P-256 point, `<<4, x::32-bytes,
  y::32-bytes>>`. A source refuses with `:unknown_kid` or `:key_resolution_failed`, and is
  safe to call from many processes at once.
  """

  @typedoc "An uncompressed P-256 public point: `<<4, x::binary-32, y::binary-32>>`."
  @type key :: <<_::520>>

  @typedoc "A struct whose module implements this behaviour."
  @type t :: struct()

  @doc "Answers the key `kid` names in `tenant`'s key set."
  @callback key(source :: t(), tenant :: String.t(), kid :: String.t()) ::
              {:ok, key()} | {:error, AuthstarClient.Error.t()}

  @doc "Asks `source` for the key `kid` names in `tenant`'s key set."
  @spec key(t(), String.t(), String.t()) :: {:ok, key()} | {:error, AuthstarClient.Error.t()}
  def key(%module{} = source, tenant, kid), do: module.key(source, tenant, kid)
end
