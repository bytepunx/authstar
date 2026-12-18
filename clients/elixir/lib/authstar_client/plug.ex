if Code.ensure_loaded?(Plug) do
  defmodule AuthstarClient.Plug do
    @moduledoc """
    A plug that verifies the internal JWT in a request's `authorization: Bearer` header and
    assigns its claims on the conn, as `clients/conformance/README.md` § The middleware's
    answers says.

        plug AuthstarClient.Plug,
          keys: AuthstarClient.JwksKeys.source(MyApp.AuthstarKeys),
          tenant: "acme"

    It answers:

      * no Bearer token: 401, with `www-authenticate: Bearer`
      * a token refused for any reason but `:key_resolution_failed`: 401, with
        `www-authenticate: Bearer error="invalid_token"`
      * keys that cannot be read, `:key_resolution_failed`: 503
      * a degraded token: passes on, with its claims assigned; the caller decides what a
        degraded identity may do
      * a WebSocket upgrade request: verified as any other request, since portcullis sends
        the token on the upgrade

    A refusal halts the conn with a JSON body, `{"error": "unauthorized" | "unavailable",
    "reason": "<the contract's reason>"}`, the reason left out when no token was sent.

    Options:

      * `:keys` - the key source, a struct whose module implements
        `AuthstarClient.KeySource`, or `{module, function, args}` that answers one when a
        request arrives, for a source read from runtime configuration. Required.
      * `:tenant` - the tenant the upstream serves; a token of another is refused as
        `:wrong_tenant`. Required unless `:any_tenant` is `true`.
      * `:any_tenant` - `true` accepts a token of any tenant, for
        `AuthstarClient.PerTenantKeys`, whose keys already belong to the tenant the token's
        header names.
      * `:assign` - the assign the claims go to; `:authstar_claims` by default.
      * `:verify` - options passed on to `AuthstarClient.verify_internal_jwt/4`, such as `:at`.

    This module is compiled only when the application depends on `plug`.
    """

    @behaviour Plug

    import Plug.Conn

    alias AuthstarClient.{Claims, Error}

    @default_assign :authstar_claims

    @impl Plug
    def init(opts) do
      keys = Keyword.get(opts, :keys) || raise ArgumentError, "AuthstarClient.Plug needs :keys"
      any_tenant = Keyword.get(opts, :any_tenant, false)
      tenant = Keyword.get(opts, :tenant)

      unless any_tenant or (is_binary(tenant) and tenant != "") do
        raise ArgumentError,
              "AuthstarClient.Plug needs :tenant, the tenant the upstream serves, " <>
                "or any_tenant: true for a per-tenant key source"
      end

      %{
        keys: keys,
        tenant: tenant,
        verify: Keyword.put(Keyword.get(opts, :verify, []), :any_tenant, any_tenant),
        assign: Keyword.get(opts, :assign, @default_assign)
      }
    end

    @impl Plug
    def call(conn, %{assign: assign} = config) do
      case verify(conn, config) do
        {:ok, claims} -> assign(conn, assign, claims)
        {:error, refusal} -> refuse(conn, refusal)
      end
    end

    @doc """
    Verifies the Bearer token of `conn` with the plug's options, as `call/2` does, and
    returns the claims or the refusal, `:no_token` or an `AuthstarClient.Error`.
    """
    @spec verify(Plug.Conn.t(), keyword() | map()) ::
            {:ok, Claims.t()} | {:error, :no_token | Error.t()}
    def verify(conn, opts) when is_list(opts), do: verify(conn, init(opts))

    def verify(conn, %{keys: keys, tenant: tenant, verify: verify}) do
      case bearer_token(conn) do
        {:ok, token} -> AuthstarClient.verify_internal_jwt(token, resolve(keys), tenant, verify)
        :error -> {:error, :no_token}
      end
    end

    @doc "Returns the token of the request's `authorization: Bearer` header, if it has one."
    @spec bearer_token(Plug.Conn.t()) :: {:ok, String.t()} | :error
    def bearer_token(conn) do
      with [value | _] <- get_req_header(conn, "authorization"),
           [scheme, token] <- String.split(String.trim(value), " ", parts: 2),
           true <- String.downcase(scheme) == "bearer",
           token when token != "" <- String.trim(token) do
        {:ok, token}
      else
        _ -> :error
      end
    end

    @doc "Returns the claims the plug assigned on `conn`, under `assign`."
    @spec claims(Plug.Conn.t(), atom()) :: Claims.t() | nil
    def claims(conn, assign \\ @default_assign), do: conn.assigns[assign]

    @doc """
    Halts `conn` with the contract's answer to `refusal`: 401 with a `www-authenticate`
    challenge, or 503 when the keys could not be read.
    """
    @spec refuse(Plug.Conn.t(), :no_token | Error.t()) :: Plug.Conn.t()
    def refuse(conn, refusal) do
      status = status(refusal)

      conn
      |> challenge(refusal, status)
      |> put_resp_content_type("application/json")
      |> send_resp(status, Jason.encode!(body(refusal, status)))
      |> halt()
    end

    @doc "Returns the status the contract answers `refusal` with."
    @spec status(:no_token | Error.t()) :: 401 | 503
    def status(:no_token), do: 401
    def status(%Error{} = error), do: Error.http_status(error)

    defp challenge(conn, :no_token, 401), do: put_resp_header(conn, "www-authenticate", "Bearer")

    defp challenge(conn, _error, 401),
      do: put_resp_header(conn, "www-authenticate", ~s(Bearer error="invalid_token"))

    defp challenge(conn, _error, _status), do: conn

    defp body(:no_token, _status), do: %{error: "unauthorized"}
    defp body(error, 503), do: %{error: "unavailable", reason: Error.code(error)}
    defp body(error, _status), do: %{error: "unauthorized", reason: Error.code(error)}

    defp resolve({module, function, args}), do: apply(module, function, args)
    defp resolve(keys), do: keys
  end
end
