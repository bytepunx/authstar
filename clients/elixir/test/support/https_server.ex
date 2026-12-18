defmodule AuthstarClient.Test.HttpsServer do
  @moduledoc false
  # A local HTTPS server for the key sources' tests, with a test certificate for
  # `localhost` made at start. Each path answers what `put/3` set, 404 otherwise, and
  # `hits/2` counts the requests for a path.

  use GenServer

  defstruct [:pid, :port, :cacerts]

  @doc "Starts a server; returns its port and the CA certificates that trust it."
  def start do
    {:ok, pid} = GenServer.start_link(__MODULE__, nil)
    GenServer.call(pid, :info)
  end

  @doc "Returns an https://localhost URL for `path` on the server."
  def url(%__MODULE__{port: port}, path), do: "https://localhost:#{port}#{path}"

  @doc "Makes `path` answer `status` with `body`."
  def put(%__MODULE__{pid: pid}, path, {status, body}),
    do: GenServer.call(pid, {:put, path, {status, body}})

  @doc "Returns how many requests `path` has had."
  def hits(%__MODULE__{pid: pid}, path), do: GenServer.call(pid, {:hits, path})

  @doc "Returns test certificate data: a server config and the CA certificates a client trusts."
  def cert_data do
    san = {:Extension, {2, 5, 29, 17}, false, [{:dNSName, ~c"localhost"}]}
    ec = [key: {:namedCurve, :secp256r1}, digest: :sha256]

    :public_key.pkix_test_data(%{
      server_chain: %{root: ec, intermediates: [], peer: ec ++ [extensions: [san]]},
      client_chain: %{root: ec, intermediates: [], peer: ec}
    })
  end

  @impl true
  def init(nil) do
    data = cert_data()

    {:ok, listen} =
      :ssl.listen(0, data.server_config ++ [active: false, reuseaddr: true, mode: :binary])

    {:ok, {_, port}} = :ssl.sockname(listen)
    server = self()
    spawn_link(fn -> accept(listen, server) end)

    info = %__MODULE__{
      pid: self(),
      port: port,
      cacerts: Keyword.fetch!(data.client_config, :cacerts)
    }

    {:ok, %{info: info, routes: %{}, hits: %{}}}
  end

  @impl true
  def handle_call(:info, _from, state), do: {:reply, state.info, state}

  def handle_call({:put, path, answer}, _from, state),
    do: {:reply, :ok, put_in(state.routes[path], answer)}

  def handle_call({:hits, path}, _from, state), do: {:reply, Map.get(state.hits, path, 0), state}

  def handle_call({:request, path}, _from, state) do
    hits = Map.update(state.hits, path, 1, &(&1 + 1))
    {:reply, Map.get(state.routes, path, {404, "not found"}), %{state | hits: hits}}
  end

  defp accept(listen, server) do
    case :ssl.transport_accept(listen) do
      {:ok, socket} ->
        pid = spawn(fn -> serve(socket, server) end)
        :ssl.controlling_process(socket, pid)
        send(pid, :go)
        accept(listen, server)

      {:error, _} ->
        :ok
    end
  end

  defp serve(socket, server) do
    receive do
      :go -> :ok
    end

    with {:ok, socket} <- :ssl.handshake(socket, 5_000),
         {:ok, request} <- read_head(socket, "") do
      [_method, path | _] = request |> String.split("\r\n") |> hd() |> String.split(" ")
      {status, body} = GenServer.call(server, {:request, path})

      :ssl.send(socket, [
        "HTTP/1.1 #{status} X\r\ncontent-type: application/json\r\n",
        "content-length: #{byte_size(body)}\r\nconnection: close\r\n\r\n",
        body
      ])

      :ssl.close(socket)
    end
  end

  defp read_head(socket, acc) do
    if String.contains?(acc, "\r\n\r\n") do
      {:ok, acc}
    else
      case :ssl.recv(socket, 0, 5_000) do
        {:ok, data} -> read_head(socket, acc <> data)
        error -> error
      end
    end
  end
end
