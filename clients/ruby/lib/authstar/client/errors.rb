# frozen_string_literal: true

module Authstar
  module Client
    # Why a token was refused, spelt as in clients/conformance/README.md.
    module Reason
      MALFORMED = "malformed"
      EXPIRED = "expired"
      SIGNATURE_INVALID = "signature-invalid"
      UNKNOWN_KID = "unknown-kid"
      WRONG_ALGORITHM = "wrong-algorithm"
      WRONG_TENANT = "wrong-tenant"
      MISSING_CLAIM = "missing-claim"
      KEY_RESOLUTION_FAILED = "key-resolution-failed"

      # Every reason code the contract defines.
      ALL = [
        MALFORMED, EXPIRED, SIGNATURE_INVALID, UNKNOWN_KID,
        WRONG_ALGORITHM, WRONG_TENANT, MISSING_CLAIM, KEY_RESOLUTION_FAILED
      ].freeze
    end

    # A refused internal JWT: its reason code and the HTTP status a middleware answers.
    class Error < StandardError
      # The contract's reason code, one of Reason::ALL.
      attr_reader :reason
      # What was wrong, for logs; never shown to the caller of the upstream.
      attr_reader :detail

      def initialize(reason, detail = nil)
        raise ArgumentError, "unknown authstar reason #{reason.inspect}" unless Reason::ALL.include?(reason)

        @reason = reason
        @detail = detail
        super(detail.nil? || detail.empty? ? "authstar: #{reason}" : "authstar: #{reason}: #{detail}")
      end

      # 503 when the keys could not be read, otherwise 401.
      def http_status
        reason == Reason::KEY_RESOLUTION_FAILED ? 503 : 401
      end
    end
  end
end
