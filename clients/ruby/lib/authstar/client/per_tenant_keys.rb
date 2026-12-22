# frozen_string_literal: true

module Authstar
  module Client
    # A key source over every tenant's JWKS, at +https://authstar.<domain>/.well-known/jwks.json+,
    # for a service that serves every tenant at its own address, such as tower, keep, or herald, as
    # clients/conformance/README.md's "The per-tenant key source" gives the rules.
    #
    # Verify with it and ANY_TENANT as the expected tenant: the key set it answers from is the one of
    # the tenant the token's header names, and the signature covers that header, so a token that
    # verifies is its tenant's own; Claims#tenant names the tenant.
    #
    # A header +tenant+ that is not one DNS label is +missing-claim+, before the resolver is asked or
    # a URL is built. The resolver is called with the tenant and answers its domain, such as
    # +acme.example+, or nil for a tenant it does not know. A tenant it answers nil for, or raises
    # on, or answers with something that is not a plain domain, is +key-resolution-failed+ and is
    # asked about again next time, so a tenant created later is found.
    #
    # The resolver must refuse every tenant the service does not serve. Each tenant it answers gets
    # a cache row and its own fetches, kept for the life of the source, so a resolver that answers
    # any label, such as one built on a wildcard domain, lets forged headers add a row and an
    # outbound fetch per label.
    #
    # Each tenant gets its own JwksKeys, cached as that source says, with the +cert_store+,
    # +timeout+, +fetcher+, and +clock+ given here. It is safe to call from several threads.
    class PerTenantKeys
      # What a header +tenant+ must be, whole, before it is used to resolve a domain.
      TENANT_LABEL = /\A[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\z/
      # What a resolver's domain must be, whole, so that it stays a plain host in the JWKS URL.
      DOMAIN = /\A[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\z/i

      # A key source asking +resolver+, a callable from tenant to domain or nil, for each tenant's
      # domain; the keyword arguments are passed to each tenant's JwksKeys.
      def initialize(resolver, cert_store: nil, timeout: JwksKeys::DEFAULT_TIMEOUT_SECONDS, fetcher: nil, clock: nil)
        raise ArgumentError, "authstar: the resolver must respond to call" unless resolver.respond_to?(:call)

        @resolver = resolver
        @options = { cert_store: cert_store, timeout: timeout, fetcher: fetcher, clock: clock }.freeze
        @lock = Mutex.new
        @sources = {}
      end

      # The key +kid+ names in +tenant+'s key set.
      def key_for(kid:, tenant:)
        unless tenant.is_a?(String) && TENANT_LABEL.match?(tenant)
          raise Error.new(Reason::MISSING_CLAIM, "header tenant #{tenant.inspect} is not one DNS label")
        end

        source = @lock.synchronize { @sources[tenant] } || source_for(tenant, resolve(tenant))
        source.key_for(kid: kid, tenant: tenant)
      end

      private

      def resolve(tenant)
        domain = begin
          @resolver.call(tenant)
        rescue StandardError => e
          raise Error.new(Reason::KEY_RESOLUTION_FAILED, "resolve tenant #{tenant.inspect}: #{e.class}: #{e.message}")
        end
        if domain.nil?
          raise Error.new(Reason::KEY_RESOLUTION_FAILED,
                          "resolve tenant #{tenant.inspect}: the resolver does not know it")
        end
        unless domain.is_a?(String) && domain.length <= 253 && DOMAIN.match?(domain)
          raise Error.new(Reason::KEY_RESOLUTION_FAILED,
                          "resolve tenant #{tenant.inspect}: the resolver answered #{domain.inspect}, not a domain")
        end

        domain.downcase
      end

      def source_for(tenant, domain)
        source = JwksKeys.new("https://authstar.#{domain}/.well-known/jwks.json", **@options)
        @lock.synchronize { @sources[tenant] ||= source }
      end
    end
  end
end
