defmodule AuthstarClient.JwksCache do
  @moduledoc false
  # The cache behind AuthstarClient.JwksKeys and AuthstarClient.PerTenantKeys: one process
  # and one ETS table per source, a row per key set (one for a JWKS URL, one per tenant).
  #
  # Callers read the table directly, so a cached key costs no message and concurrent callers
  # never queue on the process. Only a fetch goes through the process, which runs it in a
  # process of its own and answers every caller waiting on that key set when it ends, so
  # concurrent misses fetch once and a slow key set holds up no other.
  #
  # A row is {{:row, key}, keys, fetched_at, attempted_at, url}: keys is the last key set
  # fetched (nil before the first success), fetched_at when it was fetched, attempted_at when
  # a fetch was last tried whatever its outcome, and url the JWKS URL, found once.

  use GenServer

  alias AuthstarClient.{Error, StaticKeys}

  @ttl_ms 10 * 60 * 1000
  @cooldown_ms 30 * 1000
  @call_timeout 60_000

  @doc false
  def ttl_ms, do: @ttl_ms

  @doc false
  def cooldown_ms, do: @cooldown_ms

  # Options: :name (an atom, required), :url_for (a function of the row key answering
  # {:ok, url} or {:error, %Error{}}, run in the fetch's own process), :fetcher ({module,
  # opts} or module), :clock (a function answering milliseconds), :what (how errors name
  # the source).
  def start_link(opts) do
    name = Keyword.fetch!(opts, :name)
    GenServer.start_link(__MODULE__, opts, name: name)
  end

  @doc false
  def key(name, row_key, kid) do
    conf = config(name)
    now = conf.clock.()

    case cached(name, row_key, kid, now) do
      {:done, result} -> result
      :fetch -> call(name, {:fetch, row_key, kid})
    end
  rescue
    # The table is gone or was never made: the source is not running.
    ArgumentError ->
      refuse(
        "key source #{inspect(name)} is not running: add it to the application's supervision tree"
      )
  end

  defp config(name) do
    [{:config, conf}] = :ets.lookup(name, :config)
    conf
  end

  defp call(name, message) do
    GenServer.call(name, message, @call_timeout)
  catch
    :exit, reason ->
      refuse("key source #{inspect(name)} did not answer: #{Exception.format_exit(reason)}")
  end

  # cached answers from the table when no fetch is due, as {:done, result}, or :fetch.
  defp cached(table, row_key, kid, now) do
    case :ets.lookup(table, {:row, row_key}) do
      [{_, keys, fetched_at, attempted_at, url}] when is_map(keys) ->
        cond do
          now - fetched_at >= @ttl_ms ->
            :fetch

          Map.has_key?(keys, kid) ->
            {:done, {:ok, Map.fetch!(keys, kid)}}

          now - attempted_at < @cooldown_ms ->
            {:done,
             {:error,
              Error.new(
                :unknown_kid,
                "no key at #{url} has kid #{inspect(kid)} (fetched #{now - attempted_at} ms ago, within the cooldown)"
              )}}

          true ->
            :fetch
        end

      _ ->
        :fetch
    end
  end

  @impl GenServer
  def init(opts) do
    name = Keyword.fetch!(opts, :name)

    conf = %{
      clock: Keyword.get(opts, :clock, fn -> System.monotonic_time(:millisecond) end),
      url_for: Keyword.fetch!(opts, :url_for),
      fetcher: fetcher(Keyword.get(opts, :fetcher, AuthstarClient.JwksFetcher.Httpc))
    }

    table = :ets.new(name, [:named_table, :protected, :set, read_concurrency: true])
    :ets.insert(table, {:config, conf})
    {:ok, %{table: table, conf: conf, inflight: %{}, refs: %{}}}
  end

  defp fetcher({module, opts}) when is_atom(module) and is_list(opts), do: {module, opts}
  defp fetcher(module) when is_atom(module), do: {module, []}

  @impl GenServer
  def handle_call({:fetch, row_key, kid}, from, state) do
    now = state.conf.clock.()

    case cached(state.table, row_key, kid, now) do
      {:done, result} ->
        {:reply, result, state}

      :fetch ->
        case state.inflight do
          %{^row_key => waiters} ->
            {:noreply, put_in(state.inflight[row_key], [{from, kid} | waiters])}

          _ ->
            ref = start_fetch(state, row_key)

            {:noreply,
             %{
               state
               | inflight: Map.put(state.inflight, row_key, [{from, kid}]),
                 refs: Map.put(state.refs, ref, row_key)
             }}
        end
    end
  end

  defp start_fetch(state, row_key) do
    url = row_url(state.table, row_key)
    %{url_for: url_for, fetcher: {module, opts}} = state.conf

    {_pid, ref} =
      spawn_monitor(fn -> exit({:fetched, fetch(row_key, url, url_for, module, opts)}) end)

    ref
  end

  defp row_url(table, row_key) do
    case :ets.lookup(table, {:row, row_key}) do
      [{_, _, _, _, url}] -> url
      [] -> nil
    end
  end

  # fetch finds the URL when the row has none, fetches it, and parses the key set.
  defp fetch(row_key, nil, url_for, module, opts) do
    case url_for.(row_key) do
      {:ok, url} -> fetch(row_key, url, url_for, module, opts)
      {:error, %Error{} = error} -> {:error, nil, error}
    end
  end

  defp fetch(_row_key, url, _url_for, module, opts) do
    with {:ok, body} <- fetch_body(module, url, opts),
         {:ok, keys} <- parse(url, body) do
      {:ok, url, keys}
    else
      {:error, %Error{} = error} -> {:error, url, error}
    end
  end

  defp fetch_body(module, url, opts) do
    case module.fetch(url, opts) do
      {:ok, body} when is_binary(body) -> {:ok, body}
      {:error, why} -> refuse("fetch JWKS #{url}: #{why}")
    end
  end

  defp parse(url, body) do
    case StaticKeys.parse_jwks(body) do
      {:ok, keys} -> {:ok, keys}
      {:error, %Error{detail: detail}} -> refuse("JWKS #{url}: #{detail}")
    end
  end

  @impl GenServer
  def handle_info({:DOWN, ref, :process, _pid, reason}, state) do
    {row_key, refs} = Map.pop(state.refs, ref)
    {waiters, inflight} = Map.pop(state.inflight, row_key, [])
    now = state.conf.clock.()
    outcome = outcome(reason, row_key)
    record(state.table, row_key, outcome, now)

    for {from, kid} <- waiters, do: GenServer.reply(from, answer(outcome, kid))

    {:noreply, %{state | refs: refs, inflight: inflight}}
  end

  defp outcome({:fetched, outcome}, _row_key), do: outcome

  defp outcome(reason, row_key) do
    {:error, nil,
     Error.new(
       :key_resolution_failed,
       "fetch the key set of #{inspect(row_key)} failed: #{Exception.format_exit(reason)}"
     )}
  end

  # record writes a fetch's outcome to the table. A failure keeps the keys fetched before
  # it; a key set whose URL could not be found gets no row, so a tenant the resolver does
  # not know leaves nothing behind.
  defp record(table, row_key, {:ok, url, keys}, now),
    do: :ets.insert(table, {{:row, row_key}, keys, now, now, url})

  defp record(_table, _row_key, {:error, nil, _error}, _now), do: true

  defp record(table, row_key, {:error, url, _error}, now) do
    case :ets.lookup(table, {:row, row_key}) do
      [{key, keys, fetched_at, _, _}] -> :ets.insert(table, {key, keys, fetched_at, now, url})
      [] -> :ets.insert(table, {{:row, row_key}, nil, nil, now, url})
    end
  end

  defp answer({:ok, url, keys}, kid) do
    case Map.fetch(keys, kid) do
      {:ok, key} -> {:ok, key}
      :error -> {:error, Error.new(:unknown_kid, "no key at #{url} has kid #{inspect(kid)}")}
    end
  end

  defp answer({:error, _url, error}, _kid), do: {:error, error}

  defp refuse(detail), do: {:error, Error.new(:key_resolution_failed, detail)}
end
