# frozen_string_literal: true

require "json"

module Authstar
  module Client
    # Rack middleware that verifies the internal JWT on every request, for any Rack application:
    # Rails, Sinatra, Hanami, Roda, and the rest.
    #
    #   use Authstar::Client::Rack, keys: Authstar::Client::JwksKeys.new(url), tenant: "acme"
    #
    # It reads the +Authorization: Bearer+ token and answers as clients/conformance/README.md's
    # middleware answers say: 401, with +WWW-Authenticate: Bearer+, when the token is missing or
    # refused; 503 when the keys cannot be read. A degraded token reaches the application with its
    # claims. A WebSocket upgrade request is verified as any other request. The verified Claims are
    # put in the Rack env under +env_key+, read with Rack.claims(env).
    class Rack
      # Where the verified Claims are put in the Rack env by default.
      ENV_KEY = "authstar.claims"
      # Where the Error of a refused token is put in the Rack env, for an outer middleware to log.
      ERROR_KEY = "authstar.error"

      # The claims the middleware verified for +env+'s request, or nil when it verified none.
      def self.claims(env, env_key: ENV_KEY)
        env[env_key]
      end

      # The token of +env+'s +Authorization: Bearer+ header, the scheme matched in any case, or nil
      # when there is none or it is empty.
      def self.bearer_token(env)
        scheme, token = env["HTTP_AUTHORIZATION"].to_s.strip.split(/\s+/, 2)
        return nil unless scheme&.casecmp?("Bearer")

        token = token.to_s.strip
        token.empty? ? nil : token
      end

      # The Rack response for a refused request: +error+ is the Error of a refused token, or nil
      # when the request carried none. The body is JSON naming the error and the contract's reason
      # code, never the error's detail.
      def self.refusal(error)
        status = error ? error.http_status : 401
        body = { "error" => status == 503 ? "unavailable" : "unauthorized" }
        body["reason"] = error.reason if error
        headers = { "content-type" => "application/json" }
        headers["www-authenticate"] = error ? 'Bearer error="invalid_token"' : "Bearer" if status == 401
        [status, headers, [JSON.generate(body)]]
      end

      # +keys+ is a key source, such as JwksKeys, PerTenantKeys, or StaticKeys. +tenant+ is the
      # tenant the upstream serves, ANY_TENANT with a per-tenant key source, or a callable given the
      # Rack env that returns either. Requests whose path is in +exempt_paths+, such as +/_health+,
      # pass unverified. +clock+, a callable returning a Time or seconds since the epoch, sets the
      # time to verify at; the system clock when nil.
      def initialize(app, keys:, tenant:, exempt_paths: [], env_key: ENV_KEY, clock: nil)
        unless tenant.respond_to?(:call) || tenant.is_a?(String) || tenant.equal?(ANY_TENANT)
          raise ArgumentError, "tenant is #{tenant.inspect}, want a String, ANY_TENANT, or a callable"
        end

        @app = app
        @keys = keys
        @tenant = tenant
        @exempt_paths = exempt_paths.map(&:to_s).freeze
        @env_key = env_key
        @clock = clock
      end

      # Verifies the request's token, then calls the application, or answers the refusal.
      def call(env)
        return @app.call(env) if @exempt_paths.include?(env["PATH_INFO"])

        token = self.class.bearer_token(env)
        return self.class.refusal(nil) if token.nil?

        begin
          env[@env_key] = Client.verify_internal_jwt(token, keys: @keys, expected_tenant: tenant_for(env),
                                                            now: @clock&.call)
        rescue Error => e
          env[ERROR_KEY] = e
          return self.class.refusal(e)
        end
        @app.call(env)
      end

      private

      def tenant_for(env)
        @tenant.respond_to?(:call) ? @tenant.call(env) : @tenant
      end
    end
  end
end
