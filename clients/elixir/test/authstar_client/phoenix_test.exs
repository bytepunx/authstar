defmodule AuthstarClient.PhoenixTest do
  @moduledoc false
  use ExUnit.Case, async: false

  @moduletag :capture_log

  import Phoenix.ConnTest, only: [build_conn: 2]
  import Phoenix.ChannelTest, only: [connect: 3]
  import Plug.Conn

  alias AuthstarClient.Claims
  alias AuthstarClient.Test.Tokens

  @endpoint __MODULE__.Endpoint

  defmodule Handler do
    @moduledoc false
    import Plug.Conn

    def init(action), do: action

    def call(conn, _action) do
      claims = AuthstarClient.Plug.claims(conn)
      body = %{sub: claims && claims.sub, status: claims && claims.enrichment_status}
      send_resp(conn, 200, Jason.encode!(body))
    end
  end

  defmodule Router do
    @moduledoc false
    use Phoenix.Router
    import AuthstarClient.Phoenix

    pipeline :authstar do
      plug :authenticate
    end

    pipeline :admin do
      plug :require_role, "admin"
    end

    pipeline :manager do
      plug :require_permission, ["billing:manage", "tenant:manage"]
    end

    pipeline :owner do
      plug :require_permission, "tenant:own"
    end

    scope "/" do
      pipe_through :authstar
      get "/things", Handler, :show

      scope "/admin" do
        pipe_through :admin
        get "/", Handler, :show
      end

      scope "/manage" do
        pipe_through :manager
        get "/", Handler, :show
      end

      scope "/own" do
        pipe_through :owner
        get "/", Handler, :show
      end
    end

    scope "/unguarded" do
      pipe_through :admin
      get "/", Handler, :show
    end
  end

  defmodule Socket do
    @moduledoc false
    use Phoenix.Socket

    @impl true
    def connect(_params, socket, connect_info) do
      case AuthstarClient.Phoenix.verify_socket(socket, connect_info) do
        {:ok, socket} ->
          send(self(), {:connected, AuthstarClient.Phoenix.socket_claims(socket)})
          {:ok, socket}

        {:error, refusal} ->
          send(self(), {:refused, refusal})
          :error
      end
    end

    @impl true
    def id(_socket), do: nil
  end

  defmodule Endpoint do
    @moduledoc false
    use Phoenix.Endpoint, otp_app: :authstar_client

    socket "/socket", AuthstarClient.PhoenixTest.Socket,
      auth_token: true,
      websocket: [check_origin: false],
      longpoll: false

    socket "/bare", AuthstarClient.PhoenixTest.Socket,
      auth_token: true,
      websocket: [check_origin: false],
      longpoll: false

    plug AuthstarClient.PhoenixTest.Router

    @socket_auth AuthstarClient.Phoenix.SocketAuth.init(paths: ["/socket"])

    def call(conn, opts) do
      case AuthstarClient.Phoenix.SocketAuth.call(conn, @socket_auth) do
        %Plug.Conn{halted: true} = conn -> conn
        conn -> super(conn, opts)
      end
    end
  end

  setup_all do
    %{priv: priv, keys: keys} = Tokens.keys()

    Application.put_env(:authstar_client, Endpoint,
      secret_key_base: String.duplicate("s", 64),
      server: false,
      authstar: [keys: keys, tenant: "acme"]
    )

    start_supervised!(Endpoint)
    %{priv: priv, keys: keys}
  end

  defp get(path, token, headers \\ []) do
    conn = build_conn(:get, path)
    conn = if token, do: put_req_header(conn, "authorization", "Bearer " <> token), else: conn
    conn = Enum.reduce(headers, conn, fn {k, v}, conn -> put_req_header(conn, k, v) end)
    # Plug keeps the host header out of put_req_header/3; a server's conn carries it.
    conn = %{conn | req_headers: [{"host", conn.host} | conn.req_headers]}
    Endpoint.call(conn, Endpoint.init([]))
  end

  @upgrade [
    {"upgrade", "websocket"},
    {"connection", "Upgrade"},
    {"sec-websocket-key", "dGhlIHNhbXBsZSBub25jZQ=="},
    {"sec-websocket-version", "13"}
  ]

  defp body(conn), do: Jason.decode!(conn.resp_body)

  # A degraded token as portcullis signs it: its roles and permissions are empty.
  defp degraded(ctx) do
    Tokens.token(ctx.priv,
      payload: %{"enrichmentStatus" => "degraded", "roles" => [], "permissions" => []}
    )
  end

  defp unauthorized(conn, reason) do
    assert conn.status == 401
    assert conn.halted
    assert [_challenge] = get_resp_header(conn, "www-authenticate")
    assert body(conn)["reason"] == reason
  end

  describe "authenticate/2 in a router pipeline, with the endpoint's config" do
    test "a valid token reaches the handler with its claims", ctx do
      conn = get("/things", Tokens.token(ctx.priv))
      assert conn.status == 200
      assert body(conn) == %{"sub" => "admin@example.com", "status" => "ok"}
    end

    test "a degraded token reaches the handler with its claims", ctx do
      conn = get("/things", Tokens.degraded(ctx.priv))
      assert conn.status == 200
      assert body(conn)["status"] == "degraded"
    end

    test "an expired token is 401 expired", ctx do
      unauthorized(get("/things", Tokens.expired(ctx.priv)), "expired")
    end

    test "a token of another tenant is 401 wrong-tenant", ctx do
      unauthorized(get("/things", Tokens.token(ctx.priv, tenant: "globex")), "wrong-tenant")
    end

    test "no token is 401 with a Bearer challenge" do
      conn = get("/things", nil)
      assert conn.status == 401
      assert get_resp_header(conn, "www-authenticate") == ["Bearer"]
    end

    test "a WebSocket upgrade request is verified as any other request", ctx do
      conn = get("/things", Tokens.token(ctx.priv), @upgrade)
      assert conn.status == 200
      assert body(conn)["sub"] == "admin@example.com"

      unauthorized(get("/things", Tokens.expired(ctx.priv), @upgrade), "expired")
      assert get("/things", nil, @upgrade).status == 401
    end
  end

  describe "require_role/2 and require_permission/2" do
    test "pass claims that hold the role or one of the permissions", ctx do
      admin = Tokens.token(ctx.priv, payload: %{"roles" => ["member", "admin"]})
      assert get("/admin", admin).status == 200
      assert get("/manage", Tokens.token(ctx.priv)).status == 200
    end

    test "halt with 403 for claims that lack them", ctx do
      for path <- ["/admin", "/own"] do
        conn = get(path, Tokens.token(ctx.priv))
        assert conn.status == 403
        assert conn.halted
        assert body(conn) == %{"error" => "forbidden"}
      end
    end

    test "halt with 403 for a degraded token, whose lists are empty", ctx do
      for path <- ["/admin", "/manage"] do
        assert get(path, degraded(ctx)).status == 403
      end
    end

    test "leave an expired, wrong-tenant, or missing token's 401 as authenticate gave it", ctx do
      unauthorized(get("/admin", Tokens.expired(ctx.priv)), "expired")
      unauthorized(get("/manage", Tokens.token(ctx.priv, tenant: "globex")), "wrong-tenant")
      assert get("/own", nil).status == 401
    end

    test "halt with 401 when no claims are assigned", ctx do
      conn = get("/unguarded", Tokens.token(ctx.priv, payload: %{"roles" => ["admin"]}))
      assert conn.status == 401
      assert get_resp_header(conn, "www-authenticate") == ["Bearer"]
    end

    test "pass a WebSocket upgrade request whose claims hold the role", ctx do
      admin = Tokens.token(ctx.priv, payload: %{"roles" => ["admin"]})
      assert get("/admin", admin, @upgrade).status == 200
      assert get("/admin", Tokens.token(ctx.priv), @upgrade).status == 403
    end
  end

  describe "verify_socket/3 in a socket's connect/3" do
    test "a valid token connects, with its claims assigned", ctx do
      assert {:ok, socket} = connect(Socket, %{}, connect_info: auth(Tokens.token(ctx.priv)))
      assert %Claims{sub: "admin@example.com"} = socket.assigns.authstar_claims
    end

    test "a degraded token connects, with its claims assigned", ctx do
      assert {:ok, socket} = connect(Socket, %{}, connect_info: auth(Tokens.degraded(ctx.priv)))
      assert Claims.degraded?(socket.assigns.authstar_claims)
    end

    test "an expired token is refused", ctx do
      assert :error = connect(Socket, %{}, connect_info: auth(Tokens.expired(ctx.priv)))
      assert_received {:refused, %AuthstarClient.Error{reason: :expired}}
    end

    test "a token of another tenant is refused", ctx do
      token = Tokens.token(ctx.priv, tenant: "globex")
      assert :error = connect(Socket, %{}, connect_info: auth(token))
      assert_received {:refused, %AuthstarClient.Error{reason: :wrong_tenant}}
    end

    test "no token is refused" do
      assert :error = connect(Socket, %{}, connect_info: %{})
      assert_received {:refused, :no_token}
      assert :error = connect(Socket, %{}, connect_info: auth(nil))
    end

    defp auth(token), do: %{auth_token: token}
  end

  describe "SocketAuth in front of the socket, and a WebSocket upgrade request" do
    test "a valid token upgrades, and connect/3 gets its claims", ctx do
      conn = get("/socket/websocket", Tokens.token(ctx.priv), @upgrade)
      assert conn.state == :upgraded
      assert_received {:connected, %Claims{sub: "admin@example.com"}}
    end

    test "a degraded token upgrades, with its claims", ctx do
      conn = get("/socket/websocket", Tokens.degraded(ctx.priv), @upgrade)
      assert conn.state == :upgraded
      assert_received {:connected, %Claims{enrichment_status: :degraded}}
    end

    test "an expired token is answered 401 expired before the socket", ctx do
      unauthorized(get("/socket/websocket", Tokens.expired(ctx.priv), @upgrade), "expired")
      refute_received {:connected, _}
    end

    test "a token of another tenant is answered 401 wrong-tenant before the socket", ctx do
      token = Tokens.token(ctx.priv, tenant: "globex")
      unauthorized(get("/socket/websocket", token, @upgrade), "wrong-tenant")
      refute_received {:connected, _}
    end

    test "no token is answered 401 with a Bearer challenge before the socket" do
      conn = get("/socket/websocket", nil, @upgrade)
      assert conn.status == 401
      assert get_resp_header(conn, "www-authenticate") == ["Bearer"]
      refute_received {:connected, _}
    end

    test "a socket SocketAuth does not name sees no token portcullis sent", ctx do
      conn = get("/bare/websocket", Tokens.token(ctx.priv), @upgrade)
      assert conn.status == 403
      assert_received {:refused, :no_token}
    end
  end

  test "SocketAuth needs :paths" do
    assert_raise ArgumentError, fn -> AuthstarClient.Phoenix.SocketAuth.init([]) end
  end
end
