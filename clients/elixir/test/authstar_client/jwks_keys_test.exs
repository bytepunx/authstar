defmodule AuthstarClient.JwksKeysTest do
  @moduledoc false
  use ExUnit.Case, async: true

  alias AuthstarClient.{Error, JwksCache, JwksKeys, KeySource}
  alias AuthstarClient.Test.{FakeFetcher, HttpsServer}

  @dir Path.expand("../../../conformance", __DIR__)
  @jwks File.read!(Path.join(@dir, "jwks.json"))
  @valid @dir
         |> Path.join("vectors.json")
         |> File.read!()
         |> Jason.decode!()
         |> Map.fetch!("vectors")
         |> Enum.find(&(&1["name"] == "valid"))

  @url "https://acme.example/.well-known/jwks.json"

  # start starts a JwksKeys under the test's supervisor with the fake fetcher and clock.
  defp start(context, opts \\ []) do
    agent = FakeFetcher.start()
    {clock, now} = FakeFetcher.clock()
    fetcher = {FakeFetcher, Keyword.merge([agent: agent], Keyword.get(opts, :fetcher, []))}

    start_supervised!(
      {JwksKeys, name: context.test, url: @url, fetcher: fetcher, clock: now},
      id: context.test
    )

    %{keys: JwksKeys.source(context.test), agent: agent, clock: clock}
  end

  describe "over HTTPS" do
    test "verifies a token with keys fetched from a server whose certificate it trusts",
         context do
      server = HttpsServer.start()
      HttpsServer.put(server, "/.well-known/jwks.json", {200, @jwks})

      start_supervised!(
        {JwksKeys,
         name: context.test,
         url: HttpsServer.url(server, "/.well-known/jwks.json"),
         fetcher: {AuthstarClient.JwksFetcher.Httpc, cacerts: server.cacerts}}
      )

      keys = JwksKeys.source(context.test)

      for _ <- 1..3 do
        assert {:ok, claims} =
                 AuthstarClient.verify_internal_jwt(@valid["token"], keys, "acme",
                   at: @valid["at"]
                 )

        assert claims.tenant == "acme"
      end

      assert HttpsServer.hits(server, "/.well-known/jwks.json") == 1
    end

    @tag capture_log: true
    test "refuses a server whose certificate it does not trust", context do
      server = HttpsServer.start()
      HttpsServer.put(server, "/jwks", {200, @jwks})
      other_ca = Keyword.fetch!(HttpsServer.cert_data().client_config, :cacerts)

      start_supervised!(
        {JwksKeys,
         name: context.test,
         url: HttpsServer.url(server, "/jwks"),
         fetcher: {AuthstarClient.JwksFetcher.Httpc, cacerts: other_ca}}
      )

      assert {:error, %Error{reason: :key_resolution_failed}} =
               KeySource.key(JwksKeys.source(context.test), "acme", "any")

      assert HttpsServer.hits(server, "/jwks") == 0
    end

    test "a status other than 200 is key_resolution_failed", context do
      server = HttpsServer.start()
      HttpsServer.put(server, "/jwks", {500, "oops"})

      start_supervised!(
        {JwksKeys,
         name: context.test,
         url: HttpsServer.url(server, "/jwks"),
         fetcher: {AuthstarClient.JwksFetcher.Httpc, cacerts: server.cacerts}}
      )

      assert {:error, %Error{reason: :key_resolution_failed, detail: detail}} =
               KeySource.key(JwksKeys.source(context.test), "acme", "any")

      assert detail =~ "status 500"
    end
  end

  test "refuses a URL that is not https:// when it starts", context do
    for url <- ["http://acme.example/.well-known/jwks.json", "acme.example/jwks", "https://"] do
      assert_raise ArgumentError, ~r/not https/, fn ->
        JwksKeys.start_link(name: context.test, url: url)
      end
    end
  end

  test "answers from the cache for 10 minutes, then fetches again", context do
    %{keys: keys, agent: agent, clock: clock} = start(context)
    {doc, %{"k1" => point}} = FakeFetcher.jwks(["k1"])
    FakeFetcher.put(agent, @url, {:ok, doc})

    assert {:ok, ^point} = KeySource.key(keys, "acme", "k1")
    FakeFetcher.advance(clock, JwksCache.ttl_ms() - 1)
    assert {:ok, ^point} = KeySource.key(keys, "acme", "k1")
    assert FakeFetcher.hits(agent, @url) == 1

    FakeFetcher.advance(clock, 1)
    assert {:ok, ^point} = KeySource.key(keys, "acme", "k1")
    assert FakeFetcher.hits(agent, @url) == 2
  end

  test "picks up a rotation on a new kid once the cooldown has passed", context do
    %{keys: keys, agent: agent, clock: clock} = start(context)
    {old, _} = FakeFetcher.jwks(["k1"])
    {new, %{"k2" => k2}} = FakeFetcher.jwks(["k2"])
    FakeFetcher.put(agent, @url, {:ok, old})
    assert {:ok, _} = KeySource.key(keys, "acme", "k1")

    FakeFetcher.put(agent, @url, {:ok, new})
    FakeFetcher.advance(clock, JwksCache.cooldown_ms())
    assert {:ok, ^k2} = KeySource.key(keys, "acme", "k2")
    assert FakeFetcher.hits(agent, @url) == 2
  end

  test "answers an unknown kid from the cache within the cooldown", context do
    %{keys: keys, agent: agent, clock: clock} = start(context)
    {doc, _} = FakeFetcher.jwks(["k1"])
    FakeFetcher.put(agent, @url, {:ok, doc})

    assert {:error, %Error{reason: :unknown_kid}} = KeySource.key(keys, "acme", "forged-1")
    assert FakeFetcher.hits(agent, @url) == 1

    FakeFetcher.advance(clock, JwksCache.cooldown_ms() - 1)

    for kid <- ["forged-2", "forged-3"] do
      assert {:error, %Error{reason: :unknown_kid}} = KeySource.key(keys, "acme", kid)
    end

    assert FakeFetcher.hits(agent, @url) == 1

    FakeFetcher.advance(clock, 1)
    assert {:error, %Error{reason: :unknown_kid}} = KeySource.key(keys, "acme", "forged-4")
    assert FakeFetcher.hits(agent, @url) == 2
  end

  test "a failed fetch is key_resolution_failed, and the keys before it stay", context do
    %{keys: keys, agent: agent, clock: clock} = start(context)

    FakeFetcher.put(agent, @url, {:error, "connection refused"})

    assert {:error, %Error{reason: :key_resolution_failed, detail: detail}} =
             KeySource.key(keys, "acme", "k1")

    assert detail =~ "connection refused"

    {doc, %{"k1" => point}} = FakeFetcher.jwks(["k1"])
    FakeFetcher.put(agent, @url, {:ok, doc})
    assert {:ok, ^point} = KeySource.key(keys, "acme", "k1")

    FakeFetcher.put(agent, @url, {:error, "timeout"})
    FakeFetcher.advance(clock, JwksCache.cooldown_ms())

    assert {:error, %Error{reason: :key_resolution_failed}} =
             KeySource.key(keys, "acme", "k2")

    assert {:ok, ^point} = KeySource.key(keys, "acme", "k1")
  end

  test "a document that does not parse is key_resolution_failed", context do
    %{keys: keys, agent: agent} = start(context)
    FakeFetcher.put(agent, @url, {:ok, "<html>"})

    assert {:error, %Error{reason: :key_resolution_failed}} =
             KeySource.key(keys, "acme", "k1")
  end

  test "concurrent callers that miss the cache share one fetch", context do
    %{keys: keys, agent: agent} = start(context, fetcher: [delay: 200])
    {doc, %{"k1" => point}} = FakeFetcher.jwks(["k1"])
    FakeFetcher.put(agent, @url, {:ok, doc})

    results =
      1..50
      |> Task.async_stream(fn _ -> KeySource.key(keys, "acme", "k1") end, max_concurrency: 50)
      |> Enum.map(fn {:ok, result} -> result end)

    assert Enum.all?(results, &(&1 == {:ok, point}))
    assert FakeFetcher.hits(agent, @url) == 1
  end

  test "a source that is not running is key_resolution_failed" do
    assert {:error, %Error{reason: :key_resolution_failed, detail: detail}} =
             KeySource.key(JwksKeys.source(:no_such_source), "acme", "k1")

    assert detail =~ "not running"
  end
end
