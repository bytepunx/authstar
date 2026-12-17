// Package authstarhttp verifies portcullis's internal JWT in net/http middleware.
//
// It fits the standard library's http.ServeMux and every router built on http.Handler,
// such as chi and gorilla/mux. Its Status, BearerToken, and WriteError are the answers the
// Gin and Echo integrations give too, so every framework answers as the contract says.
package authstarhttp

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	authstar "github.com/bytepunx/authstar/clients/go"
)

// ErrNoToken is the error for a request with no Authorization: Bearer token.
var ErrNoToken = errors.New("authstar: no bearer token")

type config struct {
	verify []authstar.VerifyOption
}

// Option changes how the middleware verifies a token.
type Option func(*config)

// WithAnyTenant accepts a token of any tenant, for the per-tenant key source, whose keys
// already belong to the tenant the token's header names; expectedTenant is then ignored.
func WithAnyTenant() Option {
	return WithVerifyOptions(authstar.WithAnyTenant())
}

// WithVerifyOptions passes options to authstar.VerifyInternalJWT, such as authstar.WithTime.
func WithVerifyOptions(opts ...authstar.VerifyOption) Option {
	return func(c *config) { c.verify = append(c.verify, opts...) }
}

// VerifyOptions returns the options to pass to authstar.VerifyInternalJWT for opts, so an
// integration built on this package verifies exactly as Middleware does.
func VerifyOptions(opts ...Option) []authstar.VerifyOption {
	var c config
	for _, o := range opts {
		o(&c)
	}
	return c.verify
}

// Middleware verifies each request's bearer token against keys for expectedTenant, puts the
// claims on the request's context for ClaimsFrom, and calls next. A degraded token reaches
// next with its claims. A request it refuses is answered by WriteError and never reaches next.
func Middleware(keys authstar.KeySource, expectedTenant string, opts ...Option) func(http.Handler) http.Handler {
	verify := VerifyOptions(opts...)
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			token, ok := BearerToken(r)
			if !ok {
				WriteError(w, ErrNoToken)
				return
			}
			claims, err := authstar.VerifyInternalJWT(r.Context(), token, keys, expectedTenant, verify...)
			if err != nil {
				WriteError(w, err)
				return
			}
			next.ServeHTTP(w, r.WithContext(WithClaims(r.Context(), claims)))
		})
	}
}

// BearerToken returns the token of the request's Authorization: Bearer header, the scheme
// matched in any case, and false when there is none or it is empty.
func BearerToken(r *http.Request) (string, bool) {
	scheme, token, found := strings.Cut(strings.TrimSpace(r.Header.Get("Authorization")), " ")
	if !found || !strings.EqualFold(scheme, "Bearer") {
		return "", false
	}
	token = strings.TrimSpace(token)
	return token, token != ""
}

// Status returns the HTTP status the contract gives err: 503 when the keys could not be
// read (key-resolution-failed), and 401 for ErrNoToken and every other refusal.
//
// An error with no reason code is answered 503: authstar.VerifyInternalJWT gives every
// refusal a reason, so such an error is a failure to verify, not a bad token.
func Status(err error) int {
	if errors.Is(err, ErrNoToken) {
		return http.StatusUnauthorized
	}
	reason, ok := authstar.ReasonOf(err)
	if !ok || reason == authstar.ReasonKeyResolutionFailed {
		return http.StatusServiceUnavailable
	}
	return http.StatusUnauthorized
}

// Challenge returns the WWW-Authenticate value for a 401 answer to err: Bearer for a request
// with no token, and Bearer error="invalid_token" for a token refused (RFC 6750).
func Challenge(err error) string {
	if errors.Is(err, ErrNoToken) {
		return "Bearer"
	}
	return `Bearer error="invalid_token"`
}

// Body returns the JSON body for an answer to err: the error, and the contract's reason
// code when it has one. It never carries the error's detail.
func Body(err error) []byte {
	body := struct {
		Error  string `json:"error"`
		Reason string `json:"reason,omitempty"`
	}{Error: "unauthorized"}
	if Status(err) == http.StatusServiceUnavailable {
		body.Error = "unavailable"
	}
	if reason, ok := authstar.ReasonOf(err); ok {
		body.Reason = string(reason)
	}
	data, _ := json.Marshal(body)
	return data
}

// WriteError answers a refused request with Status(err), Body(err) as JSON, and, on a 401,
// a WWW-Authenticate challenge.
func WriteError(w http.ResponseWriter, err error) {
	status := Status(err)
	if status == http.StatusUnauthorized {
		w.Header().Set("WWW-Authenticate", Challenge(err))
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_, _ = w.Write(Body(err))
}

type claimsKey struct{}

// WithClaims returns a copy of ctx carrying claims, for ClaimsFrom.
func WithClaims(ctx context.Context, claims *authstar.Claims) context.Context {
	return context.WithValue(ctx, claimsKey{}, claims)
}

// ClaimsFrom returns the verified claims Middleware put on ctx, and false when there are none.
func ClaimsFrom(ctx context.Context) (*authstar.Claims, bool) {
	claims, ok := ctx.Value(claimsKey{}).(*authstar.Claims)
	return claims, ok && claims != nil
}
