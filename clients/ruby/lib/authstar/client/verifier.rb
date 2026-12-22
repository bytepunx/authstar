# frozen_string_literal: true

require "json"
require "openssl"

module Authstar
  module Client
    # How many seconds past +exp+ a token is still accepted.
    LEEWAY_SECONDS = 5

    # Pass as the expected tenant to accept a token of any tenant.
    #
    # For a per-tenant key source, whose keys already belong to the tenant the token's header names,
    # so that a service serving every tenant verifies with no fixed tenant. The tenant is then read
    # from Claims#tenant.
    ANY_TENANT = Object.new.tap do |any|
      def any.inspect = "Authstar::Client::ANY_TENANT"
      def any.to_s = inspect
    end.freeze

    # Verifies portcullis's internal JWT, rule by rule, as clients/conformance/README.md gives the
    # contract, so that each refusal carries the contract's reason code: the algorithm before any key
    # is looked up, the key by +kid+ alone, the signature, then the claims, +exp+, and the tenant.
    # ES256 is OpenSSL's ECDSA over SHA-256, the JOSE signature's raw +r || s+ read into DER.
    module Verifier
      Parsed = Data.define(:header, :payload, :signing_input, :signature, :tenant, :kid)
      private_constant :Parsed

      module_function

      # Verifies +token+ against +keys+ and returns its Claims; see Authstar::Client.verify_internal_jwt.
      def verify(token, keys:, expected_tenant:, now: nil)
        unless expected_tenant.equal?(ANY_TENANT) || expected_tenant.is_a?(String)
          raise ArgumentError, "expected_tenant is #{expected_tenant.inspect}, want a String or ANY_TENANT"
        end

        parsed = parse(token)
        key = key_for(keys, parsed)
        unless es256_valid?(key, parsed.signing_input, parsed.signature)
          raise Error.new(Reason::SIGNATURE_INVALID, "signature does not verify under kid #{parsed.kid.inspect}")
        end

        claims = read_claims(parsed.payload, parsed.tenant)
        at = seconds(now)
        raise Error.new(Reason::EXPIRED, "token expired at #{claims.exp}") if at > claims.exp + LEEWAY_SECONDS

        if !expected_tenant.equal?(ANY_TENANT) && parsed.tenant != expected_tenant
          raise Error.new(Reason::WRONG_TENANT,
                          "token is for tenant #{parsed.tenant.inspect}, want #{expected_tenant.inspect}")
        end

        claims
      end

      def parse(token)
        raise Error.new(Reason::MALFORMED, "token is not a string") unless token.is_a?(String)

        parts = token.split(".", -1)
        raise Error.new(Reason::MALFORMED, "token has #{parts.length} segments, want 3") unless parts.length == 3

        header = decode_object("header", parts[0])
        payload = decode_object("payload", parts[1])
        signature = JWKS.decode64url(parts[2]) or raise Error.new(Reason::MALFORMED, "signature is not base64url")

        alg = header["alg"]
        raise Error.new(Reason::WRONG_ALGORITHM, "header alg is #{alg.inspect}, want \"ES256\"") unless alg == "ES256"

        tenant = required_string(header, "tenant", "header")
        kid = header.fetch("kid", "")
        raise Error.new(Reason::UNKNOWN_KID, "header kid is not a string") unless kid.is_a?(String)

        Parsed.new(header: header, payload: payload, signing_input: "#{parts[0]}.#{parts[1]}",
                   signature: signature, tenant: tenant, kid: kid)
      end

      def key_for(keys, parsed)
        keys.key_for(kid: parsed.kid, tenant: parsed.tenant)
      rescue Error
        raise
      rescue StandardError => e
        raise Error.new(Reason::KEY_RESOLUTION_FAILED, "read the keys: #{e.class}: #{e.message}")
      end

      def es256_valid?(key, signing_input, signature)
        return false unless signature.bytesize == 64

        r = OpenSSL::BN.new(signature.byteslice(0, 32), 2)
        s = OpenSSL::BN.new(signature.byteslice(32, 32), 2)
        der = OpenSSL::ASN1::Sequence([OpenSSL::ASN1::Integer(r), OpenSSL::ASN1::Integer(s)]).to_der
        key.verify("SHA256", der, signing_input)
      rescue OpenSSL::PKey::PKeyError
        false
      end

      def decode_object(what, segment)
        data = JWKS.decode64url(segment) or raise Error.new(Reason::MALFORMED, "#{what} is not base64url")
        obj = begin
          JSON.parse(data.force_encoding(Encoding::UTF_8))
        rescue JSON::ParserError, EncodingError => e
          raise Error.new(Reason::MALFORMED, "#{what} is not JSON: #{e.message}")
        end
        raise Error.new(Reason::MALFORMED, "#{what} is not a JSON object") unless obj.is_a?(Hash)

        obj
      end

      def seconds(now)
        case now
        when nil then Time.now.to_f
        when Time, Numeric then now.to_f
        else raise ArgumentError, "now is #{now.inspect}, want a Time or seconds since the epoch"
        end
      end

      def missing(where, name, why)
        Error.new(Reason::MISSING_CLAIM, "#{where} #{name} #{why}")
      end

      def required_string(obj, name, where)
        value = obj[name]
        raise missing(where, name, "is missing") if value.nil?
        raise missing(where, name, "is not a string") unless value.is_a?(String)
        raise missing(where, name, "is empty") if value.empty?

        value
      end

      def optional_string(payload, name)
        value = payload[name]
        raise missing("payload", name, "is of the wrong type") unless value.nil? || value.is_a?(String)

        value
      end

      def optional_integer(payload, name)
        value = payload[name]
        raise missing("payload", name, "is not an integer") unless value.nil? || value.is_a?(Integer)

        value
      end

      def string_list(value, name)
        return [] if value.nil?
        raise missing("payload", name, "is not a list of strings") unless value.is_a?(Array) && value.all?(String)

        value
      end

      def memberships(value)
        return [] if value.nil?
        raise missing("payload", "organizationMemberships", "is not a list") unless value.is_a?(Array)

        value.map do |entry|
          unless entry.is_a?(Hash) && entry["organizationId"].is_a?(String)
            raise missing("payload", "organizationMemberships", "has an entry with no organizationId")
          end

          OrganizationMembership.new(organization_id: entry["organizationId"],
                                     roles: string_list(entry["roles"], "organizationMemberships.roles"))
        end
      end

      def enrichment_status(payload)
        status = required_string(payload, "enrichmentStatus", "payload")
        case status
        when "ok" then :ok
        when "degraded" then :degraded
        else raise missing("payload", "enrichmentStatus", "is #{status.inspect}, want \"ok\" or \"degraded\"")
        end
      end

      def read_claims(payload, tenant)
        sub = required_string(payload, "sub", "payload")
        idp = required_string(payload, "idp", "payload")
        identity_hash = required_string(payload, "identityHash", "payload")
        status = enrichment_status(payload)
        raise missing("payload", "exp", "is missing") if payload["exp"].nil?

        exp = optional_integer(payload, "exp")
        is_new_account = payload["isNewAccount"]
        raise missing("payload", "isNewAccount", "is not a boolean") unless [nil, true, false].include?(is_new_account)

        Claims.new(
          sub: sub, idp: idp, identity_hash: identity_hash, tenant: tenant, enrichment_status: status,
          exp: exp, iat: optional_integer(payload, "iat"), account_id: optional_string(payload, "accountId"),
          organization_memberships: memberships(payload["organizationMemberships"]),
          roles: string_list(payload["roles"], "roles"),
          permissions: string_list(payload["permissions"], "permissions"),
          usage: payload["usage"], is_new_account: is_new_account, api_key_id: optional_string(payload, "apiKeyId")
        )
      end
      private_class_method :parse, :key_for, :es256_valid?, :decode_object, :seconds, :missing,
                           :required_string, :optional_string, :optional_integer, :string_list,
                           :memberships, :enrichment_status, :read_claims
    end
  end
end
