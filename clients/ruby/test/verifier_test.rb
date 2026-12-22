# frozen_string_literal: true

require_relative "test_helper"

class VerifierTest < Minitest::Test
  include TokenFactory

  Client = Authstar::Client
  Reason = Authstar::Client::Reason

  def keys
    @keys ||= Client::StaticKeys.from_jwks(jwks)
  end

  def verify(token, tenant: "acme", now: NOW, keys: self.keys)
    Client.verify_internal_jwt(token, keys: keys, expected_tenant: tenant, now: now)
  end

  def assert_refused(reason, token, **opts)
    err = assert_raises(Client::Error) { verify(token, **opts) }
    assert_equal reason, err.reason
    err
  end

  def test_valid_token_returns_frozen_claims
    claims = verify(token)

    assert_equal "ada@example.com", claims.email
    assert_equal "ada@example.com", claims.sub
    assert_equal "acme", claims.tenant
    assert_equal :ok, claims.enrichment_status
    assert_predicate claims, :ok?
    refute_predicate claims, :degraded?
    assert_equal ["member"], claims.roles
    assert_equal ["tenant:manage"], claims.permissions
    assert_equal "org-1", claims.organization_memberships.first.organization_id
    assert_equal({ "calls" => [1, 2] }, claims.usage)
    assert_predicate claims, :frozen?
    [claims.roles, claims.permissions, claims.organization_memberships, claims.usage, claims.usage["calls"],
     claims.organization_memberships.first, claims.organization_memberships.first.roles, claims.sub].each do |v|
      assert_predicate v, :frozen?
    end
  end

  def test_degraded_token_returns_claims_and_raises_nothing
    claims = verify(token(payload: payload(enrichmentStatus: "degraded", accountId: nil, roles: nil,
                                           permissions: nil, organizationMemberships: nil, usage: nil)))

    assert_predicate claims, :degraded?
    assert_empty claims.roles
    assert_empty claims.permissions
    assert_empty claims.organization_memberships
    assert_nil claims.account_id
  end

  def test_roles_and_permissions_stay_apart
    claims = verify(token(payload: payload(roles: ["editor"], permissions: ["billing:manage"])))

    assert_equal ["editor"], claims.roles
    assert_equal ["billing:manage"], claims.permissions
  end

  def test_any_tenant_accepts_the_token_tenant
    claims = verify(token(header: header(tenant: "globex")), tenant: Client::ANY_TENANT)

    assert_equal "globex", claims.tenant
  end

  def test_wrong_tenant
    err = assert_refused(Reason::WRONG_TENANT, token, tenant: "globex")

    assert_equal 401, err.http_status
  end

  def test_expired_beyond_leeway_and_accepted_inside_it
    exp = NOW - 100
    expired = token(payload: payload(exp: exp))

    assert_equal exp, verify(expired, now: exp + 5).exp
    assert_refused(Reason::EXPIRED, expired, now: exp + 6)
  end

  def test_now_takes_a_time
    assert_equal "acme", verify(token, now: Time.at(NOW)).tenant
  end

  def test_wrong_algorithm_is_refused_before_any_key_is_looked_up
    no_keys = Object.new
    def no_keys.key_for(**) = raise("looked up")

    %w[HS256 none RS256].each do |alg|
      assert_refused(Reason::WRONG_ALGORITHM, token(header: header(alg: alg)), keys: no_keys)
    end
  end

  def test_unknown_kid
    assert_refused(Reason::UNKNOWN_KID, token(header: header(kid: "other")))
    assert_refused(Reason::UNKNOWN_KID, token(header: header(kid: nil)))
    assert_refused(Reason::UNKNOWN_KID, token(header: header(kid: 7)))
  end

  def test_signature_from_another_key
    assert_refused(Reason::SIGNATURE_INVALID, token(key: OTHER_KEY))
  end

  def test_signature_of_the_wrong_length
    head, body, = token.split(".")

    assert_refused(Reason::SIGNATURE_INVALID, "#{head}.#{body}.#{b64("short")}")
  end

  def test_missing_or_mistyped_claims
    cases = [
      { header: header(tenant: nil) }, { header: header(tenant: "") }, { header: header(tenant: 3) },
      { payload: payload(sub: nil) }, { payload: payload(idp: nil) }, { payload: payload(identityHash: nil) },
      { payload: payload(enrichmentStatus: nil) }, { payload: payload(enrichmentStatus: "partial") },
      { payload: payload(exp: nil) }, { payload: payload(exp: "soon") }, { payload: payload(exp: 1.5) },
      { payload: payload(iat: "now") }, { payload: payload(roles: "admin") }, { payload: payload(roles: [1]) },
      { payload: payload(permissions: {}) }, { payload: payload(accountId: 5) }, { payload: payload(apiKeyId: []) },
      { payload: payload(isNewAccount: "yes") }, { payload: payload(organizationMemberships: [{ "roles" => [] }]) },
      { payload: payload(organizationMemberships: {}) }
    ]
    cases.each do |c|
      assert_refused(Reason::MISSING_CLAIM, token(**c))
    end
  end

  def test_malformed
    good = token
    head, body, sig = good.split(".")
    ["", "a.b", "#{good}.x", "#{head}.#{body}.#{sig}.", "#{b64("not json")}.#{body}.#{sig}",
     "#{head}.#{b64("[1]")}.#{sig}", "#{head}.#{body}.@@@", "#{head}!.#{body}.#{sig}",
     "#{b64("\xff\xfe".b)}.#{body}.#{sig}"].each do |bad|
      assert_refused(Reason::MALFORMED, bad)
    end
    err = assert_raises(Client::Error) { verify(nil) }
    assert_equal Reason::MALFORMED, err.reason
  end

  def test_key_source_failure_is_key_resolution_failed
    broken = Object.new
    def broken.key_for(**) = raise(IOError, "connection refused")

    err = assert_refused(Reason::KEY_RESOLUTION_FAILED, token, keys: broken)
    assert_equal 503, err.http_status
  end

  def test_key_source_receives_kid_and_unverified_tenant
    seen = []
    source = Object.new
    source.define_singleton_method(:key_for) do |kid:, tenant:|
      seen << [kid, tenant]
      KEY
    end
    verify(token(header: header(tenant: "globex")), tenant: Client::ANY_TENANT, keys: source)

    assert_equal [[KID, "globex"]], seen
  end

  def test_expected_tenant_must_be_a_string_or_any_tenant
    assert_raises(ArgumentError) { verify(token, tenant: nil) }
  end

  def test_static_keys_from_a_json_string_and_unknown_entries
    other = { "kty" => "RSA", "kid" => "rsa", "n" => "x", "e" => "AQAB" }
    source = Client::StaticKeys.from_jwks(JSON.generate(jwks(jwk(KEY, KID), other)))

    assert_equal [KID], source.kids
    assert_equal "acme", verify(token, keys: source).tenant
  end

  def test_static_keys_refuse_a_bad_document
    ["not json", "[]", '{"keys": {}}'].each do |doc|
      err = assert_raises(Client::Error) { Client::StaticKeys.from_jwks(doc) }
      assert_equal Reason::KEY_RESOLUTION_FAILED, err.reason
    end
    bad_point = jwk(KEY, KID).merge("y" => b64("\x00".b * 32))
    err = assert_raises(Client::Error) { Client::StaticKeys.from_jwks(jwks(bad_point)) }
    assert_equal Reason::KEY_RESOLUTION_FAILED, err.reason
    no_kid = jwk(KEY, KID).merge("kid" => nil)
    assert_raises(Client::Error) { Client::StaticKeys.from_jwks(jwks(no_kid)) }
  end

  def test_error_carries_reason_status_and_message
    err = Client::Error.new(Reason::EXPIRED, "token expired at 1")

    assert_equal "authstar: expired: token expired at 1", err.message
    assert_equal 401, err.http_status
    assert_raises(ArgumentError) { Client::Error.new("nope") }
  end

  def test_claims_to_contract_h_uses_portcullis_names
    h = verify(token(payload: payload(isNewAccount: true, apiKeyId: "key-1"))).to_contract_h

    assert_equal "hash-1", h["identityHash"]
    assert_equal [{ "organizationId" => "org-1", "roles" => ["owner"] }], h["organizationMemberships"]
    assert(h["isNewAccount"])
    assert_equal "key-1", h["apiKeyId"]
    assert_equal "ok", h["enrichmentStatus"]
  end
end
