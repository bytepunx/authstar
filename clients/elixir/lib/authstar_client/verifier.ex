defmodule AuthstarClient.Verifier do
  @moduledoc """
  Verifies portcullis's internal JWT, rule by rule as `clients/conformance/README.md` says.

  The checks run in this order: three base64url segments whose header and payload are JSON
  objects (`:malformed`); `alg` is `ES256` (`:wrong_algorithm`); the header's `tenant` is a
  non-empty string (`:missing_claim`); the key `kid` names (`:unknown_kid`,
  `:key_resolution_failed`); the signature (`:signature_invalid`); the required claims and
  the types of the optional ones (`:missing_claim`); `exp`, with 5 seconds of leeway
  (`:expired`); and the tenant the caller expects (`:wrong_tenant`).
  """

  alias AuthstarClient.{Claims, Error, KeySource}
  alias AuthstarClient.Claims.OrganizationMembership

  @leeway 5

  @doc "Returns how many seconds past `exp` a token is still accepted."
  @spec leeway() :: non_neg_integer()
  def leeway, do: @leeway

  @doc "Verifies `token` against `keys` for `expected_tenant`; see `AuthstarClient.verify_internal_jwt/4`."
  @spec verify(String.t(), KeySource.t(), String.t() | nil, keyword()) ::
          {:ok, Claims.t()} | {:error, Error.t()}
  def verify(token, keys, expected_tenant, opts \\ []) when is_binary(token) do
    now = now(Keyword.get(opts, :at))
    any_tenant = Keyword.get(opts, :any_tenant, false)

    with {:ok, h64, p64, s64} <- segments(token),
         {:ok, header} <- decode_object("header", h64),
         {:ok, payload} <- decode_object("payload", p64),
         {:ok, sig} <- decode_segment("signature", s64),
         :ok <- algorithm(header),
         {:ok, tenant} <- required_string(header, "tenant", "header"),
         {:ok, kid} <- kid(header),
         {:ok, key} <- lookup(keys, tenant, kid),
         :ok <- signature(key, h64 <> "." <> p64, sig, kid),
         {:ok, claims} <- read_claims(payload, tenant),
         :ok <- expiry(claims, now) do
      tenant_matches(claims, expected_tenant, any_tenant)
    end
  end

  defp now(nil), do: System.os_time(:second)
  defp now(%DateTime{} = at), do: DateTime.to_unix(at)
  defp now(at) when is_integer(at), do: at

  defp segments(token) do
    case String.split(token, ".") do
      [h, p, s] -> {:ok, h, p, s}
      parts -> refuse(:malformed, "token has #{length(parts)} segments, want 3")
    end
  end

  defp decode_segment(what, segment) do
    # JWS segments carry no padding, so a "=" makes the segment not base64url.
    with false <- String.contains?(segment, "="),
         {:ok, bytes} <- Base.url_decode64(segment, padding: false) do
      {:ok, bytes}
    else
      _ -> refuse(:malformed, "#{what} is not base64url")
    end
  end

  defp decode_object(what, segment) do
    with {:ok, bytes} <- decode_segment(what, segment) do
      case Jason.decode(bytes) do
        {:ok, object} when is_map(object) -> {:ok, object}
        _ -> refuse(:malformed, "#{what} is not a JSON object")
      end
    end
  end

  defp algorithm(%{"alg" => "ES256"}), do: :ok

  defp algorithm(header),
    do:
      refuse(
        :wrong_algorithm,
        "header alg is #{absent_or_inspect(header, "alg")}, want \"ES256\""
      )

  defp kid(header) do
    case Map.get(header, "kid", "") do
      kid when is_binary(kid) -> {:ok, kid}
      _ -> refuse(:unknown_kid, "header kid is not a string")
    end
  end

  defp lookup(keys, tenant, kid) do
    case KeySource.key(keys, tenant, kid) do
      {:ok, key} -> {:ok, key}
      {:error, %Error{}} = error -> error
      {:error, other} -> refuse(:key_resolution_failed, inspect(other))
    end
  end

  defp signature(key, signing_input, <<r::unsigned-big-256, s::unsigned-big-256>>, kid) do
    der = :public_key.der_encode(:"ECDSA-Sig-Value", {:"ECDSA-Sig-Value", r, s})

    if :crypto.verify(:ecdsa, :sha256, signing_input, der, [key, :secp256r1]),
      do: :ok,
      else: invalid_signature(kid)
  end

  defp signature(_key, _signing_input, _sig, kid), do: invalid_signature(kid)

  defp invalid_signature(kid),
    do: refuse(:signature_invalid, "signature does not verify under kid #{inspect(kid)}")

  defp read_claims(p, tenant) do
    with {:ok, sub} <- required_string(p, "sub", "payload"),
         {:ok, idp} <- required_string(p, "idp", "payload"),
         {:ok, identity_hash} <- required_string(p, "identityHash", "payload"),
         {:ok, status} <- enrichment_status(p),
         {:ok, exp} <- required_integer(p, "exp"),
         {:ok, account_id} <- optional(p, "accountId", &is_binary/1),
         {:ok, memberships} <- memberships(p),
         {:ok, roles} <- optional_list(p, "roles"),
         {:ok, permissions} <- optional_list(p, "permissions"),
         {:ok, is_new_account} <- optional(p, "isNewAccount", &is_boolean/1),
         {:ok, api_key_id} <- optional(p, "apiKeyId", &is_binary/1),
         {:ok, iat} <- optional(p, "iat", &is_integer/1) do
      {:ok,
       %Claims{
         sub: sub,
         idp: idp,
         identity_hash: identity_hash,
         tenant: tenant,
         enrichment_status: status,
         account_id: account_id,
         organization_memberships: memberships,
         roles: roles,
         permissions: permissions,
         usage: Map.get(p, "usage"),
         is_new_account: is_new_account,
         api_key_id: api_key_id,
         iat: iat,
         exp: exp
       }}
    end
  end

  defp enrichment_status(p) do
    case required_string(p, "enrichmentStatus", "payload") do
      {:ok, "ok"} ->
        {:ok, :ok}

      {:ok, "degraded"} ->
        {:ok, :degraded}

      {:ok, other} ->
        missing("payload enrichmentStatus is #{inspect(other)}, want \"ok\" or \"degraded\"")

      error ->
        error
    end
  end

  defp required_string(object, name, where) do
    case Map.get(object, name) do
      nil -> missing("#{where} #{name} is missing")
      "" -> missing("#{where} #{name} is empty")
      value when is_binary(value) -> {:ok, value}
      _ -> missing("#{where} #{name} is not a string")
    end
  end

  defp required_integer(object, name) do
    case Map.get(object, name) do
      nil -> missing("payload #{name} is missing")
      value when is_integer(value) -> {:ok, value}
      _ -> missing("payload #{name} is not an integer")
    end
  end

  defp optional(object, name, type?) do
    case Map.get(object, name) do
      nil -> {:ok, nil}
      value -> if type?.(value), do: {:ok, value}, else: wrong_type(name)
    end
  end

  defp optional_list(object, name) do
    case Map.get(object, name) do
      nil -> {:ok, []}
      value -> if strings?(value), do: {:ok, value}, else: wrong_type(name)
    end
  end

  defp memberships(p) do
    case Map.get(p, "organizationMemberships") do
      nil ->
        {:ok, []}

      list when is_list(list) ->
        memberships(list, [])

      _ ->
        wrong_type("organizationMemberships")
    end
  end

  defp memberships([], acc), do: {:ok, Enum.reverse(acc)}

  defp memberships([entry | rest], acc) do
    with {:ok, m} <- membership(entry), do: memberships(rest, [m | acc])
  end

  defp membership(%{"organizationId" => id} = entry) when is_binary(id) do
    with {:ok, roles} <- optional_list(entry, "roles") do
      {:ok, %OrganizationMembership{organization_id: id, roles: roles}}
    end
  end

  defp membership(_), do: wrong_type("organizationMemberships")

  defp strings?(value), do: is_list(value) and Enum.all?(value, &is_binary/1)

  defp expiry(%Claims{exp: exp}, now) do
    if now > exp + @leeway,
      do: refuse(:expired, "token expired at exp #{exp}, now is #{now}"),
      else: :ok
  end

  defp tenant_matches(claims, _expected, true), do: {:ok, claims}
  defp tenant_matches(%Claims{tenant: tenant} = claims, tenant, _), do: {:ok, claims}

  defp tenant_matches(%Claims{tenant: tenant}, expected, _),
    do: refuse(:wrong_tenant, "token is for tenant #{inspect(tenant)}, want #{inspect(expected)}")

  defp absent_or_inspect(object, name) do
    case Map.fetch(object, name) do
      {:ok, value} -> inspect(value)
      :error -> "absent"
    end
  end

  defp wrong_type(name), do: missing("payload #{name} is of the wrong type")
  defp missing(detail), do: refuse(:missing_claim, detail)
  defp refuse(reason, detail), do: {:error, Error.new(reason, detail)}
end
