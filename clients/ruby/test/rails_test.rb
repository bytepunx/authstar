# frozen_string_literal: true

require_relative "test_helper"
require "logger"
require "open3"
require "rbconfig"
require "action_controller/railtie"
require "rack/mock_request"
require "authstar/client/rails"

# A key source over the test keys whose keys cannot be read for the tenant +unreachable+, so that one
# application answers both a verified request and a 503.
class RailsTestKeys
  def initialize
    @keys = Authstar::Client::StaticKeys.from_jwks(TokenFactory.jwks)
  end

  def key_for(kid:, tenant:)
    if tenant == "unreachable"
      raise Authstar::Client::Error.new(Authstar::Client::Reason::KEY_RESOLUTION_FAILED, "fetch failed")
    end

    @keys.key_for(kid: kid, tenant: tenant)
  end
end

# The minimal Rails application the tests drive, configured as an upstream's config/application.rb is.
class RailsTestApp < Rails::Application
  config.eager_load = false
  config.secret_key_base = "0" * 64
  config.logger = Logger.new(nil)
  config.hosts.clear
  config.authstar.keys = -> { RailsTestKeys.new }
  config.authstar.tenant = "acme"
  config.authstar.exempt_paths = ["/up", "/open-admin"]
  config.authstar.clock = -> { TokenFactory::NOW }
end

# Controllers load after the application initializes, as Rails autoloads them.
RailsTestApp.initialize!

# Answers the claims the middleware verified.
class MeController < ActionController::API
  def show
    claims = authstar_claims
    render json: { email: claims.email, status: claims.enrichment_status, tenant: claims.tenant }
  end

  def up
    render json: { claims: authstar_claims.nil? ? nil : "set" }
  end
end

# A controller on ActionController::Base, behind a role.
class AdminController < ActionController::Base
  require_authstar_role "admin"

  def show
    render plain: "admin #{authstar_claims.email}"
  end
end

# A controller on ActionController::API, behind a permission, on one action only.
class BillingController < ActionController::API
  require_authstar_permission "billing:manage", only: :update

  def show
    render plain: "billing"
  end

  def update
    render plain: "updated"
  end
end

RailsTestApp.routes.draw do
  get "/me", to: "me#show"
  get "/up", to: "me#up"
  get "/admin", to: "admin#show"
  get "/open-admin", to: "admin#show"
  get "/billing", to: "billing#show"
  get "/billing/update", to: "billing#update"
end

class RailsTest < Minitest::Test
  include TokenFactory

  Client = Authstar::Client

  def get(path, token: nil, **headers)
    env = headers.transform_keys { |k| "HTTP_#{k.to_s.upcase}" }
    env["HTTP_AUTHORIZATION"] = "Bearer #{token}" if token
    ::Rack::MockRequest.new(RailsTestApp).get(path, env)
  end

  def degraded_token
    token(payload: payload(enrichmentStatus: "degraded", accountId: nil, organizationMemberships: [], roles: [],
                           permissions: [], usage: nil))
  end

  def admin_token
    token(payload: payload(roles: %w[member admin], permissions: ["billing:manage"]))
  end

  def assert_unauthorized(response, reason:)
    assert_equal 401, response.status
    challenge = reason ? 'Bearer error="invalid_token"' : "Bearer"

    assert_equal challenge, response.headers["www-authenticate"]
    expected = { "error" => "unauthorized" }
    expected["reason"] = reason if reason

    assert_equal expected, JSON.parse(response.body)
  end

  def assert_forbidden(response)
    assert_equal 403, response.status
    assert_equal({ "error" => "forbidden" }, JSON.parse(response.body))
  end

  def test_the_middleware_is_in_the_stack_from_rails_configuration
    assert_includes RailsTestApp.middleware.map(&:klass), Client::Rack
  end

  def test_valid_token_reaches_the_controller_with_its_claims
    response = get("/me", token: token)

    assert_equal 200, response.status
    assert_equal({ "email" => "ada@example.com", "status" => "ok", "tenant" => "acme" }, JSON.parse(response.body))
  end

  def test_degraded_token_reaches_the_controller
    response = get("/me", token: degraded_token)

    assert_equal 200, response.status
    assert_equal "degraded", JSON.parse(response.body)["status"]
  end

  def test_expired_token_is_unauthorized
    assert_unauthorized get("/me", token: token(payload: payload(exp: NOW - 6))), reason: "expired"
  end

  def test_wrong_tenant_token_is_unauthorized
    assert_unauthorized get("/me", token: token(header: header(tenant: "globex"))), reason: "wrong-tenant"
  end

  def test_missing_token_is_unauthorized_with_a_bearer_challenge
    assert_unauthorized get("/me"), reason: nil
  end

  def test_unreadable_keys_answer_service_unavailable
    response = get("/me", token: token(header: header(tenant: "unreachable")))

    assert_equal 503, response.status
    assert_nil response.headers["www-authenticate"]
  end

  def test_websocket_upgrade_with_a_valid_token_passes_the_middleware
    response = get("/me", token: token, upgrade: "websocket", connection: "Upgrade", sec_websocket_version: "13",
                          sec_websocket_key: "dGhlIHNhbXBsZSBub25jZQ==")

    assert_equal 200, response.status
    assert_equal "ada@example.com", JSON.parse(response.body)["email"]
  end

  def test_websocket_upgrade_without_a_token_is_unauthorized
    assert_unauthorized get("/me", upgrade: "websocket", connection: "Upgrade"), reason: nil
  end

  def test_exempt_path_passes_without_a_token
    response = get("/up")

    assert_equal 200, response.status
    assert_equal({ "claims" => nil }, JSON.parse(response.body))
  end

  def test_require_authstar_role_lets_the_role_through
    response = get("/admin", token: admin_token)

    assert_equal 200, response.status
    assert_equal "admin ada@example.com", response.body
  end

  def test_require_authstar_role_refuses_claims_without_the_role
    assert_forbidden get("/admin", token: token)
  end

  def test_require_authstar_role_refuses_a_degraded_token
    assert_forbidden get("/admin", token: degraded_token)
  end

  def test_require_authstar_role_answers_401_where_the_middleware_did_not_run
    assert_unauthorized get("/open-admin"), reason: nil
  end

  def test_require_authstar_permission_lets_the_permission_through
    response = get("/billing/update", token: admin_token)

    assert_equal 200, response.status
    assert_equal "updated", response.body
  end

  def test_require_authstar_permission_refuses_claims_without_the_permission
    assert_forbidden get("/billing/update", token: token)
  end

  def test_require_authstar_permission_refuses_a_degraded_token
    assert_forbidden get("/billing/update", token: degraded_token)
  end

  def test_require_authstar_permission_only_filters_the_actions_named
    response = get("/billing", token: degraded_token)

    assert_equal 200, response.status
    assert_equal "billing", response.body
  end

  def options(**settings)
    ActiveSupport::OrderedOptions.new.tap { |o| settings.each { |k, v| o[k] = v } }
  end

  def test_middleware_options_build_a_jwks_source_from_jwks_url
    args = Client::Railtie.middleware_options(options(jwks_url: "https://acme.example.com/.well-known/jwks.json",
                                                      tenant: "acme"))

    assert_instance_of Client::JwksKeys, args[:keys]
    assert_equal "https://acme.example.com/.well-known/jwks.json", args[:keys].url
    assert_equal({ tenant: "acme", exempt_paths: [] }, args.except(:keys))
  end

  def test_middleware_options_refuse_missing_keys
    error = assert_raises(ArgumentError) { Client::Railtie.middleware_options(options(tenant: "acme")) }

    assert_match(/config\.authstar\.keys/, error.message)
  end

  def test_middleware_options_refuse_a_missing_tenant
    error = assert_raises(ArgumentError) do
      Client::Railtie.middleware_options(options(keys: Client::StaticKeys.from_jwks(jwks)))
    end

    assert_match(/config\.authstar\.tenant/, error.message)
  end

  def test_middleware_options_refuse_keys_and_jwks_url_together
    settings = options(keys: Client::StaticKeys.from_jwks(jwks), jwks_url: "https://acme.example.com/j", tenant: "a")

    assert_raises(ArgumentError) { Client::Railtie.middleware_options(settings) }
  end

  def test_requiring_the_gem_after_rails_loads_the_railtie
    script = 'require "rails"; require "authstar/client"; print defined?(Authstar::Client::Railtie).inspect'
    out, err, status = Open3.capture3(RbConfig.ruby, "-I", File.expand_path("../lib", __dir__), "-e", script)

    assert_predicate status, :success?, err
    assert_equal '"constant"', out
  end

  def test_requiring_the_gem_without_rails_loads_no_railtie
    script = 'require "authstar/client"; print defined?(Authstar::Client::Railtie).inspect'
    out, err, status = Open3.capture3(RbConfig.ruby, "-I", File.expand_path("../lib", __dir__), "-e", script)

    assert_predicate status, :success?, err
    assert_equal "nil", out
  end
end
