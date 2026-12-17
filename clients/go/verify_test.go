package authstar

import (
	"context"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"testing"
	"time"
)

const testKID = "test-kid"

var testNow = time.Unix(1_800_000_000, 0)

func newTestKey(t *testing.T) *ecdsa.PrivateKey {
	t.Helper()
	k, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		t.Fatal(err)
	}
	return k
}

func segment(t *testing.T, v any) string {
	t.Helper()
	b, err := json.Marshal(v)
	if err != nil {
		t.Fatal(err)
	}
	return base64.RawURLEncoding.EncodeToString(b)
}

func sign(t *testing.T, key *ecdsa.PrivateKey, header, payload map[string]any) string {
	t.Helper()
	input := segment(t, header) + "." + segment(t, payload)
	digest := sha256.Sum256([]byte(input))
	r, s, err := ecdsa.Sign(rand.Reader, key, digest[:])
	if err != nil {
		t.Fatal(err)
	}
	sig := make([]byte, 64)
	r.FillBytes(sig[:32])
	s.FillBytes(sig[32:])
	return input + "." + base64.RawURLEncoding.EncodeToString(sig)
}

func baseHeader() map[string]any {
	return map[string]any{"typ": "JWT", "alg": "ES256", "kid": testKID, "tenant": "acme"}
}

func basePayload() map[string]any {
	return map[string]any{
		"sub": "ada@example.com", "idp": "dex", "identityHash": "h1", "enrichmentStatus": "ok",
		"accountId": "acct-1", "roles": []string{"member"}, "permissions": []string{"tenant:manage"},
		"iat": testNow.Unix() - 10, "exp": testNow.Unix() + 50,
	}
}

func verifyAt(t *testing.T, key *ecdsa.PrivateKey, token string, at time.Time, opts ...VerifyOption) (*Claims, error) {
	t.Helper()
	keys := NewStaticKeys(Key{KID: testKID, PublicKey: &key.PublicKey})
	return VerifyInternalJWT(context.Background(), token, keys, "acme", append([]VerifyOption{WithTime(at)}, opts...)...)
}

func wantReason(t *testing.T, err error, want Reason) {
	t.Helper()
	got, ok := ReasonOf(err)
	if !ok {
		t.Fatalf("error %v carries no reason, want %q", err, want)
	}
	if got != want {
		t.Fatalf("reason %q (%v), want %q", got, err, want)
	}
}

func TestVerifyValidToken(t *testing.T) {
	key := newTestKey(t)
	c, err := verifyAt(t, key, sign(t, key, baseHeader(), basePayload()), testNow)
	if err != nil {
		t.Fatal(err)
	}
	if c.Email() != "ada@example.com" || c.Tenant != "acme" || c.EnrichmentStatus != EnrichmentOK {
		t.Fatalf("claims %+v", c)
	}
	if *c.AccountID != "acct-1" || len(c.Roles) != 1 || c.Roles[0] != "member" || len(c.Permissions) != 1 || c.Permissions[0] != "tenant:manage" {
		t.Fatalf("roles and permissions not kept apart: %+v", c)
	}
	if c.OrganizationMemberships == nil || len(c.OrganizationMemberships) != 0 {
		t.Fatalf("absent memberships should be an empty list, got %#v", c.OrganizationMemberships)
	}
	if c.Usage != nil || c.IsNewAccount != nil || c.APIKeyID != nil {
		t.Fatalf("absent optional claims should be nil: %+v", c)
	}
}

func TestVerifyDegradedTokenReturnsClaims(t *testing.T) {
	key := newTestKey(t)
	p := basePayload()
	p["enrichmentStatus"] = "degraded"
	delete(p, "accountId")
	delete(p, "roles")
	delete(p, "permissions")
	c, err := verifyAt(t, key, sign(t, key, baseHeader(), p), testNow)
	if err != nil {
		t.Fatalf("degraded token refused: %v", err)
	}
	if !c.Degraded() || c.AccountID != nil || c.Roles == nil || len(c.Roles) != 0 || c.Permissions == nil || len(c.Permissions) != 0 {
		t.Fatalf("degraded claims %+v", c)
	}
}

func TestVerifyLeeway(t *testing.T) {
	key := newTestKey(t)
	p := basePayload()
	exp := time.Unix(p["exp"].(int64), 0)
	token := sign(t, key, baseHeader(), p)
	if _, err := verifyAt(t, key, token, exp.Add(3*time.Second)); err != nil {
		t.Fatalf("3s past exp refused: %v", err)
	}
	_, err := verifyAt(t, key, token, exp.Add(7*time.Second))
	wantReason(t, err, ReasonExpired)
}

func TestVerifyRefusals(t *testing.T) {
	key := newTestKey(t)
	other := newTestKey(t)
	with := func(edit func(h, p map[string]any)) string {
		h, p := baseHeader(), basePayload()
		edit(h, p)
		return sign(t, key, h, p)
	}
	cases := []struct {
		name  string
		token string
		want  Reason
	}{
		{"two segments", "a.b", ReasonMalformed},
		{"header not base64url", "!!." + segment(t, basePayload()) + ".AA", ReasonMalformed},
		{"header not json", base64.RawURLEncoding.EncodeToString([]byte("nope")) + "." + segment(t, basePayload()) + ".AA", ReasonMalformed},
		{"payload an array", segment(t, baseHeader()) + "." + segment(t, []int{1}) + ".AA", ReasonMalformed},
		{"alg HS256", with(func(h, _ map[string]any) { h["alg"] = "HS256" }), ReasonWrongAlgorithm},
		{"alg none", with(func(h, _ map[string]any) { h["alg"] = "none" }), ReasonWrongAlgorithm},
		{"alg absent", with(func(h, _ map[string]any) { delete(h, "alg") }), ReasonWrongAlgorithm},
		{"tenant absent", with(func(h, _ map[string]any) { delete(h, "tenant") }), ReasonMissingClaim},
		{"tenant empty", with(func(h, _ map[string]any) { h["tenant"] = "" }), ReasonMissingClaim},
		{"tenant not a string", with(func(h, _ map[string]any) { h["tenant"] = 7 }), ReasonMissingClaim},
		{"unknown kid", with(func(h, _ map[string]any) { h["kid"] = "other" }), ReasonUnknownKID},
		{"signed by another key", sign(t, other, baseHeader(), basePayload()), ReasonSignatureInvalid},
		{"short signature", segment(t, baseHeader()) + "." + segment(t, basePayload()) + ".AAAA", ReasonSignatureInvalid},
		{"sub absent", with(func(_, p map[string]any) { delete(p, "sub") }), ReasonMissingClaim},
		{"idp absent", with(func(_, p map[string]any) { delete(p, "idp") }), ReasonMissingClaim},
		{"identityHash absent", with(func(_, p map[string]any) { delete(p, "identityHash") }), ReasonMissingClaim},
		{"enrichmentStatus unknown", with(func(_, p map[string]any) { p["enrichmentStatus"] = "maybe" }), ReasonMissingClaim},
		{"exp absent", with(func(_, p map[string]any) { delete(p, "exp") }), ReasonMissingClaim},
		{"exp a string", with(func(_, p map[string]any) { p["exp"] = "soon" }), ReasonMissingClaim},
		{"roles a string", with(func(_, p map[string]any) { p["roles"] = "member" }), ReasonMissingClaim},
		{"expired", with(func(_, p map[string]any) { p["exp"] = testNow.Unix() - 60 }), ReasonExpired},
		{"other tenant", with(func(h, _ map[string]any) { h["tenant"] = "globex" }), ReasonWrongTenant},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			c, err := verifyAt(t, key, tc.token, testNow)
			if c != nil {
				t.Fatalf("got claims %+v, want refusal", c)
			}
			wantReason(t, err, tc.want)
		})
	}
}

func TestVerifyAnyTenant(t *testing.T) {
	key := newTestKey(t)
	h := baseHeader()
	h["tenant"] = "globex"
	c, err := verifyAt(t, key, sign(t, key, h, basePayload()), testNow, WithAnyTenant())
	if err != nil {
		t.Fatal(err)
	}
	if c.Tenant != "globex" {
		t.Fatalf("tenant %q, want globex", c.Tenant)
	}
}

type failingSource struct{ err error }

func (f failingSource) Key(context.Context, string, string) (*ecdsa.PublicKey, error) {
	return nil, f.err
}

func TestVerifyKeySourceErrors(t *testing.T) {
	key := newTestKey(t)
	token := sign(t, key, baseHeader(), basePayload())
	_, err := VerifyInternalJWT(context.Background(), token, failingSource{errors.New("dial tcp: refused")}, "acme", WithTime(testNow))
	wantReason(t, err, ReasonKeyResolutionFailed)
	_, err = VerifyInternalJWT(context.Background(), token, failingSource{refuse(ReasonUnknownKID, nil)}, "acme", WithTime(testNow))
	wantReason(t, err, ReasonUnknownKID)
}

func TestVerifyWrongAlgorithmBeforeKeyLookup(t *testing.T) {
	key := newTestKey(t)
	h := baseHeader()
	h["alg"] = "HS256"
	called := false
	src := keySourceFunc(func() { called = true })
	_, err := VerifyInternalJWT(context.Background(), sign(t, key, h, basePayload()), src, "acme", WithTime(testNow))
	wantReason(t, err, ReasonWrongAlgorithm)
	if called {
		t.Fatal("key source was asked for a key before the algorithm was checked")
	}
}

type keySourceFunc func()

func (f keySourceFunc) Key(context.Context, string, string) (*ecdsa.PublicKey, error) {
	f()
	return nil, refuse(ReasonUnknownKID, nil)
}

func TestParseJWKS(t *testing.T) {
	if _, err := ParseJWKS([]byte("not json")); err == nil {
		t.Fatal("bad JWKS parsed")
	} else {
		wantReason(t, err, ReasonKeyResolutionFailed)
	}
	_, err := ParseJWKS([]byte(`{"keys":[{"kty":"EC","crv":"P-256","kid":"k","x":"AA","y":"AA"}]}`))
	wantReason(t, err, ReasonKeyResolutionFailed)
	keys, err := ParseJWKS([]byte(`{"keys":[{"kty":"RSA","kid":"r","n":"AQAB","e":"AQAB"}]}`))
	if err != nil || len(keys) != 0 {
		t.Fatalf("an RSA entry should be left out: %v %v", keys, err)
	}
}

func TestErrorMessage(t *testing.T) {
	e := refuse(ReasonExpired, errors.New("token expired"))
	if e.Error() != "authstar: expired: token expired" {
		t.Fatalf("message %q", e.Error())
	}
	if refuse(ReasonUnknownKID, nil).Error() != "authstar: unknown-kid" {
		t.Fatal("message without cause")
	}
}
