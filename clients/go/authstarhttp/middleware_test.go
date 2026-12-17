package authstarhttp_test

import (
	"context"
	"crypto/ecdsa"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
	"time"

	authstar "github.com/bytepunx/authstar/clients/go"
	"github.com/bytepunx/authstar/clients/go/authstarhttp"
)

type vector struct {
	Name   string `json:"name"`
	Token  string `json:"token"`
	At     int64  `json:"at"`
	Tenant string `json:"tenant"`
}

func loadKeys(t *testing.T) *authstar.StaticKeys {
	t.Helper()
	data, err := os.ReadFile("../../conformance/jwks.json")
	if err != nil {
		t.Fatalf("read jwks.json: %v", err)
	}
	keys, err := authstar.StaticKeysFromJWKS(data)
	if err != nil {
		t.Fatalf("parse jwks.json: %v", err)
	}
	return keys
}

func loadVector(t *testing.T, name string) vector {
	t.Helper()
	data, err := os.ReadFile("../../conformance/vectors.json")
	if err != nil {
		t.Fatalf("read vectors.json: %v", err)
	}
	var doc struct {
		Vectors []vector `json:"vectors"`
	}
	if err := json.Unmarshal(data, &doc); err != nil {
		t.Fatalf("parse vectors.json: %v", err)
	}
	for _, v := range doc.Vectors {
		if v.Name == name {
			return v
		}
	}
	t.Fatalf("no vector named %q", name)
	return vector{}
}

// recorder is a handler that records the claims it was reached with.
type recorder struct {
	reached bool
	claims  *authstar.Claims
}

func (h *recorder) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	h.reached = true
	h.claims, _ = authstarhttp.ClaimsFrom(r.Context())
	w.WriteHeader(http.StatusOK)
}

func serve(t *testing.T, keys authstar.KeySource, v vector, req *http.Request) (*httptest.ResponseRecorder, *recorder) {
	t.Helper()
	h := &recorder{}
	mw := authstarhttp.Middleware(keys, v.Tenant,
		authstarhttp.WithVerifyOptions(authstar.WithTime(time.Unix(v.At, 0))))
	rec := httptest.NewRecorder()
	mw(h).ServeHTTP(rec, req)
	return rec, h
}

func request(token string) *http.Request {
	req := httptest.NewRequest(http.MethodGet, "/items/1", nil)
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	return req
}

func upgrade(token string) *http.Request {
	req := request(token)
	req.Header.Set("Connection", "Upgrade")
	req.Header.Set("Upgrade", "websocket")
	req.Header.Set("Sec-WebSocket-Key", "dGhlIHNhbXBsZSBub25jZQ==")
	req.Header.Set("Sec-WebSocket-Version", "13")
	return req
}

func wantRefused(t *testing.T, rec *httptest.ResponseRecorder, h *recorder, status int, challenge, reason string) {
	t.Helper()
	if rec.Code != status {
		t.Fatalf("status = %d, want %d", rec.Code, status)
	}
	if h.reached {
		t.Fatal("handler was reached")
	}
	if got := rec.Header().Get("WWW-Authenticate"); got != challenge {
		t.Fatalf("WWW-Authenticate = %q, want %q", got, challenge)
	}
	var body struct {
		Reason string `json:"reason"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("body %q is not JSON: %v", rec.Body.String(), err)
	}
	if body.Reason != reason {
		t.Fatalf("body reason = %q, want %q", body.Reason, reason)
	}
}

func TestValidTokenReachesHandlerWithClaims(t *testing.T) {
	v := loadVector(t, "valid")
	rec, h := serve(t, loadKeys(t), v, request(v.Token))
	if rec.Code != http.StatusOK || !h.reached {
		t.Fatalf("status = %d, reached = %v; want 200 and reached", rec.Code, h.reached)
	}
	if h.claims == nil || h.claims.Tenant != "acme" || h.claims.EnrichmentStatus != authstar.EnrichmentOK {
		t.Fatalf("claims = %+v, want acme's ok claims", h.claims)
	}
	if h.claims.Email() != h.claims.Sub || h.claims.Sub == "" {
		t.Fatalf("Email() = %q, want sub %q", h.claims.Email(), h.claims.Sub)
	}
}

func TestBearerSchemeIsCaseInsensitive(t *testing.T) {
	v := loadVector(t, "valid")
	req := request("")
	req.Header.Set("Authorization", "bearer "+v.Token)
	rec, h := serve(t, loadKeys(t), v, req)
	if rec.Code != http.StatusOK || !h.reached {
		t.Fatalf("status = %d, reached = %v; want 200 and reached", rec.Code, h.reached)
	}
}

func TestDegradedTokenReachesHandler(t *testing.T) {
	v := loadVector(t, "degraded")
	rec, h := serve(t, loadKeys(t), v, request(v.Token))
	if rec.Code != http.StatusOK || !h.reached {
		t.Fatalf("status = %d, reached = %v; want 200 and reached", rec.Code, h.reached)
	}
	if h.claims == nil || h.claims.EnrichmentStatus != authstar.EnrichmentDegraded {
		t.Fatalf("claims = %+v, want degraded", h.claims)
	}
}

func TestExpiredTokenIs401(t *testing.T) {
	v := loadVector(t, "expired")
	rec, h := serve(t, loadKeys(t), v, request(v.Token))
	wantRefused(t, rec, h, http.StatusUnauthorized, `Bearer error="invalid_token"`, "expired")
}

func TestWrongTenantIs401(t *testing.T) {
	v := loadVector(t, "wrong-tenant")
	rec, h := serve(t, loadKeys(t), v, request(v.Token))
	wantRefused(t, rec, h, http.StatusUnauthorized, `Bearer error="invalid_token"`, "wrong-tenant")
}

func TestMissingTokenIs401(t *testing.T) {
	v := loadVector(t, "valid")
	for name, header := range map[string]string{"absent": "", "empty bearer": "Bearer ", "basic": "Basic dXNlcjpwYXNz"} {
		t.Run(name, func(t *testing.T) {
			req := request("")
			if header != "" {
				req.Header.Set("Authorization", header)
			}
			rec, h := serve(t, loadKeys(t), v, req)
			wantRefused(t, rec, h, http.StatusUnauthorized, "Bearer", "")
		})
	}
}

func TestWebSocketUpgradeIsVerified(t *testing.T) {
	v := loadVector(t, "valid")
	rec, h := serve(t, loadKeys(t), v, upgrade(v.Token))
	if rec.Code != http.StatusOK || !h.reached || h.claims == nil {
		t.Fatalf("status = %d, reached = %v, claims = %v; want 200 with claims", rec.Code, h.reached, h.claims)
	}
}

func TestWebSocketUpgradeWithoutTokenIs401(t *testing.T) {
	v := loadVector(t, "valid")
	rec, h := serve(t, loadKeys(t), v, upgrade(""))
	wantRefused(t, rec, h, http.StatusUnauthorized, "Bearer", "")
}

type failingKeys struct{}

func (failingKeys) Key(context.Context, string, string) (*ecdsa.PublicKey, error) {
	return nil, &authstar.Error{Reason: authstar.ReasonKeyResolutionFailed, Err: errors.New("jwks fetch failed")}
}

func TestKeyResolutionFailedIs503(t *testing.T) {
	v := loadVector(t, "valid")
	rec, h := serve(t, failingKeys{}, v, request(v.Token))
	wantRefused(t, rec, h, http.StatusServiceUnavailable, "", "key-resolution-failed")
}

func TestFitsServeMuxPatternRoute(t *testing.T) {
	v := loadVector(t, "valid")
	mux := http.NewServeMux()
	var gotID string
	var gotClaims *authstar.Claims
	mux.HandleFunc("GET /items/{id}", func(w http.ResponseWriter, r *http.Request) {
		gotID = r.PathValue("id")
		gotClaims, _ = authstarhttp.ClaimsFrom(r.Context())
	})
	srv := httptest.NewServer(authstarhttp.Middleware(loadKeys(t), v.Tenant,
		authstarhttp.WithVerifyOptions(authstar.WithTime(time.Unix(v.At, 0))))(mux))
	defer srv.Close()

	req, _ := http.NewRequest(http.MethodGet, srv.URL+"/items/42", nil)
	req.Header.Set("Authorization", "Bearer "+v.Token)
	resp, err := srv.Client().Do(req)
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusOK || gotID != "42" || gotClaims == nil {
		t.Fatalf("status = %d, id = %q, claims = %v; want 200, 42, claims", resp.StatusCode, gotID, gotClaims)
	}
}

func TestAnyTenantAcceptsAnotherTenantsToken(t *testing.T) {
	v := loadVector(t, "wrong-tenant")
	h := &recorder{}
	mw := authstarhttp.Middleware(loadKeys(t), "",
		authstarhttp.WithAnyTenant(),
		authstarhttp.WithVerifyOptions(authstar.WithTime(time.Unix(v.At, 0))))
	rec := httptest.NewRecorder()
	mw(h).ServeHTTP(rec, request(v.Token))
	if rec.Code != http.StatusOK || !h.reached {
		t.Fatalf("status = %d, reached = %v; want 200 and reached", rec.Code, h.reached)
	}
}

func TestStatus(t *testing.T) {
	cases := map[string]struct {
		err  error
		want int
	}{
		"no token":         {authstarhttp.ErrNoToken, http.StatusUnauthorized},
		"key resolution":   {&authstar.Error{Reason: authstar.ReasonKeyResolutionFailed}, http.StatusServiceUnavailable},
		"no reason":        {errors.New("boom"), http.StatusServiceUnavailable},
		"wrapped no token": {errors.Join(errors.New("ctx"), authstarhttp.ErrNoToken), http.StatusUnauthorized},
	}
	for _, r := range []authstar.Reason{
		authstar.ReasonMalformed, authstar.ReasonExpired, authstar.ReasonSignatureInvalid,
		authstar.ReasonUnknownKID, authstar.ReasonWrongAlgorithm, authstar.ReasonWrongTenant,
		authstar.ReasonMissingClaim,
	} {
		cases[string(r)] = struct {
			err  error
			want int
		}{&authstar.Error{Reason: r}, http.StatusUnauthorized}
	}
	for name, c := range cases {
		if got := authstarhttp.Status(c.err); got != c.want {
			t.Errorf("%s: Status = %d, want %d", name, got, c.want)
		}
	}
}
