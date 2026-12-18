defmodule AuthstarClient.PerTenantKeys do
  @moduledoc """
  The key source of a service that serves every tenant at its own address, such as tower,
  keep, or herald.

  It reads the token's unverified header `tenant` only to choose which tenant's keys to
  try, as `kid` chooses the key. A `tenant` that is not one DNS label is refused as
  `:missing_claim` before anything is resolved or fetched. Otherwise the caller's resolver
  answers the tenant's domain, once per tenant, and the source fetches
  `https://authstar.<domain>/.well-known/jwks.json` with a cache per tenant under the rules
  `AuthstarClient.JwksKeys` keeps. A tenant the resolver does not know is
  `:key_resolution_failed`.

  The resolver must refuse every tenant the service does not serve. Each tenant it answers
  gets a cache row and its own fetches, kept for the life of the source, so a resolver that
  answers any label, such as one built on a wildcard domain, lets forged headers add a row
  and an outbound fetch per label.

      children = [
        {AuthstarClient.PerTenantKeys,
         name: MyApp.TenantKeys, resolver: &MyApp.Tenants.domain/1}
      ]

      keys = AuthstarClient.PerTenantKeys.source(MyApp.TenantKeys)
      AuthstarClient.PerTenantKeys.verify(token, keys)

  Options:

    * `:name` - the atom the source is registered under, required.
    * `:resolver` - a function of a tenant answering `{:ok, domain}`, or `{:error, why}` or
      `:error` for a tenant it does not know, required.
    * `:jwks_url` - a function of a domain answering its JWKS URL, which must be
      `https://`; `jwks_url/1` by default.
    * `:fetcher` and `:clock` - as `AuthstarClient.JwksKeys` takes them.
  """

  @behaviour AuthstarClient.KeySource

  alias AuthstarClient.{Error, JwksCache, JwksKeys}

  @type t :: %__MODULE__{name: atom()}

  defstruct [:name]

  @tenant_label ~r/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/

  @doc "Returns a child specification that starts the source with `opts`."
  @spec child_spec(keyword()) :: Supervisor.child_spec()
  def child_spec(opts) do
    %{id: {__MODULE__, Keyword.fetch!(opts, :name)}, start: {__MODULE__, :start_link, [opts]}}
  end

  @doc "Starts the source."
  @spec start_link(keyword()) :: GenServer.on_start()
  def start_link(opts) do
    name = JwksKeys.name!(opts)
    resolver = Keyword.fetch!(opts, :resolver)
    jwks_url = Keyword.get(opts, :jwks_url, &jwks_url/1)

    unless is_function(resolver, 1),
      do: raise(ArgumentError, "the source's :resolver must be a function of one tenant")

    unless is_function(jwks_url, 1),
      do: raise(ArgumentError, "the source's :jwks_url must be a function of one domain")

    opts
    |> Keyword.take([:fetcher, :clock])
    |> Keyword.merge(name: name, url_for: &url_for(&1, resolver, jwks_url))
    |> JwksCache.start_link()
  end

  @doc "Returns the key source of the running source registered as `name`."
  @spec source(atom()) :: t()
  def source(name) when is_atom(name), do: %__MODULE__{name: name}

  @doc "Returns the JWKS URL of the tenant whose domain is `domain`: its reserved `authstar` host."
  @spec jwks_url(String.t()) :: String.t()
  def jwks_url(domain), do: "https://authstar." <> domain <> "/.well-known/jwks.json"

  @doc """
  Verifies a token of any tenant against that tenant's own keys and returns its claims;
  `claims.tenant` names the tenant.

  It is `AuthstarClient.verify_internal_jwt/4` with `any_tenant: true`: a token's signature,
  made with its own tenant's key, binds it to that tenant, so there is no fixed tenant to
  expect. `opts` are as that function takes them.
  """
  @spec verify(String.t(), t(), keyword()) ::
          {:ok, AuthstarClient.Claims.t()} | {:error, Error.t()}
  def verify(token, %__MODULE__{} = keys, opts \\ []),
    do: AuthstarClient.verify_internal_jwt(token, keys, nil, Keyword.put(opts, :any_tenant, true))

  @impl AuthstarClient.KeySource
  def key(%__MODULE__{name: name}, tenant, kid) do
    if is_binary(tenant) and Regex.match?(@tenant_label, tenant) do
      JwksCache.key(name, tenant, kid)
    else
      {:error, Error.new(:missing_claim, "header tenant #{inspect(tenant)} is not one DNS label")}
    end
  end

  defp url_for(tenant, resolver, jwks_url) do
    with {:ok, domain} <- resolve(resolver, tenant),
         url = jwks_url.(domain),
         :ok <- check_url(tenant, url) do
      {:ok, url}
    end
  end

  defp resolve(resolver, tenant) do
    case resolver.(tenant) do
      {:ok, domain} when is_binary(domain) and domain != "" ->
        {:ok, domain}

      {:ok, other} ->
        refuse("resolve the domain of tenant #{inspect(tenant)}: answered #{inspect(other)}")

      other ->
        refuse(
          "resolve the domain of tenant #{inspect(tenant)}: the resolver does not know it (#{inspect(other)})"
        )
    end
  end

  defp check_url(tenant, url) do
    case JwksKeys.check_url(url) do
      :ok -> :ok
      {:error, why} -> refuse("JWKS source of tenant #{inspect(tenant)}: #{why}")
    end
  end

  defp refuse(detail), do: {:error, Error.new(:key_resolution_failed, detail)}
end
