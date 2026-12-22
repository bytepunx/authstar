# frozen_string_literal: true

require_relative "test_helper"
require "rack"
require "rack/lint"
require "rack/mock_request"

class RackTest < Minitest::Test
  include TokenFactory

  Client = Authstar::Client
  Middleware = Authstar::Client::Rack

  # A key source whose keys cannot be read.
  class UnreadableKeys
    def key_for(kid:, tenant:)
      raise Client::Error.new(Client::Reason::KEY_RESOLUTION_FAILED, "fetch failed for #{tenant}/#{kid}")
    end
  end

  # The application behind the middleware: answers the email of the claims it was given.
  INNER = lambda do |env|
    claims = Middleware.claims(env)
    body = claims ? "#{claims.email} #{claims.enrichment_status}" : "no claims"
    [200, { "content-type" => "text/plain" }, [body]]
  end

  def app(keys: Client::StaticKeys.from_jwks(jwks), tenant: "acme", **)
    ::Rack::Lint.new(Middleware.new(::Rack::Lint.new(INNER), keys: keys, tenant: tenant, clock: -> { NOW }, **))
  end

  def get(path = "/me", token: nil, app: self.app, **headers)
    env = headers.transform_keys { |k| "HTTP_#{k.to_s.upcase}" }
    env["HTTP_AUTHORIZATION"] = "Bearer #{token}" if token
    ::Rack::MockRequest.new(app).get(path, env)
  end

  def assert_unauthorized(response, reason:, challenge: 'Bearer error="invalid_token"')
    assert_equal 401, response.status
    assert_equal challenge, response.headers["www-authenticate"]
    expected = { "error" => "unauthorized" }
    expected["reason"] = reason if reason

    assert_equal expected, JSON.parse(response.body)
  end

  def test_valid_token_reaches_the_app_with_its_claims
    response = get(token: token)

    assert_equal 200, response.status
    assert_equal "ada@example.com ok", response.body
  end

  def test_claims_are_put_in_the_env_frozen
    seen = nil
    inner = lambda do |env|
      seen = env
      [204, {}, []]
    end
    middleware = Middleware.new(inner, keys: Client::StaticKeys.from_jwks(jwks), tenant: "acme", clock: -> { NOW })
    ::Rack::MockRequest.new(middleware).get("/me", "HTTP_AUTHORIZATION" => "Bearer #{token}")

    claims = seen[Middleware::ENV_KEY]

    assert_instance_of Client::Claims, claims
    assert_predicate claims, :frozen?
    assert_equal "acme", claims.tenant
  end

  def test_degraded_token_reaches_the_app
    degraded = payload(enrichmentStatus: "degraded", accountId: nil, organizationMemberships: [], roles: [],
                       permissions: [], usage: nil)
    response = get(token: token(payload: degraded))

    assert_equal 200, response.status
    assert_equal "ada@example.com degraded", response.body
  end

  def test_expired_token_is_unauthorized
    assert_unauthorized get(token: token(payload: payload(exp: NOW - 6))), reason: "expired"
  end

  def test_wrong_tenant_is_unauthorized
    assert_unauthorized get(token: token(header: header(tenant: "globex"))), reason: "wrong-tenant"
  end

  def test_missing_token_is_unauthorized_with_a_bare_challenge
    assert_unauthorized get, reason: nil, challenge: "Bearer"
  end

  def test_non_bearer_scheme_is_a_missing_token
    assert_unauthorized get(authorization: "Basic YWRhOnB3"), reason: nil, challenge: "Bearer"
  end

  def test_bearer_scheme_is_matched_in_any_case
    response = get(authorization: "bearer #{token}")

    assert_equal 200, response.status
  end

  def test_bad_signature_is_unauthorized
    assert_unauthorized get(token: token(key: OTHER_KEY)), reason: "signature-invalid"
  end

  def test_unreadable_keys_are_unavailable_without_a_challenge
    response = get(token: token, app: app(keys: UnreadableKeys.new))

    assert_equal 503, response.status
    assert_nil response.headers["www-authenticate"]
    assert_equal({ "error" => "unavailable", "reason" => "key-resolution-failed" }, JSON.parse(response.body))
  end

  def test_refusal_puts_the_error_in_the_env
    seen = {}
    middleware = Middleware.new(INNER, keys: Client::StaticKeys.from_jwks(jwks), tenant: "acme", clock: -> { NOW })
    middleware.call(seen.merge!("PATH_INFO" => "/me", "HTTP_AUTHORIZATION" => "Bearer #{token(key: OTHER_KEY)}"))

    assert_equal "signature-invalid", seen[Middleware::ERROR_KEY].reason
    assert_nil seen[Middleware::ENV_KEY]
  end

  def test_websocket_upgrade_with_a_valid_token_reaches_the_app
    response = get("/feed", token: token, upgrade: "websocket", connection: "Upgrade")

    assert_equal 200, response.status
    assert_equal "ada@example.com ok", response.body
  end

  def test_websocket_upgrade_without_a_token_is_unauthorized
    response = get("/feed", upgrade: "websocket", connection: "Upgrade")

    assert_unauthorized response, reason: nil, challenge: "Bearer"
  end

  def test_exempt_path_passes_without_a_token
    response = get("/_health", app: app(exempt_paths: ["/_health"]))

    assert_equal 200, response.status
    assert_equal "no claims", response.body
  end

  def test_any_tenant_accepts_each_tenants_own_token
    response = get(token: token(header: header(tenant: "globex")), app: app(tenant: Client::ANY_TENANT))

    assert_equal 200, response.status
  end

  def test_tenant_may_be_chosen_per_request
    tenant = ->(env) { env["HTTP_HOST"].split(".").first }
    response = get(token: token, app: app(tenant: tenant), host: "acme.example.com")

    assert_equal 200, response.status
  end

  def test_rejects_a_tenant_that_is_not_a_string_any_tenant_or_callable
    assert_raises(ArgumentError) { Middleware.new(INNER, keys: Client::StaticKeys.from_jwks(jwks), tenant: :acme) }
  end

  def test_an_error_the_app_raises_is_not_answered_as_a_refusal
    inner = ->(_env) { raise Client::Error, Client::Reason::MALFORMED }
    middleware = Middleware.new(inner, keys: Client::StaticKeys.from_jwks(jwks), tenant: "acme", clock: -> { NOW })

    assert_raises(Client::Error) { middleware.call("PATH_INFO" => "/me", "HTTP_AUTHORIZATION" => "Bearer #{token}") }
  end

  def test_vector_tokens_verify_through_the_middleware
    vectors = JSON.parse(File.read(File.expand_path("../../conformance/vectors.json", __dir__)))["vectors"]
    keys = Client::StaticKeys.from_jwks(File.read(File.expand_path("../../conformance/jwks.json", __dir__)))
    vectors.each do |v|
      middleware = Middleware.new(INNER, keys: keys, tenant: v["tenant"], clock: -> { v["at"] })
      status, = middleware.call("PATH_INFO" => "/me", "HTTP_AUTHORIZATION" => "Bearer #{v["token"]}")

      assert_equal v["claims"] ? 200 : 401, status, v["name"]
    end
  end
end
