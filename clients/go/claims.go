package authstar

import "encoding/json"

// EnrichmentStatus says whether tower enriched the token: ok, or degraded when portcullis
// failed open because tower was unreachable.
type EnrichmentStatus string

// The two enrichment statuses.
const (
	// EnrichmentOK is a fully enriched token.
	EnrichmentOK EnrichmentStatus = "ok"
	// EnrichmentDegraded is portcullis's fail-open token: a real identity with no account,
	// memberships, roles, permissions, or usage.
	EnrichmentDegraded EnrichmentStatus = "degraded"
)

// OrganizationMembership is an organization the account belongs to and its roles there.
type OrganizationMembership struct {
	// OrganizationID is the organization's ID.
	OrganizationID string `json:"organizationId"`
	// Roles are the account's roles in the organization.
	Roles []string `json:"roles"`
}

// Claims are the verified internal JWT's claims, with portcullis's names in their JSON tags.
// Lists are never nil; an optional claim the token omits is nil.
type Claims struct {
	// Sub is the user's email.
	Sub string `json:"sub"`
	// Idp is the identity provider, such as dex or api-key.
	Idp string `json:"idp"`
	// IdentityHash is portcullis's hash of the identity.
	IdentityHash string `json:"identityHash"`
	// Tenant is the tenant from the verified protected header.
	Tenant string `json:"tenant"`
	// EnrichmentStatus is ok or degraded.
	EnrichmentStatus EnrichmentStatus `json:"enrichmentStatus"`
	// AccountID is the account's ID, nil when the token has none.
	AccountID *string `json:"accountId"`
	// OrganizationMemberships are the account's organizations and its roles in each.
	OrganizationMemberships []OrganizationMembership `json:"organizationMemberships"`
	// Roles are the application's roles, an open vocabulary the application owns.
	Roles []string `json:"roles"`
	// Permissions are authstar's permissions, a closed vocabulary; never merged with Roles.
	Permissions []string `json:"permissions"`
	// Usage is tower's usage document as raw JSON, nil when the token has none.
	Usage json.RawMessage `json:"usage"`
	// IsNewAccount is true on the account's first sign-in, nil when the token has none.
	IsNewAccount *bool `json:"isNewAccount"`
	// APIKeyID is the API key's ID on a token minted from one, else nil.
	APIKeyID *string `json:"apiKeyId"`
	// Iat is when the token was issued, in seconds since the Unix epoch.
	Iat int64 `json:"iat"`
	// Exp is when the token expires, in seconds since the Unix epoch.
	Exp int64 `json:"exp"`
}

// Email returns the user's email, which the token carries as sub.
func (c *Claims) Email() string { return c.Sub }

// Degraded reports whether the token is portcullis's fail-open token.
func (c *Claims) Degraded() bool { return c.EnrichmentStatus == EnrichmentDegraded }
