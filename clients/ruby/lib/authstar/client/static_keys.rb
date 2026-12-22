# frozen_string_literal: true

require "json"
require "openssl"

module Authstar
  module Client
    # Reads a JWKS document into ES256 public keys, and base64url, with Ruby's standard library alone.
    module JWKS
      BASE64URL = /\A[A-Za-z0-9_-]*\z/
      private_constant :BASE64URL

      module_function

      # The EC P-256 keys of a JWKS document, by +kid+, as portcullis serves it.
      #
      # +document+ is a JSON string or a parsed Hash. Entries of another key type or curve are left
      # out. A document that does not parse, or a P-256 entry whose point is not valid, raises an
      # Error with reason +key-resolution-failed+. The keys are built from each entry's +x+ and +y+.
      def parse(document)
        parsed = document.is_a?(String) ? parse_json(document) : document
        unless parsed.is_a?(Hash) && parsed["keys"].is_a?(Array)
          raise Error.new(Reason::KEY_RESOLUTION_FAILED, "parse JWKS: no keys array")
        end

        parsed["keys"].each_with_index.with_object({}) do |(entry, i), keys|
          next unless entry.is_a?(Hash) && entry["kty"] == "EC" && entry["crv"] == "P-256"

          kid = entry["kid"]
          unless kid.is_a?(String)
            raise Error.new(Reason::KEY_RESOLUTION_FAILED, "parse JWKS key #{i}: kid is not a string")
          end

          keys[kid.dup.freeze] = p256_key(entry["x"], entry["y"], "parse JWKS key #{i} (kid #{kid.inspect})")
        end.freeze
      end

      # The bytes a base64url segment with no padding holds, or nil when it is not base64url.
      def decode64url(segment)
        return nil unless segment.is_a?(String) && BASE64URL.match?(segment)

        padded = segment.tr("-_", "+/")
        padded += "=" * (-padded.length % 4)
        padded.unpack1("m0")
      rescue ArgumentError
        nil
      end

      # +bytes+ as base64url with no padding.
      def encode64url(bytes)
        [bytes].pack("m0").tr("+/", "-_").delete("=")
      end

      def parse_json(document)
        JSON.parse(document)
      rescue JSON::ParserError, EncodingError => e
        raise Error.new(Reason::KEY_RESOLUTION_FAILED, "parse JWKS: #{e.message}")
      end

      # A P-256 public key from a JWK's base64url +x+ and +y+, through a SubjectPublicKeyInfo.
      def p256_key(x64, y64, what)
        x = decode64url(x64)
        y = decode64url(y64)
        unless x&.bytesize == 32 && y&.bytesize == 32
          raise Error.new(Reason::KEY_RESOLUTION_FAILED, "#{what}: x and y are not 32-byte base64url")
        end

        spki = OpenSSL::ASN1::Sequence([
                                         OpenSSL::ASN1::Sequence([OpenSSL::ASN1::ObjectId("id-ecPublicKey"), OpenSSL::ASN1::ObjectId("prime256v1")]),
                                         OpenSSL::ASN1::BitString("\x04".b + x + y)
                                       ])
        OpenSSL::PKey.read(spki.to_der)
      rescue OpenSSL::PKey::PKeyError, OpenSSL::ASN1::ASN1Error => e
        raise Error.new(Reason::KEY_RESOLUTION_FAILED, "#{what}: not a P-256 point: #{e.message}")
      end
      private_class_method :parse_json, :p256_key
    end

    # A fixed key set, such as one read from a JWKS file at start-up: for tests, or to pin keys.
    #
    # Every key source answers +key_for(kid:, tenant:)+ with the OpenSSL::PKey::EC the token's +kid+
    # names, or raises an Error whose reason is +unknown-kid+ or +key-resolution-failed+. +tenant+ is
    # the token's unverified header +tenant+, for a per-tenant source to choose which tenant's keys
    # to look in; a source of one key set ignores it. A source is safe to call from several threads.
    class StaticKeys
      # A key source holding the keys of a JWKS document, a JSON string or a parsed Hash.
      def self.from_jwks(document)
        new(JWKS.parse(document))
      end

      # A key source holding +keys+, a Hash from kid to OpenSSL::PKey::EC.
      def initialize(keys)
        @keys = keys.to_h { |kid, key| [kid.dup.freeze, key] }.freeze
        freeze
      end

      # The key +kid+ names, or +unknown-kid+; +tenant+ is ignored.
      def key_for(kid:, tenant: nil) # rubocop:disable Lint/UnusedMethodArgument -- the key-source interface
        @keys.fetch(kid) { raise Error.new(Reason::UNKNOWN_KID, "no key has kid #{kid.inspect}") }
      end

      # The kids this source holds.
      def kids
        @keys.keys
      end
    end
  end
end
