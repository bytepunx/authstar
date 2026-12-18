defmodule AuthstarClient.Test.FakeFetcher do
  @moduledoc false
  # An AuthstarClient.JwksFetcher for the key sources' tests: answers from an Agent what
  # `put/3` set for a URL, counts the fetches of each URL, and waits `:delay` ms first.

  @behaviour AuthstarClient.JwksFetcher

  def start do
    {:ok, agent} = Agent.start_link(fn -> %{answers: %{}, hits: %{}} end)
    agent
  end

  def put(agent, url, answer), do: Agent.update(agent, &put_in(&1.answers[url], answer))

  def hits(agent, url), do: Agent.get(agent, &Map.get(&1.hits, url, 0))

  @impl true
  def fetch(url, opts) do
    agent = Keyword.fetch!(opts, :agent)
    if delay = opts[:delay], do: Process.sleep(delay)

    Agent.get_and_update(agent, fn state ->
      answer = Map.get(state.answers, url, {:error, "no answer set for #{url}"})
      {answer, put_in(state.hits[url], Map.get(state.hits, url, 0) + 1)}
    end)
  end

  @doc "Returns a JWKS document holding a new P-256 key under each kid, and the keys' points."
  def jwks(kids) do
    keys =
      for kid <- kids, into: %{} do
        {point, _private} = :crypto.generate_key(:ecdh, :secp256r1)
        {kid, point}
      end

    doc = %{
      "keys" =>
        for {kid, <<4, x::binary-32, y::binary-32>>} <- keys do
          %{
            "kty" => "EC",
            "crv" => "P-256",
            "alg" => "ES256",
            "use" => "sig",
            "kid" => kid,
            "x" => Base.url_encode64(x, padding: false),
            "y" => Base.url_encode64(y, padding: false)
          }
        end
    }

    {Jason.encode!(doc), keys}
  end

  @doc "Returns a clock the test moves: an Agent of milliseconds, and the function reading it."
  def clock do
    {:ok, agent} = Agent.start_link(fn -> 1_000_000 end)
    {agent, fn -> Agent.get(agent, & &1) end}
  end

  def advance(agent, ms), do: Agent.update(agent, &(&1 + ms))
end
