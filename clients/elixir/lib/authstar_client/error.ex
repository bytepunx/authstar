defmodule AuthstarClient.Error do
  @moduledoc """
  A refusal: the contract's reason and what caused it.

  `reason` is one of the contract's reason codes as an atom, with underscores where the
  contract spells a hyphen; `code/1` gives the contract's spelling, and `http_status/1` the
  status a middleware answers with: 503 for `:key_resolution_failed`, else 401.
  """

  @typedoc "The contract's reason codes."
  @type reason ::
          :malformed
          | :expired
          | :signature_invalid
          | :unknown_kid
          | :wrong_algorithm
          | :wrong_tenant
          | :missing_claim
          | :key_resolution_failed

  @type t :: %__MODULE__{reason: reason(), detail: String.t() | nil}

  defexception [:reason, :detail]

  @codes %{
    malformed: "malformed",
    expired: "expired",
    signature_invalid: "signature-invalid",
    unknown_kid: "unknown-kid",
    wrong_algorithm: "wrong-algorithm",
    wrong_tenant: "wrong-tenant",
    missing_claim: "missing-claim",
    key_resolution_failed: "key-resolution-failed"
  }

  @doc "Returns the contract's reason codes as atoms."
  @spec reasons() :: [reason()]
  def reasons, do: Map.keys(@codes)

  @doc "Returns a refusal with `reason` and what caused it."
  @spec new(reason(), String.t() | nil) :: t()
  def new(reason, detail \\ nil) when is_map_key(@codes, reason),
    do: %__MODULE__{reason: reason, detail: detail}

  @doc "Returns the reason as the contract spells it, such as `\"signature-invalid\"`."
  @spec code(t() | reason()) :: String.t()
  def code(%__MODULE__{reason: reason}), do: code(reason)
  def code(reason) when is_map_key(@codes, reason), do: Map.fetch!(@codes, reason)

  @doc "Returns the HTTP status for the refusal: 503 when the keys could not be read, else 401."
  @spec http_status(t() | reason()) :: 401 | 503
  def http_status(%__MODULE__{reason: reason}), do: http_status(reason)
  def http_status(:key_resolution_failed), do: 503
  def http_status(reason) when is_map_key(@codes, reason), do: 401

  @impl true
  def message(%__MODULE__{detail: nil} = e), do: "authstar: " <> code(e)
  def message(%__MODULE__{detail: detail} = e), do: "authstar: " <> code(e) <> ": " <> detail
end
