if Code.ensure_loaded?(Phoenix) do
  defmodule AuthstarClient.Phoenix do
    @moduledoc """
    Phoenix helpers around `AuthstarClient.Plug`: a router pipeline plug that reads its
    options from the endpoint's config, plugs that require a role or a permission, and the
    verification of a Channels or LiveView socket's token.

    ## Router pipelines

    The options of `AuthstarClient.Plug` go in the endpoint's config, under `:authstar`:

        config :my_app, MyAppWeb.Endpoint,
          authstar: [keys: %AuthstarClient.JwksKeys{name: MyApp.AuthstarKeys}, tenant: "acme"]

    and the router plugs them by name:

        import AuthstarClient.Phoenix

        pipeline :authstar do
          plug :authenticate
        end

        pipeline :admin do
          plug :require_role, "admin"
        end

        pipeline :billing do
          plug :require_permission, "billing:manage"
        end

    `authenticate/2` answers as `AuthstarClient.Plug` does, a WebSocket upgrade request
    included. `require_role/2` and `require_permission/2` halt with 403 when the claims
    lack the role or the permission, so a degraded token, whose lists are empty, is refused
    by them; and with 401, as for no token, when no claims are assigned, because
    `authenticate/2` did not run before them.

    ## Sockets

    Phoenix gives a socket's `connect/3` no request header but `x-*` ones, `user-agent`, and
    the trace context ones, so the `authorization` header portcullis puts on the upgrade
    request does not reach it, and a socket's dispatch runs before any plug the endpoint
    declares. Two pieces cover it:

      * `AuthstarClient.Phoenix.SocketAuth`, run in front of the socket dispatch by the
        endpoint's `call/2`, verifies the upgrade request of the socket paths it names as
        `AuthstarClient.Plug` does, answering a refusal the same way, and hands the Bearer
        token on as the socket's `:auth_token` connect info.
      * `verify_socket/3`, called in `connect/3`, verifies that token again and assigns the
        claims on the socket.

    In the endpoint:

        socket "/socket", MyAppWeb.UserSocket, auth_token: true, websocket: true, longpoll: false

        def call(conn, opts) do
          conn
          |> AuthstarClient.Phoenix.SocketAuth.call(
            AuthstarClient.Phoenix.SocketAuth.init(paths: ["/socket"])
          )
          |> case do
            %Plug.Conn{halted: true} = conn -> conn
            conn -> super(conn, opts)
          end
        end

    and in the socket:

        def connect(_params, socket, connect_info) do
          AuthstarClient.Phoenix.verify_socket(socket, connect_info)
        end

    A LiveView socket is covered the same way: name its path in `SocketAuth`'s `:paths`,
    give its `socket` `auth_token: true`, and verify in `mount/3`, or an `on_mount` hook,
    once connected:

        if connected?(socket) do
          {:ok, claims} =
            AuthstarClient.Phoenix.verify_connect_info(
              %{auth_token: get_connect_info(socket, :auth_token)},
              endpoint: socket.endpoint
            )
        end

    Its first render over HTTP goes through the router's `authenticate/2`.

    Not covered: a socket without `SocketAuth` in front of it, whose `connect/3` sees no
    token portcullis sent; and the Phoenix JavaScript client's own `authToken`, which
    `verify_socket/3` verifies like any token, but which a browser behind portcullis does
    not hold.

    This module is compiled only when the application depends on `phoenix`.
    """

    import Plug.Conn

    alias AuthstarClient.Claims

    @doc """
    Verifies the request's Bearer token as `AuthstarClient.Plug` does, with the endpoint's
    `:authstar` config, `opts` merged over it, and assigns the claims on the conn.
    """
    @spec authenticate(Plug.Conn.t(), keyword()) :: Plug.Conn.t()
    def authenticate(conn, opts \\ []) do
      config = AuthstarClient.Plug.init(Keyword.merge(endpoint_config(conn), opts))
      AuthstarClient.Plug.call(conn, config)
    end

    @doc """
    Halts with 403 unless the assigned claims hold `role`, or one of a list of roles; with
    401 when no claims are assigned.
    """
    @spec require_role(Plug.Conn.t(), String.t() | [String.t()]) :: Plug.Conn.t()
    def require_role(conn, role), do: require_in(conn, :roles, role)

    @doc """
    Halts with 403 unless the assigned claims hold `permission`, or one of a list of
    permissions; with 401 when no claims are assigned.
    """
    @spec require_permission(Plug.Conn.t(), String.t() | [String.t()]) :: Plug.Conn.t()
    def require_permission(conn, permission), do: require_in(conn, :permissions, permission)

    @doc """
    Verifies the socket's `:auth_token` connect info and assigns the claims on `socket`.

    Returns `{:ok, socket}` for `connect/3` to answer, or `{:error, refusal}`, `:no_token`
    or an `AuthstarClient.Error`, which `connect/3` answers with `:error` or
    `{:error, reason}`. Options are `AuthstarClient.Plug`'s, merged over the endpoint's
    `:authstar` config; `:assign` names the socket assign, `:authstar_claims` by default.
    """
    @spec verify_socket(Phoenix.Socket.t(), map(), keyword()) ::
            {:ok, Phoenix.Socket.t()} | {:error, :no_token | AuthstarClient.Error.t()}
    def verify_socket(socket, connect_info, opts \\ []) do
      opts = Keyword.merge(endpoint_config(socket.endpoint), opts)
      assign = Keyword.get(opts, :assign, :authstar_claims)

      with {:ok, claims} <- verify_connect_info(connect_info, opts) do
        {:ok, Phoenix.Socket.assign(socket, assign, claims)}
      end
    end

    @doc """
    Verifies the `:auth_token` of `connect_info` and returns the claims, for a LiveView,
    whose socket is not a `Phoenix.Socket`. Options are `AuthstarClient.Plug`'s, merged
    over the `:authstar` config of the endpoint `:endpoint` names.
    """
    @spec verify_connect_info(map(), keyword()) ::
            {:ok, Claims.t()} | {:error, :no_token | AuthstarClient.Error.t()}
    def verify_connect_info(connect_info, opts \\ []) do
      {endpoint, opts} = Keyword.pop(opts, :endpoint)
      config = AuthstarClient.Plug.init(Keyword.merge(endpoint_config(endpoint), opts))

      with {:ok, token} <- socket_token(connect_info) do
        AuthstarClient.verify_internal_jwt(
          token,
          resolve(config.keys),
          config.tenant,
          config.verify
        )
      end
    end

    @doc "Returns the claims `verify_socket/3` assigned on `socket`, under `assign`."
    @spec socket_claims(Phoenix.Socket.t(), atom()) :: Claims.t() | nil
    def socket_claims(socket, assign \\ :authstar_claims), do: socket.assigns[assign]

    defp socket_token(%{auth_token: token}) when is_binary(token) and token != "",
      do: {:ok, token}

    defp socket_token(_connect_info), do: {:error, :no_token}

    defp require_in(%Plug.Conn{halted: true} = conn, _field, _wanted), do: conn

    defp require_in(conn, field, wanted) do
      case AuthstarClient.Plug.claims(conn) do
        %Claims{} = claims ->
          if Enum.any?(List.wrap(wanted), &(&1 in Map.fetch!(claims, field))) do
            conn
          else
            conn
            |> put_resp_content_type("application/json")
            |> send_resp(403, Jason.encode!(%{error: "forbidden"}))
            |> halt()
          end

        nil ->
          AuthstarClient.Plug.refuse(conn, :no_token)
      end
    end

    defp endpoint_config(%Plug.Conn{private: %{phoenix_endpoint: endpoint}}),
      do: endpoint_config(endpoint)

    defp endpoint_config(%Plug.Conn{}), do: []
    defp endpoint_config(nil), do: []
    defp endpoint_config(endpoint) when is_atom(endpoint), do: endpoint.config(:authstar) || []

    defp resolve({module, function, args}), do: apply(module, function, args)
    defp resolve(keys), do: keys
  end

  defmodule AuthstarClient.Phoenix.SocketAuth do
    @moduledoc """
    Verifies the requests to the socket paths it names as `AuthstarClient.Plug` does, before
    Phoenix dispatches them to the socket, and hands the Bearer token on as the socket's
    `:auth_token` connect info, which `AuthstarClient.Phoenix.verify_socket/3` reads.

    Run it from the endpoint's `call/2`, as `AuthstarClient.Phoenix` shows: Phoenix
    dispatches a socket before any plug the endpoint declares. Give the socket
    `auth_token: true`, so that Phoenix copies the token into `connect_info`. A request to
    any other path passes untouched.

    Options are `AuthstarClient.Plug`'s, merged over the endpoint's `:authstar` config, and
    `:paths`, the socket paths, such as `["/socket", "/live"]`, required.
    """

    @behaviour Plug

    # Where Phoenix's WebSocket and long-poll transports keep the token their `auth_token`
    # option reads, and where `connect_info`'s `:auth_token` comes from.
    @auth_token_key :phoenix_transport_auth_token

    @impl Plug
    def init(opts) do
      paths = Keyword.get(opts, :paths) || raise ArgumentError, "SocketAuth needs :paths"
      {Enum.map(paths, &String.split(&1, "/", trim: true)), Keyword.delete(opts, :paths)}
    end

    @impl Plug
    def call(conn, {paths, opts}) do
      if Enum.any?(paths, &List.starts_with?(conn.path_info, &1)) do
        verify(conn, opts)
      else
        conn
      end
    end

    defp verify(conn, opts) do
      config = AuthstarClient.Plug.init(Keyword.merge(endpoint_config(conn, opts), opts))

      case AuthstarClient.Plug.verify(conn, config) do
        {:ok, _claims} ->
          {:ok, token} = AuthstarClient.Plug.bearer_token(conn)
          Plug.Conn.put_private(conn, @auth_token_key, token)

        {:error, refusal} ->
          AuthstarClient.Plug.refuse(conn, refusal)
      end
    end

    defp endpoint_config(conn, opts) do
      case Keyword.get(opts, :endpoint, conn.private[:phoenix_endpoint]) do
        nil -> []
        endpoint -> endpoint.config(:authstar) || []
      end
    end
  end
end
