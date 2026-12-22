# frozen_string_literal: true

require "json"
require "rails/railtie"
require "active_support/concern"
require "active_support/ordered_options"
# client.rb loads this file at its end when Rails is loaded; required by hand, this file loads it.
require_relative "../client" unless defined?(Authstar::Client) && Authstar::Client.respond_to?(:verify_internal_jwt)

module Authstar
  module Client
    # Configures Authstar::Client::Rack from Rails configuration and gives controllers the claims and
    # role and permission filters. +require "authstar/client"+ loads it when Rails is loaded first, as
    # Bundler.require does in a Rails application; +require "authstar/client/rails"+ loads it by hand.
    #
    #   # config/application.rb, or an initializer
    #   config.authstar.jwks_url = "https://acme.example.com/.well-known/jwks.json"
    #   config.authstar.tenant = "acme"
    #   config.authstar.exempt_paths = ["/up"]
    #
    # The middleware goes last in the application's stack, right before the routes, so the session,
    # cookies, and exception pages run before it, and every route is verified.
    class Railtie < ::Rails::Railtie
      # The keys config.authstar takes, beside +enabled+.
      OPTIONS = %i[keys jwks_url tenant exempt_paths env_key clock].freeze

      config.authstar = ActiveSupport::OrderedOptions.new
      config.authstar.enabled = true
      config.authstar.exempt_paths = []

      # After config/initializers, so that an initializer may set config.authstar.
      initializer "authstar.middleware", after: :load_config_initializers do |app|
        options = app.config.authstar
        app.config.middleware.use(Authstar::Client::Rack, **Railtie.middleware_options(options)) if options.enabled
      end

      initializer "authstar.controller" do
        ActiveSupport.on_load(:action_controller_base) { include Authstar::Client::Controller }
        ActiveSupport.on_load(:action_controller_api) { include Authstar::Client::Controller }
      end

      # The keyword arguments Authstar::Client::Rack takes, read from config.authstar.
      #
      # +keys+ is a key source, or a callable that returns one, called once here; +jwks_url+ makes a
      # JwksKeys instead. +tenant+ is a String, ANY_TENANT, or a callable given the Rack env. Raises
      # ArgumentError, naming the setting, when either is missing, so the application does not boot
      # unverified.
      def self.middleware_options(options)
        keys = keys_from(options)
        tenant = options[:tenant]
        if tenant.nil?
          raise ArgumentError, "authstar: config.authstar.tenant is not set; set the tenant this application " \
                               "serves, or Authstar::Client::ANY_TENANT with a PerTenantKeys"
        end

        args = { keys: keys, tenant: tenant, exempt_paths: Array(options[:exempt_paths]) }
        args[:env_key] = options[:env_key] if options[:env_key]
        args[:clock] = options[:clock] if options[:clock]
        args
      end

      def self.keys_from(options)
        keys = options[:keys]
        url = options[:jwks_url]
        raise ArgumentError, "authstar: set config.authstar.keys or config.authstar.jwks_url, not both" if keys && url
        return JwksKeys.new(url) if url

        keys = keys.call if keys.respond_to?(:call) && !keys.respond_to?(:key_for)
        unless keys.respond_to?(:key_for)
          raise ArgumentError, "authstar: config.authstar.keys is #{keys.inspect}; set it to a key source " \
                               "(JwksKeys, PerTenantKeys, StaticKeys), or set config.authstar.jwks_url, " \
                               "or set config.authstar.enabled = false"
        end

        keys
      end
      private_class_method :keys_from
    end

    # Included into every Rails controller: +authstar_claims+, and the +require_authstar_role+ and
    # +require_authstar_permission+ filters.
    #
    # The filters answer 403 when the claims lack the role or permission, so a degraded token, whose
    # lists are empty, is refused by them; and 401, with +WWW-Authenticate: Bearer+, when the request
    # has no claims, because the middleware does not cover its path.
    module Controller
      extend ActiveSupport::Concern

      included do
        helper_method :authstar_claims if respond_to?(:helper_method)
      end

      # Filters a controller declares.
      module ClassMethods
        # Refuses a request whose claims do not hold +role+ in +roles+; +options+ are before_action's,
        # such as +only:+.
        def require_authstar_role(role, **options)
          before_action(**options) { authstar_require(:roles, role.to_s) }
        end

        # Refuses a request whose claims do not hold +permission+ in +permissions+; +options+ are
        # before_action's, such as +only:+.
        def require_authstar_permission(permission, **options)
          before_action(**options) { authstar_require(:permissions, permission.to_s) }
        end
      end

      # The claims the middleware verified for this request, or nil when it verified none.
      def authstar_claims
        Authstar::Client::Rack.claims(request.env, env_key: authstar_env_key)
      end

      private

      def authstar_env_key
        ::Rails.application.config.authstar.env_key || Authstar::Client::Rack::ENV_KEY
      end

      def authstar_require(list, value)
        claims = authstar_claims
        return authstar_render(*Authstar::Client::Rack.refusal(nil)) if claims.nil?
        return if claims.public_send(list).include?(value)

        authstar_render(403, { "content-type" => "application/json" }, [JSON.generate({ "error" => "forbidden" })])
      end

      def authstar_render(status, headers, body)
        headers.each { |name, value| response.set_header(name, value) unless name == "content-type" }
        render body: body.join, status: status, content_type: headers["content-type"]
      end
    end
  end
end
