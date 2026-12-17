package authstarecho_test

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

	"github.com/labstack/echo/v5"

	authstar "github.com/bytepunx/authstar/clients/go"
	"github.com/bytepunx/authstar/clients/go/authstarecho"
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

type failingKeys struct{}

func (failingKeys) Key(context.Context, string, string) (*ecdsa.PublicKey, error) {
	return nil, errors.New("jwks unreachable")
}

// reached records what the handler behind the middleware saw.
type reached struct {
	called      bool
	claims      *authstar.Claims
	httpClaims  *authstar.Claims
	httpClaimOK bool
}

func serve(t *testing.T, keys authstar.KeySource, v vector, req *http.Request) (*httptest.ResponseRecorder, *reached) {
	t.Helper()
	e := echo.New()
	got := &reached{}
	e.Use(authstarecho.Middleware(keys, v.Tenant,
		authstarhttp.WithVerifyOptions(authstar.WithTime(time.Unix(v.At, 0)))))
	e.GET("/items/:id", func(c *echo.Context) error {
		got.called = true
		got.claims, _ = authstarecho.ClaimsFrom(c)
		got.httpClaims, got.httpClaimOK = authstarhttp.ClaimsFrom(c.Request().Context())
		return c.NoContent(http.StatusOK)
	})
	rec := httptest.NewRecorder()
	e.ServeHTTP(rec, req)
	return rec, got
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

func TestValidTokenReachesHandlerWithClaims(t *testing.T) {
	v := loadVector(t, "valid")
	rec, got := serve(t, loadKeys(t), v, request(v.Token))
	if rec.Code != http.StatusOK || !got.called {
		t.Fatalf("status %d, reached %v; want 200 and reached", rec.Code, got.called)
	}
	if got.claims == nil || got.claims.Tenant != "acme" || got.claims.Email() == "" {
		t.Fatalf("claims = %+v, want acme's with an email", got.claims)
	}
	if !got.httpClaimOK || got.httpClaims != got.claims {
		t.Fatal("authstarhttp.ClaimsFrom on the request's context does not return the same claims")
	}
}

func TestDegradedTokenReachesHandler(t *testing.T) {
	v := loadVector(t, "degraded")
	rec, got := serve(t, loadKeys(t), v, request(v.Token))
	if rec.Code != http.StatusOK || !got.called {
		t.Fatalf("status %d, reached %v; want 200 and reached", rec.Code, got.called)
	}
	if got.claims == nil || got.claims.EnrichmentStatus != authstar.EnrichmentDegraded {
		t.Fatalf("claims = %+v, want degraded", got.claims)
	}
}

func TestRefusedTokensAnswer401(t *testing.T) {
	for _, name := range []string{"expired", "wrong-tenant"} {
		t.Run(name, func(t *testing.T) {
			v := loadVector(t, name)
			rec, got := serve(t, loadKeys(t), v, request(v.Token))
			if rec.Code != http.StatusUnauthorized || got.called {
				t.Fatalf("status %d, reached %v; want 401 and not reached", rec.Code, got.called)
			}
			if rec.Header().Get("WWW-Authenticate") != `Bearer error="invalid_token"` {
				t.Fatalf("WWW-Authenticate = %q", rec.Header().Get("WWW-Authenticate"))
			}
			var body struct{ Reason string }
			if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil || body.Reason != name {
				t.Fatalf("body %s, want reason %q", rec.Body.String(), name)
			}
		})
	}
}

func TestMissingTokenAnswers401(t *testing.T) {
	v := loadVector(t, "valid")
	rec, got := serve(t, loadKeys(t), v, request(""))
	if rec.Code != http.StatusUnauthorized || got.called {
		t.Fatalf("status %d, reached %v; want 401 and not reached", rec.Code, got.called)
	}
	if rec.Header().Get("WWW-Authenticate") != "Bearer" {
		t.Fatalf("WWW-Authenticate = %q, want Bearer", rec.Header().Get("WWW-Authenticate"))
	}
}

func TestWebSocketUpgradeIsVerified(t *testing.T) {
	v := loadVector(t, "valid")
	rec, got := serve(t, loadKeys(t), v, upgrade(v.Token))
	if !got.called || got.claims == nil {
		t.Fatalf("upgrade with a token: status %d, reached %v; want reached with claims", rec.Code, got.called)
	}
	rec, got = serve(t, loadKeys(t), v, upgrade(""))
	if rec.Code != http.StatusUnauthorized || got.called {
		t.Fatalf("upgrade without a token: status %d, reached %v; want 401", rec.Code, got.called)
	}
}

func TestKeyResolutionFailureAnswers503(t *testing.T) {
	v := loadVector(t, "valid")
	rec, got := serve(t, failingKeys{}, v, request(v.Token))
	if rec.Code != http.StatusServiceUnavailable || got.called {
		t.Fatalf("status %d, reached %v; want 503 and not reached", rec.Code, got.called)
	}
}

func TestAnswersMatchAuthstarhttp(t *testing.T) {
	keys := loadKeys(t)
	cases := []struct {
		name string
		keys authstar.KeySource
		v    vector
		tok  string
	}{
		{"missing", keys, loadVector(t, "valid"), ""},
		{"expired", keys, loadVector(t, "expired"), "vector"},
		{"wrong-tenant", keys, loadVector(t, "wrong-tenant"), "vector"},
		{"malformed", keys, loadVector(t, "malformed-segments"), "vector"},
		{"unavailable", failingKeys{}, loadVector(t, "valid"), "vector"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			token := ""
			if tc.tok != "" {
				token = tc.v.Token
			}
			gotEcho, _ := serve(t, tc.keys, tc.v, request(token))

			mw := authstarhttp.Middleware(tc.keys, tc.v.Tenant,
				authstarhttp.WithVerifyOptions(authstar.WithTime(time.Unix(tc.v.At, 0))))
			gotHTTP := httptest.NewRecorder()
			mw(http.NotFoundHandler()).ServeHTTP(gotHTTP, request(token))

			if gotEcho.Code != gotHTTP.Code {
				t.Errorf("status: echo %d, net/http %d", gotEcho.Code, gotHTTP.Code)
			}
			for _, h := range []string{"WWW-Authenticate", "Content-Type"} {
				if gotEcho.Header().Get(h) != gotHTTP.Header().Get(h) {
					t.Errorf("%s: echo %q, net/http %q", h, gotEcho.Header().Get(h), gotHTTP.Header().Get(h))
				}
			}
			if gotEcho.Body.String() != gotHTTP.Body.String() {
				t.Errorf("body: echo %s, net/http %s", gotEcho.Body.String(), gotHTTP.Body.String())
			}
		})
	}
}
