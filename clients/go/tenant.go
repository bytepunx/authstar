package authstar

import (
	"context"
	"crypto/ecdsa"
	"fmt"
	"regexp"
	"sync"
)

// tenantLabel is one DNS label: the only tenant value the per-tenant source builds a URL from.
var tenantLabel = regexp.MustCompile(`^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$`)

// DomainResolver answers a tenant's domain, such as acme.com for tenant acme.
// It returns an error for a tenant it does not know.
type DomainResolver interface {
	Domain(ctx context.Context, tenant string) (string, error)
}

// DomainResolverFunc is a function that is a DomainResolver.
type DomainResolverFunc func(ctx context.Context, tenant string) (string, error)

// Domain calls f.
func (f DomainResolverFunc) Domain(ctx context.Context, tenant string) (string, error) {
	return f(ctx, tenant)
}

// TenantJWKSURL is the JWKS URL of the tenant whose domain is domain: its reserved
// authstar host.
func TenantJWKSURL(domain string) string {
	return "https://authstar." + domain + "/.well-known/jwks.json"
}

type perTenantConfig struct {
	jwks []JWKSOption
	url  func(domain string) string
}

// PerTenantOption changes how a PerTenantKeys source finds and fetches each tenant's keys.
type PerTenantOption func(*perTenantConfig)

// WithJWKSOptions gives each tenant's JWKS source these options, such as WithHTTPClient.
func WithJWKSOptions(opts ...JWKSOption) PerTenantOption {
	return func(c *perTenantConfig) { c.jwks = append(c.jwks, opts...) }
}

// WithTenantJWKSURL builds a tenant's JWKS URL from its domain with url instead of
// TenantJWKSURL, such as for a test server; the URL must still be https://.
func WithTenantJWKSURL(url func(domain string) string) PerTenantOption {
	return func(c *perTenantConfig) { c.url = url }
}

// PerTenantKeys is the key source of a service that serves every tenant at its own
// address, such as tower, keep, or herald. It reads the token's unverified header tenant
// only to choose that tenant's keys, asks the resolver for the tenant's domain once, and
// fetches https://authstar.<domain>/.well-known/jwks.json through a JWKSKeys per tenant.
// Verify with it through VerifyPerTenant. A PerTenantKeys is safe for concurrent use.
type PerTenantKeys struct {
	resolver DomainResolver
	cfg      perTenantConfig

	mu      sync.Mutex
	sources map[string]*JWKSKeys
}

// NewPerTenantKeys returns a per-tenant key source that resolves each tenant's domain
// with resolver.
func NewPerTenantKeys(resolver DomainResolver, opts ...PerTenantOption) *PerTenantKeys {
	cfg := perTenantConfig{url: TenantJWKSURL}
	for _, o := range opts {
		o(&cfg)
	}
	return &PerTenantKeys{resolver: resolver, cfg: cfg, sources: map[string]*JWKSKeys{}}
}

// Key answers the key kid names in tenant's key set. A tenant that is not one DNS label
// is ReasonMissingClaim, refused before the resolver or any fetch; a tenant the resolver
// does not know is ReasonKeyResolutionFailed.
func (p *PerTenantKeys) Key(ctx context.Context, tenant, kid string) (*ecdsa.PublicKey, error) {
	src, err := p.source(ctx, tenant)
	if err != nil {
		return nil, err
	}
	return src.Key(ctx, tenant, kid)
}

func (p *PerTenantKeys) source(ctx context.Context, tenant string) (*JWKSKeys, error) {
	if !tenantLabel.MatchString(tenant) {
		return nil, refuse(ReasonMissingClaim, fmt.Errorf("header tenant %q is not one DNS label", tenant))
	}
	p.mu.Lock()
	src, ok := p.sources[tenant]
	p.mu.Unlock()
	if ok {
		return src, nil
	}
	// The resolver runs outside the lock, so one slow tenant holds up no other. Two
	// first requests for one tenant at once may both resolve it; the first source kept wins.
	domain, err := p.resolver.Domain(ctx, tenant)
	if err != nil {
		return nil, refuse(ReasonKeyResolutionFailed, fmt.Errorf("resolve the domain of tenant %q: %w", tenant, err))
	}
	if domain == "" {
		return nil, refuse(ReasonKeyResolutionFailed, fmt.Errorf("resolve the domain of tenant %q: the resolver answered no domain", tenant))
	}
	src, err = NewJWKSKeys(p.cfg.url(domain), p.cfg.jwks...)
	if err != nil {
		return nil, refuse(ReasonKeyResolutionFailed, fmt.Errorf("JWKS source of tenant %q: %w", tenant, err))
	}
	p.mu.Lock()
	defer p.mu.Unlock()
	if kept, ok := p.sources[tenant]; ok {
		return kept, nil
	}
	p.sources[tenant] = src
	return src, nil
}

// VerifyPerTenant verifies a token of any tenant against that tenant's own keys and
// returns its claims; claims.Tenant names the tenant. It is VerifyInternalJWT with
// WithAnyTenant: a token's signature, made with its own tenant's key, binds it to that
// tenant, so there is no fixed tenant to expect.
func VerifyPerTenant(ctx context.Context, token string, keys *PerTenantKeys, opts ...VerifyOption) (*Claims, error) {
	return VerifyInternalJWT(ctx, token, keys, "", append([]VerifyOption{WithAnyTenant()}, opts...)...)
}
