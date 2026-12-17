package authstar

import (
	"bytes"
	"context"
	"crypto/ecdsa"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"math/big"
	"strings"
	"time"
)

// Leeway is how far past exp a token is still accepted.
const Leeway = 5 * time.Second

type verifyConfig struct {
	now       time.Time
	anyTenant bool
}

// VerifyOption changes how VerifyInternalJWT verifies a token.
type VerifyOption func(*verifyConfig)

// WithTime verifies the token at t instead of the clock's time.
func WithTime(t time.Time) VerifyOption {
	return func(c *verifyConfig) { c.now = t }
}

// WithAnyTenant accepts a token of any tenant, for a per-tenant key source whose keys
// already belong to the tenant the header names; expectedTenant is then not checked.
func WithAnyTenant() VerifyOption {
	return func(c *verifyConfig) { c.anyTenant = true }
}

// VerifyInternalJWT verifies portcullis's internal JWT against keys and returns its claims.
//
// It refuses a token with an *Error carrying the contract's reason code. A token for a
// tenant other than expectedTenant is ReasonWrongTenant, unless WithAnyTenant is given.
// A degraded token is returned as claims with a nil error.
func VerifyInternalJWT(ctx context.Context, token string, keys KeySource, expectedTenant string, opts ...VerifyOption) (*Claims, error) {
	cfg := verifyConfig{}
	for _, o := range opts {
		o(&cfg)
	}
	if cfg.now.IsZero() {
		cfg.now = time.Now()
	}

	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		return nil, refuse(ReasonMalformed, fmt.Errorf("token has %d segments, want 3", len(parts)))
	}
	header, err := decodeObject("header", parts[0])
	if err != nil {
		return nil, err
	}
	payload, err := decodeObject("payload", parts[1])
	if err != nil {
		return nil, err
	}
	sig, err := base64.RawURLEncoding.DecodeString(parts[2])
	if err != nil {
		return nil, refuse(ReasonMalformed, fmt.Errorf("signature is not base64url: %w", err))
	}

	var alg string
	if raw, ok := header["alg"]; !ok || json.Unmarshal(raw, &alg) != nil || alg != "ES256" {
		return nil, refuse(ReasonWrongAlgorithm, fmt.Errorf("header alg is %s, want \"ES256\"", rawOrAbsent(header["alg"])))
	}
	tenant, err := requiredString(header, "tenant", "header")
	if err != nil {
		return nil, err
	}
	var kid string
	if raw, ok := header["kid"]; ok {
		if json.Unmarshal(raw, &kid) != nil {
			return nil, refuse(ReasonUnknownKID, errors.New("header kid is not a string"))
		}
	}

	pub, err := keys.Key(ctx, tenant, kid)
	if err != nil {
		if _, ok := ReasonOf(err); ok {
			return nil, err
		}
		return nil, refuse(ReasonKeyResolutionFailed, err)
	}
	if !verifyES256(pub, parts[0]+"."+parts[1], sig) {
		return nil, refuse(ReasonSignatureInvalid, fmt.Errorf("signature does not verify under kid %q", kid))
	}

	claims, err := readClaims(payload)
	if err != nil {
		return nil, err
	}
	claims.Tenant = tenant

	if cfg.now.After(time.Unix(claims.Exp, 0).Add(Leeway)) {
		return nil, refuse(ReasonExpired, fmt.Errorf("token expired at %s", time.Unix(claims.Exp, 0).UTC().Format(time.RFC3339)))
	}
	if !cfg.anyTenant && tenant != expectedTenant {
		return nil, refuse(ReasonWrongTenant, fmt.Errorf("token is for tenant %q, want %q", tenant, expectedTenant))
	}
	return claims, nil
}

func decodeObject(what, segment string) (map[string]json.RawMessage, error) {
	data, err := base64.RawURLEncoding.DecodeString(segment)
	if err != nil {
		return nil, refuse(ReasonMalformed, fmt.Errorf("%s is not base64url: %w", what, err))
	}
	var obj map[string]json.RawMessage
	if err := json.Unmarshal(data, &obj); err != nil || obj == nil {
		return nil, refuse(ReasonMalformed, fmt.Errorf("%s is not a JSON object", what))
	}
	return obj, nil
}

func verifyES256(pub *ecdsa.PublicKey, signingInput string, sig []byte) bool {
	if len(sig) != 64 {
		return false
	}
	digest := sha256.Sum256([]byte(signingInput))
	r := new(big.Int).SetBytes(sig[:32])
	s := new(big.Int).SetBytes(sig[32:])
	return ecdsa.Verify(pub, digest[:], r, s)
}

func rawOrAbsent(raw json.RawMessage) string {
	if raw == nil {
		return "absent"
	}
	return string(raw)
}

func isNull(raw json.RawMessage) bool {
	return raw == nil || bytes.Equal(bytes.TrimSpace(raw), []byte("null"))
}

func missing(where, name string, why string) *Error {
	return refuse(ReasonMissingClaim, fmt.Errorf("%s %s %s", where, name, why))
}

func requiredString(obj map[string]json.RawMessage, name, where string) (string, error) {
	raw, ok := obj[name]
	if !ok || isNull(raw) {
		return "", missing(where, name, "is missing")
	}
	var s string
	if json.Unmarshal(raw, &s) != nil {
		return "", missing(where, name, "is not a string")
	}
	if s == "" {
		return "", missing(where, name, "is empty")
	}
	return s, nil
}

// optional decodes an optional claim into dst, leaving dst as it is when the claim is
// absent or null. A claim of the wrong type is ReasonMissingClaim.
func optional(obj map[string]json.RawMessage, name string, dst any) error {
	raw, ok := obj[name]
	if !ok || isNull(raw) {
		return nil
	}
	if json.Unmarshal(raw, dst) != nil {
		return missing("payload", name, "is of the wrong type")
	}
	return nil
}

func readClaims(p map[string]json.RawMessage) (*Claims, error) {
	c := &Claims{
		OrganizationMemberships: []OrganizationMembership{},
		Roles:                   []string{},
		Permissions:             []string{},
	}
	var err error
	if c.Sub, err = requiredString(p, "sub", "payload"); err != nil {
		return nil, err
	}
	if c.Idp, err = requiredString(p, "idp", "payload"); err != nil {
		return nil, err
	}
	if c.IdentityHash, err = requiredString(p, "identityHash", "payload"); err != nil {
		return nil, err
	}
	status, err := requiredString(p, "enrichmentStatus", "payload")
	if err != nil {
		return nil, err
	}
	c.EnrichmentStatus = EnrichmentStatus(status)
	if c.EnrichmentStatus != EnrichmentOK && c.EnrichmentStatus != EnrichmentDegraded {
		return nil, missing("payload", "enrichmentStatus", fmt.Sprintf("is %q, want \"ok\" or \"degraded\"", status))
	}
	raw, ok := p["exp"]
	if !ok || isNull(raw) {
		return nil, missing("payload", "exp", "is missing")
	}
	if json.Unmarshal(raw, &c.Exp) != nil {
		return nil, missing("payload", "exp", "is not an integer")
	}

	for name, dst := range map[string]any{
		"accountId":               &c.AccountID,
		"organizationMemberships": &c.OrganizationMemberships,
		"roles":                   &c.Roles,
		"permissions":             &c.Permissions,
		"isNewAccount":            &c.IsNewAccount,
		"apiKeyId":                &c.APIKeyID,
		"iat":                     &c.Iat,
	} {
		if err := optional(p, name, dst); err != nil {
			return nil, err
		}
	}
	for i := range c.OrganizationMemberships {
		if c.OrganizationMemberships[i].Roles == nil {
			c.OrganizationMemberships[i].Roles = []string{}
		}
	}
	if raw, ok := p["usage"]; ok && !isNull(raw) {
		c.Usage = append(json.RawMessage(nil), raw...)
	}
	return c, nil
}
