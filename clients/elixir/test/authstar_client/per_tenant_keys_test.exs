defmodule AuthstarClient.PerTenantKeysTest do
  @moduledoc false
  use ExUnit.Case, async: true

  alias AuthstarClient.{Error, JwksCache, KeySource, PerTenantKeys}
  alias AuthstarClient.Test.{FakeFetcher, HttpsServer}

  @dir Path.expand("../../../conformance", __DIR__)
  @jwks File.read!(Path.join(@dir, "jwks.json"))
  @valid @dir
         |> Path.join("vectors.json")
         |> File.read!()
         |> Jason.decode!()
         |> Map.fetch!("vectors")
         |> Enum.find(&(&1["name"] == "valid"))

  @domains %{"acme" => "acme.example", "globex" => "globex.example"}

  # start starts a PerTenantKeys with the fake fetcher and clock and a resolver that counts
  # its calls.
  defp start(context, opts \\ []) do
    agent = FakeFetcher.start()
    {clock, now} = FakeFetcher.clock()
    {:ok, calls} = Agent.start_link(fn -> [] end)

    resolver = fn tenant ->
      Agent.update(calls, &[tenant | &1])
      Map.fetch(@domains, tenant)
    end

    start_supervised!(
      {PerTenantKeys,
       Keyword.merge(
         [
           name: context.test,
           resolver: resolver,
           fetcher: {FakeFetcher, agent: agent},
           clock: now
         ],
         opts
       )}
    )

    %{keys: PerTenantKeys.source(context.test), agent: agent, clock: clock, calls: calls}
  end

  defp url(tenant), do: PerTenantKeys.jwks_url(Map.fetch!(@domains, tenant))

  test "builds the tenant's reserved authstar host" do
    assert PerTenantKeys.jwks_url("acme.example") ==
             "https://authstar.acme.example/.well-known/jwks.json"
  end

  test "fetches each tenant's own keys and caches them apart", context do
    %{keys: keys, agent: agent} = start(context)
    {acme, %{"k1" => acme_k1}} = FakeFetcher.jwks(["k1"])
    {globex, %{"k1" => globex_k1}} = FakeFetcher.jwks(["k1"])
    FakeFetcher.put(agent, url("acme"), {:ok, acme})
    FakeFetcher.put(agent, url("globex"), {:ok, globex})

    for _ <- 1..3 do
      assert {:ok, ^acme_k1} = KeySource.key(keys, "acme", "k1")
      assert {:ok, ^globex_k1} = KeySource.key(keys, "globex", "k1")
    end

    assert FakeFetcher.hits(agent, url("acme")) == 1
    assert FakeFetcher.hits(agent, url("globex")) == 1
  end

  test "asks the resolver once per tenant, across fetches", context do
    %{keys: keys, agent: agent, clock: clock, calls: calls} = start(context)
    {doc, _} = FakeFetcher.jwks(["k1"])
    FakeFetcher.put(agent, url("acme"), {:ok, doc})

    assert {:ok, _} = KeySource.key(keys, "acme", "k1")
    FakeFetcher.advance(clock, JwksCache.ttl_ms())
    assert {:ok, _} = KeySource.key(keys, "acme", "k1")

    assert FakeFetcher.hits(agent, url("acme")) == 2
    assert Agent.get(calls, & &1) == ["acme"]
  end

  test "refuses a tenant that is not one DNS label before resolving or fetching", context do
    %{keys: keys, calls: calls} = start(context)

    for tenant <- ["acme.example", "acme/x", "../acme", "Acme", "", "-acme", "acme-", "a b"] do
      assert {:error, %Error{reason: :missing_claim}} = KeySource.key(keys, tenant, "k1")
    end

    assert Agent.get(calls, & &1) == []
  end

  test "a tenant the resolver does not know is key_resolution_failed, and leaves no row",
       context do
    %{keys: keys, calls: calls} = start(context)

    for _ <- 1..2 do
      assert {:error, %Error{reason: :key_resolution_failed, detail: detail}} =
               KeySource.key(keys, "initech", "k1")

      assert detail =~ "initech"
    end

    assert Agent.get(calls, & &1) == ["initech", "initech"]
    assert :ets.info(context.test, :size) == 1
  end

  test "a JWKS URL that is not https:// is key_resolution_failed", context do
    %{keys: keys} = start(context, jwks_url: fn domain -> "http://#{domain}/jwks.json" end)

    assert {:error, %Error{reason: :key_resolution_failed, detail: detail}} =
             KeySource.key(keys, "acme", "k1")

    assert detail =~ "not https"
  end

  test "verifies a token of any tenant over HTTPS against that tenant's keys", context do
    server = HttpsServer.start()
    HttpsServer.put(server, "/acme.example/jwks.json", {200, @jwks})

    start_supervised!(
      {PerTenantKeys,
       name: context.test,
       resolver: &Map.fetch(@domains, &1),
       jwks_url: &HttpsServer.url(server, "/#{&1}/jwks.json"),
       fetcher: {AuthstarClient.JwksFetcher.Httpc, cacerts: server.cacerts}}
    )

    keys = PerTenantKeys.source(context.test)

    assert {:ok, claims} = PerTenantKeys.verify(@valid["token"], keys, at: @valid["at"])
    assert claims.tenant == "acme"
    assert HttpsServer.hits(server, "/acme.example/jwks.json") == 1
  end
end
