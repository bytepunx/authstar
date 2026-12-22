# frozen_string_literal: true

require_relative "client/version"
require_relative "client/errors"
require_relative "client/claims"
require_relative "client/static_keys"
require_relative "client/verifier"

module Authstar
  # Verifies the internal JWT portcullis forwards to its upstreams, as clients/conformance/README.md
  # gives the contract: ES256, the key chosen by +kid+, +exp+ enforced with 5 seconds of leeway, and
  # the token's tenant checked. A degraded token is returned as claims, never refused.
  module Client
    autoload :JwksKeys, "authstar/client/jwks_keys"
    autoload :PerTenantKeys, "authstar/client/per_tenant_keys"
    autoload :Rack, "authstar/client/rack"

    # Verifies portcullis's internal JWT and returns its frozen Claims.
    #
    # +keys+ is a key source, such as StaticKeys, answering +key_for(kid:, tenant:)+. A token for a
    # tenant other than +expected_tenant+ is +wrong-tenant+, unless it is ANY_TENANT. A refusal
    # raises Error with the contract's reason code; a degraded token is returned as claims, never
    # raised. +now+ verifies at that time instead of the clock's, as a Time or seconds since the epoch.
    def self.verify_internal_jwt(token, keys:, expected_tenant:, now: nil)
      Verifier.verify(token, keys: keys, expected_tenant: expected_tenant, now: now)
    end
  end
end

# The Rails integration loads only under Rails, which a Rails application loads before Bundler.require.
require_relative "client/rails" if defined?(Rails::Railtie)
