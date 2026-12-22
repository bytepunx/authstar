# frozen_string_literal: true

require "net/http"
require "openssl"
require "uri"

module Authstar
  module Client
    # A key source for one JWKS URL, such as +https://<tenant-host>/.well-known/jwks.json+, as
    # clients/conformance/README.md's "The JWKS key source" gives the rules.
    #
    # A key is answered from the cache for 10 minutes after the fetch that brought it. A +kid+ the
    # cache lacks is fetched for once more, unless the last fetch was within 30 seconds, so a key
    # rotation needs no restart and forged +kid+s cannot make it fetch on every request. A failed
    # fetch, or a document that does not parse, is +key-resolution-failed+, never +unknown-kid+, and
    # is not tried again within those 30 seconds either.
    #
    # It is safe to call from several threads, as under Puma: a key the cache holds is answered
    # without waiting on a fetch in progress, and threads that miss together share one fetch.
    class JwksKeys
      # How long a key is answered from the cache after the fetch that brought it, in seconds.
      CACHE_SECONDS = 600
      # How long after a fetch an unknown +kid+ is answered from the cache, not fetched for.
      COOLDOWN_SECONDS = 30
      # How long a fetch may take to connect, and to read, before it is +key-resolution-failed+.
      DEFAULT_TIMEOUT_SECONDS = 5

      # The JWKS URL this source fetches.
      attr_reader :url

      # A key source for +url+, which must be +https://+; anything else raises ArgumentError.
      #
      # +cert_store+ is the OpenSSL::X509::Store the fetch verifies the host with, such as one that
      # trusts a private CA; the system's trust store by default. +timeout+ bounds the connect and the
      # read, in seconds. +fetcher+ replaces the HTTPS fetch: it is called with the URL and returns the
      # document's body, raising on failure. +clock+ returns monotonic seconds.
      def initialize(url, cert_store: nil, timeout: DEFAULT_TIMEOUT_SECONDS, fetcher: nil, clock: nil)
        unless url.is_a?(String) && url.start_with?("https://")
          raise ArgumentError, "authstar: JWKS URL #{url.inspect} is not https://; give the tenant host's https URL"
        end

        @url = url.dup.freeze
        @fetcher = fetcher || HttpsFetcher.new(cert_store: cert_store, timeout: timeout)
        @clock = clock || -> { Process.clock_gettime(Process::CLOCK_MONOTONIC) }
        @state = Mutex.new
        @fetching = Mutex.new
        @keys = {}.freeze
        @fetched_at = nil
        @tried_at = nil
        @failure = nil
      end

      # The key +kid+ names; +tenant+ is ignored.
      def key_for(kid:, tenant: nil) # rubocop:disable Lint/UnusedMethodArgument -- the key-source interface
        found = lookup(kid)
        return found unless found.equal?(FETCH)

        @fetching.synchronize do
          found = lookup(kid)
          return found unless found.equal?(FETCH)

          fetch_and_store(kid)
        end
      end

      # The answer of a cache lookup that needs a fetch.
      FETCH = Object.new.freeze
      private_constant :FETCH

      private

      def lookup(kid)
        now = @clock.call
        @state.synchronize do
          fresh = !@fetched_at.nil? && now - @fetched_at < CACHE_SECONDS
          return @keys[kid] if fresh && @keys.key?(kid)

          if !@tried_at.nil? && now - @tried_at < COOLDOWN_SECONDS
            raise Error.new(Reason::KEY_RESOLUTION_FAILED, "#{@failure} (not retried yet)") unless @failure.nil?
            raise unknown(kid) if fresh
          end
          FETCH
        end
      end

      def fetch_and_store(kid)
        at = @clock.call
        document = begin
          @fetcher.call(@url)
        rescue StandardError => e
          raise failed(at, "fetch #{@url}: #{e.class}: #{e.message}")
        end
        keys = begin
          JWKS.parse(document)
        rescue Error => e
          raise failed(at, "#{@url}: #{e.detail}")
        end
        @state.synchronize do
          @keys = keys
          @fetched_at = at
          @tried_at = at
          @failure = nil
        end
        keys.fetch(kid) { raise unknown(kid) }
      end

      def failed(at, why)
        @state.synchronize do
          @tried_at = at
          @failure = why
        end
        Error.new(Reason::KEY_RESOLUTION_FAILED, why)
      end

      def unknown(kid)
        Error.new(Reason::UNKNOWN_KID, "no key in #{@url} has kid #{kid.inspect}")
      end

      # Fetches a JWKS document over HTTPS with Net::HTTP, verifying the host's certificate.
      class HttpsFetcher
        def initialize(cert_store:, timeout:)
          @cert_store = cert_store
          @timeout = timeout
        end

        # The body of a GET of +url+; raises on a status other than 2xx.
        def call(url)
          uri = URI.parse(url)
          http = Net::HTTP.new(uri.host, uri.port)
          http.use_ssl = true
          http.verify_mode = OpenSSL::SSL::VERIFY_PEER
          http.cert_store = @cert_store unless @cert_store.nil?
          http.open_timeout = @timeout
          http.read_timeout = @timeout
          http.write_timeout = @timeout
          response = http.start { |h| h.request(Net::HTTP::Get.new(uri, "Accept" => "application/json")) }
          raise "GET #{url} answered #{response.code}" unless response.is_a?(Net::HTTPSuccess)

          response.body.to_s
        end
      end
      private_constant :HttpsFetcher
    end
  end
end
