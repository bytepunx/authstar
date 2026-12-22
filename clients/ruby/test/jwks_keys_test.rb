# frozen_string_literal: true

require_relative "test_helper"

# A fetcher that serves documents in turn, counting its calls, as a JWKS host would.
class FakeFetcher
  attr_reader :calls, :urls

  def initialize(*answers, delay: 0)
    @answers = answers
    @calls = 0
    @urls = []
    @delay = delay
    @lock = Mutex.new
  end

  def call(url)
    answer = @lock.synchronize do
      @calls += 1
      @urls << url
      @answers.length > 1 ? @answers.shift : @answers.first
    end
    sleep(@delay) if @delay.positive?
    raise answer if answer.is_a?(Exception)

    answer.is_a?(String) ? answer : JSON.generate(answer)
  end
end

# A clock the test moves by hand.
class FakeClock
  attr_accessor :now

  def initialize
    @now = 1000.0
  end

  def call = @now
end

# The JWKS key source: HTTPS only, a 10-minute cache, a refetch on an unknown kid, a 30-second cooldown.
class JwksKeysTest < Minitest::Test
  include TokenFactory

  URL = "https://acme.example.com/.well-known/jwks.json"

  def setup
    @clock = FakeClock.new
  end

  def keys_with(fetcher)
    Authstar::Client::JwksKeys.new(URL, fetcher: fetcher, clock: @clock)
  end

  def assert_reason(reason, &)
    err = assert_raises(Authstar::Client::Error, &)
    assert_equal reason, err.reason
    err
  end

  def test_refuses_a_url_that_is_not_https
    ["http://acme.example.com/.well-known/jwks.json", "acme.example.com", "", nil].each do |url|
      assert_raises(ArgumentError) { Authstar::Client::JwksKeys.new(url) }
    end
  end

  def test_answers_a_key_from_the_document_it_fetched
    fetcher = FakeFetcher.new(jwks)
    key = keys_with(fetcher).key_for(kid: KID, tenant: "acme")

    assert_equal KEY.public_key.to_bn, key.public_key.to_bn
    assert_equal [URL], fetcher.urls
  end

  def test_answers_from_the_cache_within_ten_minutes
    fetcher = FakeFetcher.new(jwks)
    keys = keys_with(fetcher)
    keys.key_for(kid: KID, tenant: "acme")
    @clock.now += 599
    keys.key_for(kid: KID, tenant: "acme")

    assert_equal 1, fetcher.calls
  end

  def test_fetches_again_after_ten_minutes
    fetcher = FakeFetcher.new(jwks)
    keys = keys_with(fetcher)
    keys.key_for(kid: KID, tenant: "acme")
    @clock.now += 600
    keys.key_for(kid: KID, tenant: "acme")

    assert_equal 2, fetcher.calls
  end

  def test_fetches_again_on_an_unknown_kid_after_the_cooldown
    rotated = jwks(jwk(KEY, KID), jwk(OTHER_KEY, "next"))
    fetcher = FakeFetcher.new(jwks, rotated)
    keys = keys_with(fetcher)
    keys.key_for(kid: KID, tenant: "acme")
    @clock.now += 30
    key = keys.key_for(kid: "next", tenant: "acme")

    assert_equal OTHER_KEY.public_key.to_bn, key.public_key.to_bn
    assert_equal 2, fetcher.calls
  end

  def test_answers_an_unknown_kid_from_the_cache_within_the_cooldown
    fetcher = FakeFetcher.new(jwks)
    keys = keys_with(fetcher)
    keys.key_for(kid: KID, tenant: "acme")
    @clock.now += 29
    3.times { assert_reason("unknown-kid") { keys.key_for(kid: "forged", tenant: "acme") } }

    assert_equal 1, fetcher.calls
  end

  def test_an_unknown_kid_after_a_fresh_fetch_is_unknown_kid
    fetcher = FakeFetcher.new(jwks)

    assert_reason("unknown-kid") { keys_with(fetcher).key_for(kid: "forged", tenant: "acme") }
  end

  def test_a_failed_fetch_is_key_resolution_failed_and_not_retried_within_the_cooldown
    fetcher = FakeFetcher.new(RuntimeError.new("connection refused"), jwks)
    keys = keys_with(fetcher)
    err = assert_reason("key-resolution-failed") { keys.key_for(kid: KID, tenant: "acme") }
    assert_equal 503, err.http_status
    @clock.now += 29
    assert_reason("key-resolution-failed") { keys.key_for(kid: KID, tenant: "acme") }
    assert_equal 1, fetcher.calls

    @clock.now += 1
    keys.key_for(kid: KID, tenant: "acme")
    assert_equal 2, fetcher.calls
  end

  def test_a_document_that_does_not_parse_is_key_resolution_failed
    ["not json", "[]", { "keys" => "nope" }].each do |document|
      assert_reason("key-resolution-failed") { keys_with(FakeFetcher.new(document)).key_for(kid: KID, tenant: "acme") }
    end
  end

  def test_a_failed_refetch_keeps_no_stale_answer_as_unknown_kid
    fetcher = FakeFetcher.new(jwks, RuntimeError.new("timeout"))
    keys = keys_with(fetcher)
    keys.key_for(kid: KID, tenant: "acme")
    @clock.now += 30

    assert_reason("key-resolution-failed") { keys.key_for(kid: "next", tenant: "acme") }
  end

  def test_threads_that_miss_together_share_one_fetch
    fetcher = FakeFetcher.new(jwks, delay: 0.2)
    keys = keys_with(fetcher)
    threads = Array.new(8) { Thread.new { keys.key_for(kid: KID, tenant: "acme") } }
    results = threads.map(&:value)

    assert_equal 1, fetcher.calls
    assert(results.all? { |key| key.public_key.to_bn == KEY.public_key.to_bn })
  end

  def test_a_cached_key_is_answered_while_a_fetch_is_in_progress
    fetcher = FakeFetcher.new(jwks, jwks(jwk(KEY, KID), jwk(OTHER_KEY, "next")), delay: 0.5)
    keys = keys_with(fetcher)
    keys.key_for(kid: KID, tenant: "acme")
    @clock.now += 30
    slow = Thread.new { keys.key_for(kid: "next", tenant: "acme") }
    sleep 0.1
    started = Process.clock_gettime(Process::CLOCK_MONOTONIC)
    keys.key_for(kid: KID, tenant: "acme")

    assert_operator Process.clock_gettime(Process::CLOCK_MONOTONIC) - started, :<, 0.3
    slow.value
  end

  def test_verifies_a_token_with_the_keys_it_fetched
    keys = keys_with(FakeFetcher.new(jwks))
    claims = Authstar::Client.verify_internal_jwt(token, keys: keys, expected_tenant: "acme", now: NOW)

    assert_equal "ada@example.com", claims.email
  end
end
