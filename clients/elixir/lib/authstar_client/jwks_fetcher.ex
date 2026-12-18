defmodule AuthstarClient.JwksFetcher do
  @moduledoc """
  Fetches a JWKS document for `AuthstarClient.JwksKeys` and `AuthstarClient.PerTenantKeys`.

  The default, `AuthstarClient.JwksFetcher.Httpc`, uses OTP's `:httpc`. Give a source
  `fetcher: {module, opts}` to fetch another way; the source calls `c:fetch/2` with the URL
  and those options.
  """

  @doc "Fetches the document at `url`, answering its body or why it could not."
  @callback fetch(url :: String.t(), opts :: keyword()) ::
              {:ok, binary()} | {:error, String.t()}
end

defmodule AuthstarClient.JwksFetcher.Httpc do
  @moduledoc """
  Fetches a JWKS document over HTTPS with OTP's `:httpc`, verifying the server's certificate.

  The certificate is checked against the operating system's CA certificates
  (`:public_key.cacerts_get/0`) and the URL's host name. A document larger than 1 MiB, an
  answer other than 200, and a redirect are refused.

  Options:

    * `:cacerts` - the CA certificates to trust, as DER binaries, in place of the system's.
    * `:timeout` - milliseconds to connect and, again, to answer; 10 000 by default.
  """

  @behaviour AuthstarClient.JwksFetcher

  @max_bytes 1024 * 1024

  @impl AuthstarClient.JwksFetcher
  def fetch(url, opts) do
    with {:ok, cacerts} <- cacerts(opts) do
      timeout = Keyword.get(opts, :timeout, 10_000)

      ssl = [
        verify: :verify_peer,
        cacerts: cacerts,
        depth: 4,
        customize_hostname_check: [
          match_fun: :public_key.pkix_verify_hostname_match_fun(:https)
        ]
      ]

      request = {String.to_charlist(url), [{~c"accept", ~c"application/json"}]}
      http = [timeout: timeout, connect_timeout: timeout, ssl: ssl, autoredirect: false]

      case :httpc.request(:get, request, http, body_format: :binary) do
        {:ok, {{_, 200, _}, _headers, body}} when byte_size(body) <= @max_bytes -> {:ok, body}
        {:ok, {{_, 200, _}, _headers, _body}} -> {:error, "the document is larger than 1 MiB"}
        {:ok, {{_, status, _}, _headers, _body}} -> {:error, "status #{status}"}
        {:error, reason} -> {:error, inspect(reason)}
      end
    end
  end

  defp cacerts(opts) do
    case Keyword.fetch(opts, :cacerts) do
      {:ok, cacerts} ->
        {:ok, cacerts}

      :error ->
        try do
          {:ok, :public_key.cacerts_get()}
        rescue
          e ->
            {:error,
             "read the system's CA certificates: #{Exception.message(e)}; give the source fetcher: {AuthstarClient.JwksFetcher.Httpc, cacerts: [...]}"}
        end
    end
  end
end
