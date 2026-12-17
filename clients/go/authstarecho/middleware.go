// Package authstarecho verifies portcullis's internal JWT in Echo v5 middleware.
//
// It answers exactly as authstarhttp does, with authstarhttp's Status, Challenge, and Body,
// and takes authstarhttp's options, so an Echo upstream and a net/http one behave the same.
package authstarecho

import (
	"net/http"

	"github.com/labstack/echo/v5"

	authstar "github.com/bytepunx/authstar/clients/go"
	"github.com/bytepunx/authstar/clients/go/authstarhttp"
)

// ClaimsKey is the Echo context key the verified claims are set under.
const ClaimsKey = "authstar.claims"

// Middleware verifies each request's bearer token against keys for expectedTenant, sets the
// claims on the Echo context for ClaimsFrom, and puts them on the request's context for
// authstarhttp.ClaimsFrom. A degraded token reaches the next handler with its claims.
//
// A request it refuses is answered with authstarhttp's answer written directly, not returned
// as an *echo.HTTPError, so the application's HTTPErrorHandler cannot change the contract's
// status, challenge, or body.
func Middleware(keys authstar.KeySource, expectedTenant string, opts ...authstarhttp.Option) echo.MiddlewareFunc {
	verify := authstarhttp.VerifyOptions(opts...)
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c *echo.Context) error {
			req := c.Request()
			token, ok := authstarhttp.BearerToken(req)
			if !ok {
				return refuse(c, authstarhttp.ErrNoToken)
			}
			claims, err := authstar.VerifyInternalJWT(req.Context(), token, keys, expectedTenant, verify...)
			if err != nil {
				return refuse(c, err)
			}
			c.Set(ClaimsKey, claims)
			c.SetRequest(req.WithContext(authstarhttp.WithClaims(req.Context(), claims)))
			return next(c)
		}
	}
}

// ClaimsFrom returns the verified claims Middleware set on c, and false when there are none.
func ClaimsFrom(c *echo.Context) (*authstar.Claims, bool) {
	claims, ok := c.Get(ClaimsKey).(*authstar.Claims)
	return claims, ok && claims != nil
}

func refuse(c *echo.Context, err error) error {
	status := authstarhttp.Status(err)
	if status == http.StatusUnauthorized {
		c.Response().Header().Set("WWW-Authenticate", authstarhttp.Challenge(err))
	}
	return c.Blob(status, "application/json", authstarhttp.Body(err))
}
