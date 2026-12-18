defmodule AuthstarClient.PlugTest do
  @moduledoc false
  use ExUnit.Case, async: true

  import Plug.Test
  import Plug.Conn

  alias AuthstarClient.{Claims, Error}
  alias AuthstarClient.Test.Tokens

  # A key source whose keys cannot be read.
  defmodule Unreadable do
    @moduledoc false
    @behaviour AuthstarClient.KeySource
    defstruct []
    @impl true
    def key(_source, _tenant, _kid),
      do: {:error, Error.new(:key_resolution_failed, "the test's keys are unreadable")}
  end

  setup_all do
    Tokens.keys()
  end

  defp run(ctx, conn, opts \\ []) do
    opts = Keyword.merge([keys: ctx.keys, tenant: "acme"], opts)
    AuthstarClient.Plug.call(conn, AuthstarClient.Plug.init(opts))
  end

  defp request(token) do
    conn(:get, "/things") |> bearer(token)
  end

  defp bearer(conn, nil), do: conn
  defp bearer(conn, token), do: put_req_header(conn, "authorization", "Bearer " <> token)

  defp body(conn), do: Jason.decode!(conn.resp_body)

  defp refused(conn, status, challenge, reason) do
    assert conn.halted
    assert conn.status == status
    assert get_resp_header(conn, "www-authenticate") == List.wrap(challenge)
    assert ["application/json" <> _] = get_resp_header(conn, "content-type")
    assert body(conn)["reason"] == reason
    refute Map.has_key?(conn.assigns, :authstar_claims)
  end

  test "a valid token passes on with its claims assigned", ctx do
    conn = run(ctx, request(Tokens.token(ctx.priv)))

    refute conn.halted
    assert %Claims{tenant: "acme", enrichment_status: :ok} = claims = conn.assigns.authstar_claims
    assert Claims.email(claims) == "admin@example.com"
    assert AuthstarClient.Plug.claims(conn) == claims
  end

  test "a degraded token passes on with its claims", ctx do
    conn = run(ctx, request(Tokens.degraded(ctx.priv)))

    refute conn.halted
    assert %Claims{enrichment_status: :degraded} = conn.assigns.authstar_claims
  end

  test "an expired token is 401 expired", ctx do
    conn = run(ctx, request(Tokens.expired(ctx.priv)))
    refused(conn, 401, ~s(Bearer error="invalid_token"), "expired")
    assert body(conn)["error"] == "unauthorized"
  end

  test "a token of another tenant is 401 wrong-tenant", ctx do
    conn = run(ctx, request(Tokens.token(ctx.priv, tenant: "other")))
    refused(conn, 401, ~s(Bearer error="invalid_token"), "wrong-tenant")
  end

  test "a request with no token is 401 with a bare Bearer challenge", ctx do
    conn = run(ctx, request(nil))
    refused(conn, 401, "Bearer", nil)
    assert body(conn) == %{"error" => "unauthorized"}
  end

  test "a scheme other than Bearer, or an empty token, is no token", ctx do
    for value <- ["Basic YWxhZGRpbjpvcGVuc2VzYW1l", "Bearer ", "Bearer", "token"] do
      conn = run(ctx, conn(:get, "/") |> put_req_header("authorization", value))
      refused(conn, 401, "Bearer", nil)
    end
  end

  test "the scheme is matched without regard to case", ctx do
    header = "bearer " <> Tokens.token(ctx.priv)
    conn = run(ctx, conn(:get, "/") |> put_req_header("authorization", header))

    refute conn.halted
  end

  test "a malformed token is 401 malformed", ctx do
    refused(run(ctx, request("not-a-jwt")), 401, ~s(Bearer error="invalid_token"), "malformed")
  end

  test "keys that cannot be read are 503 key-resolution-failed, with no challenge", ctx do
    conn = run(ctx, request(Tokens.token(ctx.priv)), keys: %Unreadable{})
    refused(conn, 503, nil, "key-resolution-failed")
    assert body(conn)["error"] == "unavailable"
  end

  test "a WebSocket upgrade request is verified as any other request", ctx do
    upgrade =
      conn(:get, "/socket/websocket")
      |> put_req_header("connection", "Upgrade")
      |> put_req_header("upgrade", "websocket")
      |> put_req_header("sec-websocket-version", "13")
      |> put_req_header("sec-websocket-key", "dGhlIHNhbXBsZSBub25jZQ==")

    conn = run(ctx, bearer(upgrade, Tokens.token(ctx.priv)))
    refute conn.halted
    assert %Claims{tenant: "acme"} = conn.assigns.authstar_claims

    refused(run(ctx, upgrade), 401, "Bearer", nil)

    refused(
      run(ctx, bearer(upgrade, Tokens.expired(ctx.priv))),
      401,
      ~s(Bearer error="invalid_token"),
      "expired"
    )
  end

  test "any_tenant accepts a token of any tenant", ctx do
    conn =
      run(ctx, request(Tokens.token(ctx.priv, tenant: "other")), tenant: nil, any_tenant: true)

    refute conn.halted
    assert conn.assigns.authstar_claims.tenant == "other"
  end

  test "the claims go to the assign the options name", ctx do
    conn = run(ctx, request(Tokens.token(ctx.priv)), assign: :identity)
    assert %Claims{} = conn.assigns.identity
    assert AuthstarClient.Plug.claims(conn, :identity) == conn.assigns.identity
  end

  test "keys given as {module, function, args} are read when the request arrives", ctx do
    keys = ctx.keys
    Process.put(:authstar_test_keys, keys)
    conn = run(ctx, request(Tokens.token(ctx.priv)), keys: {Process, :get, [:authstar_test_keys]})
    refute conn.halted
  end

  test "verify options pass through to the verifier", ctx do
    token = Tokens.token(ctx.priv)
    conn = run(ctx, request(token), verify: [at: System.os_time(:second) + 3600])
    refused(conn, 401, ~s(Bearer error="invalid_token"), "expired")
  end

  test "init refuses options with no keys, or no tenant and no any_tenant" do
    assert_raise ArgumentError, ~r/:keys/, fn -> AuthstarClient.Plug.init(tenant: "acme") end

    assert_raise ArgumentError, ~r/:tenant/, fn ->
      AuthstarClient.Plug.init(keys: %Unreadable{})
    end
  end
end
