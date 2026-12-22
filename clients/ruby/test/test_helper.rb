# frozen_string_literal: true

require "json"
require "openssl"
require "minitest/autorun"
require "authstar/client"

# Mints ES256 tokens and JWKS documents with keys made for the tests.
module TokenFactory
  KEY = OpenSSL::PKey::EC.generate("prime256v1")
  OTHER_KEY = OpenSSL::PKey::EC.generate("prime256v1")
  KID = "test-kid"
  NOW = 1_767_225_600

  module_function

  def b64(bytes)
    Authstar::Client::JWKS.encode64url(bytes)
  end

  # The JWK of +key+'s public half.
  def jwk(key, kid)
    point = key.public_key.to_bn.to_s(2)
    { "kty" => "EC", "crv" => "P-256", "alg" => "ES256", "use" => "sig", "kid" => kid,
      "x" => b64(point.byteslice(1, 32)), "y" => b64(point.byteslice(33, 32)) }
  end

  def jwks(*entries)
    { "keys" => entries.empty? ? [jwk(KEY, KID)] : entries }
  end

  def payload(**overrides)
    base = {
      "sub" => "ada@example.com", "idp" => "dex", "identityHash" => "hash-1", "enrichmentStatus" => "ok",
      "accountId" => "acct-1", "organizationMemberships" => [{ "organizationId" => "org-1", "roles" => ["owner"] }],
      "roles" => ["member"], "permissions" => ["tenant:manage"], "usage" => { "calls" => [1, 2] },
      "iat" => NOW - 10, "exp" => NOW + 50
    }
    base.merge(overrides.transform_keys(&:to_s)).compact
  end

  def header(**overrides)
    base = { "alg" => "ES256", "typ" => "JWT", "kid" => KID, "tenant" => "acme" }
    base.merge(overrides.transform_keys(&:to_s)).compact
  end

  # A compact JWT of +header+ and +payload+, signed by +key+ in JOSE's raw r || s form.
  def token(header: self.header, payload: self.payload, key: KEY)
    input = "#{b64(JSON.generate(header))}.#{b64(JSON.generate(payload))}"
    der = key.sign("SHA256", input)
    r, s = OpenSSL::ASN1.decode(der).value.map { |i| i.value.to_s(2).rjust(32, "\x00".b) }
    "#{input}.#{b64(r + s)}"
  end
end
