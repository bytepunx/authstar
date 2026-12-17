package authstar

import (
	"context"
	"errors"
	"sync/atomic"
	"testing"
	"time"
)

// tenantFixture is a per-tenant source whose JWKS URLs point at a TLS test server, at
// /<domain>/jwks.json, and whose resolver knows acme and globex.
type tenantFixture struct {
	srv      *jwksServer
	keys     *PerTenantKeys
	resolves atomic.Int64
}

func newTenantFixture(t *testing.T) *tenantFixture {
	t.Helper()
	f := &tenantFixture{srv: newJWKSServer(t)}
	domains := map[string]string{"acme": "acme.example", "globex": "globex.example"}
	resolver := DomainResolverFunc(func(_ context.Context, tenant string) (string, error) {
		f.resolves.Add(1)
		if d, ok := domains[tenant]; ok {
			return d, nil
		}
		return "", errors.New("unknown tenant")
	})
	f.keys = NewPerTenantKeys(resolver,
		WithJWKSOptions(WithHTTPClient(f.srv.Client()), WithClock(newFakeClock().Now)),
		WithTenantJWKSURL(func(domain string) string { return f.srv.URL + "/" + domain + "/jwks.json" }),
	)
	return f
}

func TestTenantJWKSURL(t *testing.T) {
	if got, want := TenantJWKSURL("acme.com"), "https://authstar.acme.com/.well-known/jwks.json"; got != want {
		t.Fatalf("TenantJWKSURL = %q, want %q", got, want)
	}
}

func TestPerTenantKeysKeepsEachTenantsKeysApart(t *testing.T) {
	f := newTenantFixture(t)
	acme, globex := newTestKey(t), newTestKey(t)
	f.srv.set("/acme.example/jwks.json", jwksDoc(t, namedKey{"k1", acme}))
	f.srv.set("/globex.example/jwks.json", jwksDoc(t, namedKey{"k1", globex}))

	got, err := f.keys.Key(context.Background(), "acme", "k1")
	if err != nil {
		t.Fatal(err)
	}
	if !got.Equal(&acme.PublicKey) {
		t.Fatal("acme's k1 is not acme's key")
	}
	got, err = f.keys.Key(context.Background(), "globex", "k1")
	if err != nil {
		t.Fatal(err)
	}
	if !got.Equal(&globex.PublicKey) {
		t.Fatal("globex's k1 is not globex's key")
	}
	for i := 0; i < 3; i++ {
		if _, err := f.keys.Key(context.Background(), "acme", "k1"); err != nil {
			t.Fatal(err)
		}
	}
	if n := f.resolves.Load(); n != 2 {
		t.Fatalf("resolved %d times, want once per tenant", n)
	}
	if n := f.srv.count("/acme.example/jwks.json"); n != 1 {
		t.Fatalf("fetched acme's JWKS %d times, want 1", n)
	}
}

func TestPerTenantKeysRefusesATenantThatIsNotOneLabel(t *testing.T) {
	f := newTenantFixture(t)
	for _, tenant := range []string{"", "acme.evil.com", "acme/../x", "a/b", "ACME", "-acme", "acme-", "acme example", "evil.com#"} {
		_, err := f.keys.Key(context.Background(), tenant, "k1")
		wantReason(t, err, ReasonMissingClaim)
	}
	if n := f.resolves.Load(); n != 0 {
		t.Fatalf("resolved %d times, want none", n)
	}
	f.srv.mu.Lock()
	hits := len(f.srv.hits)
	f.srv.mu.Unlock()
	if hits != 0 {
		t.Fatalf("fetched %d paths, want none", hits)
	}
}

func TestPerTenantKeysUnknownTenantIsKeyResolutionFailed(t *testing.T) {
	f := newTenantFixture(t)
	for i := 0; i < 2; i++ {
		_, err := f.keys.Key(context.Background(), "initech", "k1")
		wantReason(t, err, ReasonKeyResolutionFailed)
	}
	if n := f.resolves.Load(); n != 2 {
		t.Fatalf("resolved %d times, want 2: a failed resolution is not cached", n)
	}
}

func TestPerTenantKeysRefusesAnHTTPURL(t *testing.T) {
	keys := NewPerTenantKeys(
		DomainResolverFunc(func(context.Context, string) (string, error) { return "acme.example", nil }),
		WithTenantJWKSURL(func(domain string) string { return "http://authstar." + domain + "/.well-known/jwks.json" }),
	)
	_, err := keys.Key(context.Background(), "acme", "k1")
	wantReason(t, err, ReasonKeyResolutionFailed)
}

func TestVerifyPerTenant(t *testing.T) {
	f := newTenantFixture(t)
	f.srv.set("/acme.example/jwks.json", conformanceJWKS(t))
	f.srv.set("/globex.example/jwks.json", jwksDoc(t, namedKey{"MgHLJuFnPz4bi87UKaLmQg", newTestKey(t)}))

	v := conformanceVector(t, "valid")
	claims, err := VerifyPerTenant(context.Background(), v.Token, f.keys, WithTime(time.Unix(v.At, 0)))
	if err != nil {
		t.Fatal(err)
	}
	if claims.Tenant != "acme" {
		t.Fatalf("tenant %q, want acme", claims.Tenant)
	}

	// A token whose header names another tenant is checked with that tenant's keys,
	// so acme's signature does not verify under globex's key of the same kid.
	globex := newTestKey(t)
	f.srv.set("/globex.example/jwks.json", jwksDoc(t, namedKey{testKID, globex}))
	acme := newTestKey(t)
	header := baseHeader()
	header["tenant"] = "globex"
	token := sign(t, acme, header, basePayload())
	_, err = VerifyPerTenant(context.Background(), token, f.keys, WithTime(testNow))
	wantReason(t, err, ReasonSignatureInvalid)

	signed := sign(t, globex, header, basePayload())
	claims, err = VerifyPerTenant(context.Background(), signed, f.keys, WithTime(testNow))
	if err != nil {
		t.Fatal(err)
	}
	if claims.Tenant != "globex" {
		t.Fatalf("tenant %q, want globex", claims.Tenant)
	}

	v = conformanceVector(t, "missing-tenant")
	_, err = VerifyPerTenant(context.Background(), v.Token, f.keys, WithTime(time.Unix(v.At, 0)))
	wantReason(t, err, ReasonMissingClaim)
}
