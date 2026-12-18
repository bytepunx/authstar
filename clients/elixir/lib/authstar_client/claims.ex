defmodule AuthstarClient.Claims do
  @moduledoc """
  The verified internal JWT's claims, with portcullis's names in snake case.

  `enrichment_status` is `:ok`, or `:degraded` for portcullis's fail-open token, whose
  account, memberships, roles, permissions, and usage are empty. `roles` are the
  application's open vocabulary and `permissions` authstar's closed one; they are never
  merged. Lists are never `nil`; an optional claim the token omits is `nil`. `usage` is
  tower's document as decoded JSON. `sub` is the email: `email/1` returns it.
  """

  defmodule OrganizationMembership do
    @moduledoc "An organization the account belongs to and its roles there."

    @type t :: %__MODULE__{organization_id: String.t(), roles: [String.t()]}

    @enforce_keys [:organization_id]
    defstruct organization_id: nil, roles: []
  end

  @type enrichment_status :: :ok | :degraded

  @type t :: %__MODULE__{
          sub: String.t(),
          idp: String.t(),
          identity_hash: String.t(),
          tenant: String.t(),
          enrichment_status: enrichment_status(),
          account_id: String.t() | nil,
          organization_memberships: [OrganizationMembership.t()],
          roles: [String.t()],
          permissions: [String.t()],
          usage: term(),
          is_new_account: boolean() | nil,
          api_key_id: String.t() | nil,
          iat: integer() | nil,
          exp: integer()
        }

  @enforce_keys [:sub, :idp, :identity_hash, :tenant, :enrichment_status, :exp]
  defstruct sub: nil,
            idp: nil,
            identity_hash: nil,
            tenant: nil,
            enrichment_status: nil,
            account_id: nil,
            organization_memberships: [],
            roles: [],
            permissions: [],
            usage: nil,
            is_new_account: nil,
            api_key_id: nil,
            iat: nil,
            exp: nil

  @doc "Returns the user's email, which the token carries as `sub`."
  @spec email(t()) :: String.t()
  def email(%__MODULE__{sub: sub}), do: sub

  @doc "Returns whether the token is portcullis's fail-open token."
  @spec degraded?(t()) :: boolean()
  def degraded?(%__MODULE__{enrichment_status: status}), do: status == :degraded
end
