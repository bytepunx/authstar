// Package authstargin verifies portcullis's internal JWT in Gin middleware.
//
// It answers exactly as authstarhttp does, with authstarhttp's Status, Challenge, and Body,
// and takes authstarhttp's options, so a Gin upstream and a net/http one behave the same.
package authstargin

import (
	"net/http"

	"github.com/gin-gonic/gin"

	authstar "github.com/bytepunx/authstar/clients/go"
	"github.com/bytepunx/authstar/clients/go/authstarhttp"
)

// ClaimsKey is the Gin context key the verified claims are set under.
const ClaimsKey = "authstar.claims"

// Middleware verifies each request's bearer token against keys for expectedTenant, sets the
// claims on the Gin context for ClaimsFrom, and puts them on the request's context for
// authstarhttp.ClaimsFrom. A degraded token reaches the next handler with its claims. A
// request it refuses is aborted with authstarhttp's answer.
func Middleware(keys authstar.KeySource, expectedTenant string, opts ...authstarhttp.Option) gin.HandlerFunc {
	verify := authstarhttp.VerifyOptions(opts...)
	return func(c *gin.Context) {
		token, ok := authstarhttp.BearerToken(c.Request)
		if !ok {
			abort(c, authstarhttp.ErrNoToken)
			return
		}
		claims, err := authstar.VerifyInternalJWT(c.Request.Context(), token, keys, expectedTenant, verify...)
		if err != nil {
			abort(c, err)
			return
		}
		c.Set(ClaimsKey, claims)
		c.Request = c.Request.WithContext(authstarhttp.WithClaims(c.Request.Context(), claims))
		c.Next()
	}
}

// ClaimsFrom returns the verified claims Middleware set on c, and false when there are none.
func ClaimsFrom(c *gin.Context) (*authstar.Claims, bool) {
	v, ok := c.Get(ClaimsKey)
	if !ok {
		return nil, false
	}
	claims, ok := v.(*authstar.Claims)
	return claims, ok && claims != nil
}

func abort(c *gin.Context, err error) {
	status := authstarhttp.Status(err)
	if status == http.StatusUnauthorized {
		c.Header("WWW-Authenticate", authstarhttp.Challenge(err))
	}
	c.Data(status, "application/json", authstarhttp.Body(err))
	c.Abort()
}
