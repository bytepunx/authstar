package authstar_test

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/labstack/echo/v5"

	authstar "github.com/bytepunx/authstar/clients/go"
	"github.com/bytepunx/authstar/clients/go/authstarecho"
	"github.com/bytepunx/authstar/clients/go/authstargin"
	"github.com/bytepunx/authstar/clients/go/authstarhttp"
)

// conformanceVector reads one vector of clients/conformance, so the examples that verify
// a token have one portcullis minted.
func conformanceVector(name string) (token string, at time.Time) {
	data, err := os.ReadFile("../conformance/vectors.json")
	if err != nil {
		log.Fatal(err)
	}
	var doc struct {
		Vectors []struct {
			Name  string `json:"name"`
			Token string `json:"token"`
			At    int64  `json:"at"`
		} `json:"vectors"`
	}
	if err := json.Unmarshal(data, &doc); err != nil {
		log.Fatal(err)
	}
	for _, v := range doc.Vectors {
		if v.Name == name {
			return v.Token, time.Unix(v.At, 0)
		}
	}
	log.Fatalf("no vector %q", name)
	return "", time.Time{}
}

func ExampleVerifyInternalJWT() {
	jwks, err := os.ReadFile("../conformance/jwks.json")
	if err != nil {
		log.Fatal(err)
	}
	keys, err := authstar.StaticKeysFromJWKS(jwks)
	if err != nil {
		log.Fatal(err)
	}
	// The vectors expired long ago, so verify at the vector's time; a service omits WithTime.
	token, at := conformanceVector("valid")
	claims, err := authstar.VerifyInternalJWT(context.Background(), token, keys, "acme", authstar.WithTime(at))
	if err != nil {
		reason, _ := authstar.ReasonOf(err)
		log.Fatalf("refused: %s", reason)
	}
	fmt.Println(claims.Email(), claims.Tenant, claims.EnrichmentStatus, claims.Roles)
	// Output: admin@example.com acme ok [member]
}

func ExampleVerifyInternalJWT_degraded() {
	jwks, err := os.ReadFile("../conformance/jwks.json")
	if err != nil {
		log.Fatal(err)
	}
	keys, err := authstar.StaticKeysFromJWKS(jwks)
	if err != nil {
		log.Fatal(err)
	}
	token, at := conformanceVector("degraded")
	claims, err := authstar.VerifyInternalJWT(context.Background(), token, keys, "acme", authstar.WithTime(at))
	if err != nil {
		log.Fatal(err)
	}
	// A degraded token verifies: the identity is real, its roles are empty.
	fmt.Println(claims.Email(), claims.EnrichmentStatus == authstar.EnrichmentDegraded, len(claims.Roles))
	// Output: admin@example.com true 0
}

func ExampleNewJWKSKeys() {
	// An upstream reached at a tenant's host: one fixed JWKS URL.
	keys, err := authstar.NewJWKSKeys("https://acme.example.com/.well-known/jwks.json")
	if err != nil {
		log.Fatal(err)
	}
	fmt.Println(keys.URL())

	_, err = authstar.NewJWKSKeys("http://acme.example.com/.well-known/jwks.json")
	fmt.Println(err != nil)
	// Output:
	// https://acme.example.com/.well-known/jwks.json
	// true
}

func ExampleNewPerTenantKeys() {
	// A service serving every tenant at its own address, such as tower: it resolves each
	// tenant's domain and fetches https://authstar.<domain>/.well-known/jwks.json.
	domains := map[string]string{"acme": "acme.example.com"}
	keys := authstar.NewPerTenantKeys(authstar.DomainResolverFunc(
		func(_ context.Context, tenant string) (string, error) {
			domain, ok := domains[tenant]
			if !ok {
				return "", fmt.Errorf("unknown tenant %q", tenant)
			}
			return domain, nil
		}))

	handler := func(w http.ResponseWriter, r *http.Request) {
		token, _ := authstarhttp.BearerToken(r)
		claims, err := authstar.VerifyPerTenant(r.Context(), token, keys)
		if err != nil {
			authstarhttp.WriteError(w, err)
			return
		}
		fmt.Fprintf(w, "%s of %s\n", claims.Email(), claims.Tenant)
	}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /me", handler)
}

func ExampleNewPerTenantKeys_middleware() {
	keys := authstar.NewPerTenantKeys(authstar.DomainResolverFunc(
		func(_ context.Context, tenant string) (string, error) {
			return tenant + ".example.com", nil
		}))
	// WithAnyTenant: each token is checked against its own tenant's keys.
	mw := authstarhttp.Middleware(keys, "", authstarhttp.WithAnyTenant())
	mux := http.NewServeMux()
	mux.Handle("GET /me", mw(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		claims, _ := authstarhttp.ClaimsFrom(r.Context())
		fmt.Fprintf(w, "%s of %s\n", claims.Email(), claims.Tenant)
	})))
}

func Example_netHTTP() {
	keys, err := authstar.NewJWKSKeys("https://acme.example.com/.well-known/jwks.json")
	if err != nil {
		log.Fatal(err)
	}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /me", func(w http.ResponseWriter, r *http.Request) {
		claims, _ := authstarhttp.ClaimsFrom(r.Context())
		if claims.EnrichmentStatus == authstar.EnrichmentDegraded {
			fmt.Fprintf(w, "%s: roles unavailable\n", claims.Email())
			return
		}
		fmt.Fprintf(w, "%s holds %v\n", claims.Email(), claims.Roles)
	})
	log.Fatal(http.ListenAndServe(":8080", authstarhttp.Middleware(keys, "acme")(mux)))
}

func Example_gin() {
	keys, err := authstar.NewJWKSKeys("https://acme.example.com/.well-known/jwks.json")
	if err != nil {
		log.Fatal(err)
	}
	r := gin.New()
	r.Use(authstargin.Middleware(keys, "acme"))
	r.GET("/me", func(c *gin.Context) {
		claims, _ := authstargin.ClaimsFrom(c)
		c.JSON(http.StatusOK, gin.H{"email": claims.Email(), "status": claims.EnrichmentStatus})
	})
	log.Fatal(r.Run(":8080"))
}

func Example_echo() {
	keys, err := authstar.NewJWKSKeys("https://acme.example.com/.well-known/jwks.json")
	if err != nil {
		log.Fatal(err)
	}
	e := echo.New()
	e.Use(authstarecho.Middleware(keys, "acme"))
	e.GET("/me", func(c *echo.Context) error {
		claims, _ := authstarecho.ClaimsFrom(c)
		return c.JSON(http.StatusOK, map[string]any{"email": claims.Email(), "status": claims.EnrichmentStatus})
	})
	log.Fatal(e.Start(":8080"))
}
