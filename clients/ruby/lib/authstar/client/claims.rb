# frozen_string_literal: true

module Authstar
  module Client
    # One organization the account belongs to and the roles it holds there.
    OrganizationMembership = Data.define(:organization_id, :roles) do
      def initialize(organization_id:, roles: [])
        super(organization_id: organization_id.dup.freeze, roles: roles.map { |r| r.dup.freeze }.freeze)
      end

      # The membership with portcullis's camelCase names.
      def to_contract_h
        { "organizationId" => organization_id, "roles" => roles.dup }
      end
    end

    # The two values Claims#enrichment_status takes.
    ENRICHMENT_STATUSES = %i[ok degraded].freeze

    # The verified claims of portcullis's internal JWT, frozen, as clients/conformance/README.md lists them.
    #
    # +roles+ is the application's open vocabulary and +permissions+ authstar's closed one; they are
    # never merged. +enrichment_status+ is +:ok+ or +:degraded+. A degraded token has empty +roles+,
    # +permissions+, and +organization_memberships+ and no +account_id+: the caller decides what it may do.
    Claims = Data.define(
      :sub, :idp, :identity_hash, :tenant, :enrichment_status, :exp, :iat,
      :account_id, :organization_memberships, :roles, :permissions, :usage,
      :is_new_account, :api_key_id
    ) do
      def initialize(sub:, idp:, identity_hash:, tenant:, enrichment_status:, exp:, iat: nil, account_id: nil,
                     organization_memberships: [], roles: [], permissions: [], usage: nil,
                     is_new_account: nil, api_key_id: nil)
        unless ENRICHMENT_STATUSES.include?(enrichment_status)
          raise ArgumentError, "enrichment_status is #{enrichment_status.inspect}, want :ok or :degraded"
        end

        super(
          sub: frozen(sub), idp: frozen(idp), identity_hash: frozen(identity_hash), tenant: frozen(tenant),
          enrichment_status: enrichment_status, exp: exp, iat: iat, account_id: frozen(account_id),
          organization_memberships: organization_memberships.dup.freeze,
          roles: frozen(roles), permissions: frozen(permissions), usage: frozen(usage),
          is_new_account: is_new_account, api_key_id: frozen(api_key_id)
        )
      end

      # The account's email, which the token carries as +sub+.
      def email
        sub
      end

      # True when tower enriched the token.
      def ok?
        enrichment_status == :ok
      end

      # True for portcullis's fail-open token, minted while tower was unreachable.
      def degraded?
        enrichment_status == :degraded
      end

      # The claims with portcullis's camelCase names, an absent value as nil, as the vectors hold them.
      def to_contract_h
        {
          "sub" => sub, "idp" => idp, "identityHash" => identity_hash, "tenant" => tenant,
          "enrichmentStatus" => enrichment_status.to_s, "accountId" => account_id,
          "organizationMemberships" => organization_memberships.map(&:to_contract_h),
          "roles" => roles.dup, "permissions" => permissions.dup, "usage" => usage,
          "isNewAccount" => is_new_account, "apiKeyId" => api_key_id, "iat" => iat, "exp" => exp
        }
      end

      private

      # A deep-frozen copy of a JSON value.
      def frozen(value)
        case value
        when Hash then value.to_h { |k, v| [frozen(k), frozen(v)] }.freeze
        when Array then value.map { |v| frozen(v) }.freeze
        when String then value.dup.freeze
        else value
        end
      end
    end
  end
end
