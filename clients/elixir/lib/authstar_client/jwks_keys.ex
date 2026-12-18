defmodule AuthstarClient.JwksKeys do
  @moduledoc """
  The key set at one JWKS URL, fetched over HTTPS and cached, for an upstream reached at a
  tenant's host: `https://<tenant-host>/.well-known/jwks.json`.

  The source runs as a process under the application's supervision tree, and every caller
  reads its cache at once, without waiting on that process:

      children = [
        {AuthstarClient.JwksKeys,
         name: MyApp.AuthstarKeys, url: "https://acme.example/.well-known/jwks.json"}
      ]

      keys = AuthstarClient.JwksKeys.source(MyApp.AuthstarKeys)
      AuthstarClient.verify_internal_jwt(token, keys, "acme")

  As the contract in `clients/conformance/README.md` says: a URL that is not `https://` is
  refused when the source starts; a key set answers for 10 minutes after the fetch that
  brought it; a `kid` the cache lacks is fetched for once more, unless the last fetch was
  within 30 seconds; and a failed fetch, or a document that does not parse, is
  `:key_resolution_failed`. Concurrent callers that miss the cache share one fetch.

  The cooldown applies only to an unknown `kid`, as the contract says. An empty or expired
  cache is fetched for on every miss, so while the JWKS host is down each request after the
  last failed fetch starts another, which can take up to the fetcher's timeouts (10 seconds
  to connect and 10 more to answer, for the default) before it answers
  `:key_resolution_failed`.

  Options:

    * `:name` - the atom the source is registered under, required.
    * `:url` - the JWKS URL, required.
    * `:fetcher` - `{module, opts}` of an `AuthstarClient.JwksFetcher`;
      `AuthstarClient.JwksFetcher.Httpc` by default.
    * `:clock` - a function answering the time in milliseconds, for the cache and the
      cooldown; `System.monotonic_time(:millisecond)` by default.
  """

  @behaviour AuthstarClient.KeySource

  alias AuthstarClient.JwksCache

  @type t :: %__MODULE__{name: atom()}

  defstruct [:name]

  @doc "Returns a child specification that starts the source with `opts`."
  @spec child_spec(keyword()) :: Supervisor.child_spec()
  def child_spec(opts) do
    %{id: {__MODULE__, Keyword.fetch!(opts, :name)}, start: {__MODULE__, :start_link, [opts]}}
  end

  @doc "Starts the source; raises `ArgumentError` for a URL that is not `https://`."
  @spec start_link(keyword()) :: GenServer.on_start()
  def start_link(opts) do
    name = name!(opts)
    url = Keyword.fetch!(opts, :url)

    case check_url(url) do
      :ok ->
        opts
        |> Keyword.take([:fetcher, :clock])
        |> Keyword.merge(name: name, url_for: fn _ -> {:ok, url} end)
        |> JwksCache.start_link()

      {:error, why} ->
        raise ArgumentError, why
    end
  end

  @doc "Returns the key source of the running source registered as `name`."
  @spec source(atom()) :: t()
  def source(name) when is_atom(name), do: %__MODULE__{name: name}

  @impl AuthstarClient.KeySource
  def key(%__MODULE__{name: name}, _tenant, kid), do: JwksCache.key(name, :jwks, kid)

  @doc false
  def name!(opts) do
    case Keyword.fetch!(opts, :name) do
      name when is_atom(name) and name not in [nil, true, false] -> name
      other -> raise ArgumentError, "the source's :name must be an atom, got #{inspect(other)}"
    end
  end

  @doc "Answers `:ok` for an `https://` URL with a host, else why it is refused."
  @spec check_url(term()) :: :ok | {:error, String.t()}
  def check_url(url) when is_binary(url) do
    case URI.parse(url) do
      %URI{scheme: "https", host: host} when is_binary(host) and host != "" ->
        :ok

      _ ->
        {:error,
         "JWKS URL #{inspect(url)} is not https://; give the tenant host's https://<host>/.well-known/jwks.json"}
    end
  end

  def check_url(url), do: {:error, "JWKS URL must be a string, got #{inspect(url)}"}
end
