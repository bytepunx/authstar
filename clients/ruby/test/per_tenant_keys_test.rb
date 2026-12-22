# frozen_string_literal: true

require_relative "test_helper"
require_relative "jwks_keys_test" # FakeFetcher and FakeClock

# The per-tenant key source: the header tenant guarded, the resolver asked, one JWKS source per tenant.
class PerTenantKeysTest < Minitest::Test
  include TokenFactory

  DIR = File.expand_path("../../conformance", __dir__)
  CONFORMANCE_JWKS = File.read(File.join(DIR, "jwks.json"))
  VECTORS = JSON.parse(File.read(File.join(DIR, "vectors.json"))).fetch("vectors")

  def setup
    @clock = FakeClock.new
    @asked = []
  end

  def keys_with(fetcher, domains = { "acme" => "acme.example" })
    resolver = lambda do |tenant|
      @asked << tenant
      domains[tenant]
    end
    Authstar::Client::PerTenantKeys.new(resolver, fetcher: fetcher, clock: @clock)
  end

  def assert_reason(reason, &)
    err = assert_raises(Authstar::Client::Error, &)
    assert_equal reason, err.reason
    err
  end

  def test_fetches_the_tenant_s_reserved_authstar_host
    fetcher = FakeFetcher.new(jwks)
    key = keys_with(fetcher).key_for(kid: KID, tenant: "acme")

    assert_equal KEY.public_key.to_bn, key.public_key.to_bn
    assert_equal ["https://authstar.acme.example/.well-known/jwks.json"], fetcher.urls
  end

  def test_a_tenant_that_is_not_one_dns_label_is_missing_claim_before_the_resolver_is_asked
    fetcher = FakeFetcher.new(jwks)
    keys = keys_with(fetcher)
    ["", "Acme", "acme.evil.com", "acme/x", "-acme", "acme-", "a" * 64, "acme\n", nil, 7].each do |tenant|
      assert_reason("missing-claim") { keys.key_for(kid: KID, tenant: tenant) }
    end

    assert_empty @asked
    assert_equal 0, fetcher.calls
  end

  def test_a_tenant_the_resolver_does_not_know_is_key_resolution_failed_and_asked_again
    fetcher = FakeFetcher.new(jwks)
    keys = keys_with(fetcher, {})
    2.times { assert_reason("key-resolution-failed") { keys.key_for(kid: KID, tenant: "acme") } }

    assert_equal %w[acme acme], @asked
    assert_equal 0, fetcher.calls
  end

  def test_a_resolver_that_raises_is_key_resolution_failed
    keys = Authstar::Client::PerTenantKeys.new(->(_) { raise "tower is down" }, fetcher: FakeFetcher.new(jwks))
    err = assert_reason("key-resolution-failed") { keys.key_for(kid: KID, tenant: "acme") }

    assert_match(/tower is down/, err.detail)
  end

  def test_a_domain_that_would_not_stay_a_plain_host_is_key_resolution_failed
    fetcher = FakeFetcher.new(jwks)
    ["", "evil.com/x", "evil.com:8443", "user@evil.com", "evil.com#", "evil .com", "-evil.com", 42].each do |domain|
      keys = keys_with(fetcher, { "acme" => domain })
      assert_reason("key-resolution-failed") { keys.key_for(kid: KID, tenant: "acme") }
    end

    assert_equal 0, fetcher.calls
  end

  def test_keeps_one_source_per_tenant
    fetcher = FakeFetcher.new(jwks)
    keys = keys_with(fetcher, { "acme" => "acme.example", "globex" => "globex.example" })
    2.times do
      keys.key_for(kid: KID, tenant: "acme")
      keys.key_for(kid: KID, tenant: "globex")
    end

    assert_equal %w[acme globex], @asked
    assert_equal ["https://authstar.acme.example/.well-known/jwks.json",
                  "https://authstar.globex.example/.well-known/jwks.json"], fetcher.urls
  end

  def test_threads_on_a_new_tenant_keep_one_source
    fetcher = FakeFetcher.new(jwks, delay: 0.1)
    keys = keys_with(fetcher)
    Array.new(8) { Thread.new { keys.key_for(kid: KID, tenant: "acme") } }.each(&:join)
    keys.key_for(kid: KID, tenant: "acme")

    assert_equal 1, fetcher.calls
  end

  def test_refuses_a_resolver_that_cannot_be_called
    assert_raises(ArgumentError) { Authstar::Client::PerTenantKeys.new("acme.example") }
  end

  def test_verifies_a_conformance_vector_for_any_tenant
    vector = VECTORS.find { |v| v.fetch("name") == "valid" }
    keys = keys_with(FakeFetcher.new(CONFORMANCE_JWKS))
    claims = Authstar::Client.verify_internal_jwt(vector.fetch("token"), keys: keys,
                                                                         expected_tenant: Authstar::Client::ANY_TENANT,
                                                                         now: vector.fetch("at"))

    assert_equal vector.fetch("claims"), claims.to_contract_h
    assert_equal "acme", claims.tenant
  end

  def test_a_token_for_another_tenant_is_checked_against_that_tenant_s_keys
    keys = keys_with(FakeFetcher.new(jwks(jwk(OTHER_KEY, KID))), { "globex" => "globex.example" })
    forged = token(header: header(tenant: "globex"))

    assert_reason("signature-invalid") do
      Authstar::Client.verify_internal_jwt(forged, keys: keys, expected_tenant: Authstar::Client::ANY_TENANT, now: NOW)
    end
  end
end
