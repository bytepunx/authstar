defmodule AuthstarClient.StaticKeys do
  @moduledoc """
  A fixed key set, such as one read from a JWKS file at start-up.

  `from_jwks/1` reads a JWKS document as portcullis serves it; `parse_jwks/1` gives its
  keys for another source to hold. Entries of another key type or curve are left out. A
  document that does not parse, or a P-256 entry whose point is not on the curve, is
  `:key_resolution_failed`.
  """

  @behaviour AuthstarClient.KeySource

  alias AuthstarClient.Error

  @type t :: %__MODULE__{keys: %{String.t() => AuthstarClient.KeySource.key()}}

  defstruct keys: %{}

  # P-256's field prime and curve coefficient b (SEC 2, section 2.4.2); a is -3.
  @p 0xFFFFFFFF00000001000000000000000000000000FFFFFFFFFFFFFFFFFFFFFFFF
  @b 0x5AC635D8AA3A93E7B3EBBD55769886BC651D06B0CC53B0F63BCE3C3E27D2604B

  @doc "Returns a key source holding `keys`, a map of `kid` to P-256 point."
  @spec new(%{String.t() => AuthstarClient.KeySource.key()}) :: t()
  def new(keys) when is_map(keys), do: %__MODULE__{keys: keys}

  @doc "Returns a key source holding the keys of a JWKS document, as JSON or decoded."
  @spec from_jwks(binary() | map()) :: {:ok, t()} | {:error, Error.t()}
  def from_jwks(jwks) do
    with {:ok, keys} <- parse_jwks(jwks), do: {:ok, new(keys)}
  end

  @doc "Like `from_jwks/1`, but raises the `AuthstarClient.Error`."
  @spec from_jwks!(binary() | map()) :: t()
  def from_jwks!(jwks) do
    case from_jwks(jwks) do
      {:ok, source} -> source
      {:error, error} -> raise error
    end
  end

  @doc "Reads the EC P-256 keys of a JWKS document, as JSON or decoded, into a map of `kid` to point."
  @spec parse_jwks(binary() | map()) ::
          {:ok, %{String.t() => AuthstarClient.KeySource.key()}} | {:error, Error.t()}
  def parse_jwks(jwks) when is_binary(jwks) do
    case Jason.decode(jwks) do
      {:ok, doc} -> parse_jwks(doc)
      {:error, e} -> refuse("parse JWKS: " <> Exception.message(e))
    end
  end

  def parse_jwks(%{"keys" => keys}) when is_list(keys) do
    keys
    |> Enum.with_index()
    |> Enum.reduce_while({:ok, %{}}, fn {entry, i}, {:ok, acc} ->
      case entry do
        %{"kty" => "EC", "crv" => "P-256"} ->
          case point(entry) do
            {:ok, point} ->
              {:cont, {:ok, Map.put(acc, kid(entry), point)}}

            {:error, why} ->
              {:halt, refuse("parse JWKS key #{i} (kid #{inspect(kid(entry))}): #{why}")}
          end

        _ ->
          {:cont, {:ok, acc}}
      end
    end)
  end

  def parse_jwks(_), do: refuse("parse JWKS: no keys array")

  @impl AuthstarClient.KeySource
  def key(%__MODULE__{keys: keys}, _tenant, kid) do
    case Map.fetch(keys, kid) do
      {:ok, key} -> {:ok, key}
      :error -> {:error, Error.new(:unknown_kid, "no key has kid #{inspect(kid)}")}
    end
  end

  defp kid(%{"kid" => kid}) when is_binary(kid), do: kid
  defp kid(_), do: ""

  defp point(entry) do
    with {:ok, x} <- coordinate(entry, "x"),
         {:ok, y} <- coordinate(entry, "y"),
         :ok <- on_curve(x, y) do
      {:ok, <<4, x::binary, y::binary>>}
    end
  end

  defp coordinate(entry, name) do
    with value when is_binary(value) <- Map.get(entry, name, {:error, "#{name} is missing"}),
         {:ok, bytes} <- decode(value, name) do
      if byte_size(bytes) == 32,
        do: {:ok, bytes},
        else: {:error, "#{name} must be 32 bytes, got #{byte_size(bytes)}"}
    else
      {:error, _} = error -> error
      _ -> {:error, "#{name} is not a string"}
    end
  end

  defp decode(value, name) do
    case Base.url_decode64(value, padding: false) do
      {:ok, bytes} -> {:ok, bytes}
      :error -> {:error, "#{name} is not base64url"}
    end
  end

  defp on_curve(xb, yb) do
    x = :binary.decode_unsigned(xb)
    y = :binary.decode_unsigned(yb)

    if x < @p and y < @p and Integer.mod(y * y - (x * x * x - 3 * x + @b), @p) == 0,
      do: :ok,
      else: {:error, "the point is not on P-256"}
  end

  defp refuse(detail), do: {:error, Error.new(:key_resolution_failed, detail)}
end
