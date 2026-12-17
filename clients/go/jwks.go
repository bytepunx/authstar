package authstar

import (
	"context"
	"crypto/ecdsa"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"sync"
	"time"
)

// JWKSCacheTTL is how long a fetched key set answers before it is fetched again.
const JWKSCacheTTL = 10 * time.Minute

// JWKSRefetchCooldown is how long after a fetch an unknown kid is answered from the cache
// rather than fetched for, so forged kids cannot make the source fetch on every request.
const JWKSRefetchCooldown = 30 * time.Second

// jwksMaxBytes bounds the JWKS document a source reads.
const jwksMaxBytes = 1 << 20

type jwksConfig struct {
	client *http.Client
	now    func() time.Time
}

// JWKSOption changes how a JWKSKeys source fetches and caches its keys.
type JWKSOption func(*jwksConfig)

// WithHTTPClient fetches the JWKS with client instead of a client with a 10-second timeout.
func WithHTTPClient(client *http.Client) JWKSOption {
	return func(c *jwksConfig) { c.client = client }
}

// WithClock reads the time from now instead of time.Now, for the cache and the cooldown.
func WithClock(now func() time.Time) JWKSOption {
	return func(c *jwksConfig) { c.now = now }
}

func newJWKSConfig(opts []JWKSOption) jwksConfig {
	cfg := jwksConfig{client: &http.Client{Timeout: 10 * time.Second}, now: time.Now}
	for _, o := range opts {
		o(&cfg)
	}
	return cfg
}

// JWKSKeys is the key set at one JWKS URL, fetched over HTTPS and cached for JWKSCacheTTL.
// A kid the cache lacks is fetched for once more, unless the last fetch was within
// JWKSRefetchCooldown. A JWKSKeys is safe for concurrent use.
type JWKSKeys struct {
	url string
	cfg jwksConfig

	fetchMu sync.Mutex // held across a fetch, so concurrent misses fetch once

	mu          sync.Mutex
	keys        map[string]*ecdsa.PublicKey
	fetchedAt   time.Time // when keys were fetched; zero before the first success
	attemptedAt time.Time // when the last fetch was tried, whatever its outcome
}

// NewJWKSKeys returns a key source for the JWKS at rawURL, which must be https://.
func NewJWKSKeys(rawURL string, opts ...JWKSOption) (*JWKSKeys, error) {
	u, err := url.Parse(rawURL)
	if err != nil {
		return nil, fmt.Errorf("authstar: JWKS URL %q does not parse: %w", rawURL, err)
	}
	if u.Scheme != "https" || u.Host == "" {
		return nil, fmt.Errorf("authstar: JWKS URL %q is not https://; give the tenant host's https://<host>/.well-known/jwks.json", rawURL)
	}
	return &JWKSKeys{url: rawURL, cfg: newJWKSConfig(opts)}, nil
}

// URL returns the JWKS URL the source fetches.
func (s *JWKSKeys) URL() string { return s.url }

// Key answers the key kid names, fetching the key set when the cache is empty, has
// expired, or lacks kid outside the cooldown; tenant is ignored.
func (s *JWKSKeys) Key(ctx context.Context, _, kid string) (*ecdsa.PublicKey, error) {
	if k, done, err := s.cached(kid); done {
		return k, err
	}
	s.fetchMu.Lock()
	defer s.fetchMu.Unlock()
	// Another caller may have fetched while this one waited.
	if k, done, err := s.cached(kid); done {
		return k, err
	}
	keys, err := s.fetch(ctx)
	s.mu.Lock()
	now := s.cfg.now()
	s.attemptedAt = now
	if err == nil {
		s.keys = keys
		s.fetchedAt = now
	}
	s.mu.Unlock()
	if err != nil {
		return nil, err
	}
	if k, ok := keys[kid]; ok {
		return k, nil
	}
	return nil, refuse(ReasonUnknownKID, fmt.Errorf("no key at %s has kid %q", s.url, kid))
}

// cached answers kid from the cache when no fetch is due: done is false when one is.
func (s *JWKSKeys) cached(kid string) (*ecdsa.PublicKey, bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	now := s.cfg.now()
	if s.keys == nil || now.Sub(s.fetchedAt) >= JWKSCacheTTL {
		return nil, false, nil
	}
	if k, ok := s.keys[kid]; ok {
		return k, true, nil
	}
	if now.Sub(s.attemptedAt) < JWKSRefetchCooldown {
		return nil, true, refuse(ReasonUnknownKID, fmt.Errorf("no key at %s has kid %q (fetched %s ago, within the cooldown)", s.url, kid, now.Sub(s.attemptedAt)))
	}
	return nil, false, nil
}

func (s *JWKSKeys) fetch(ctx context.Context) (map[string]*ecdsa.PublicKey, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, s.url, nil)
	if err != nil {
		return nil, refuse(ReasonKeyResolutionFailed, fmt.Errorf("build JWKS request for %s: %w", s.url, err))
	}
	req.Header.Set("Accept", "application/json")
	resp, err := s.cfg.client.Do(req)
	if err != nil {
		return nil, refuse(ReasonKeyResolutionFailed, fmt.Errorf("fetch JWKS %s: %w", s.url, err))
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, refuse(ReasonKeyResolutionFailed, fmt.Errorf("fetch JWKS %s: status %d", s.url, resp.StatusCode))
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, jwksMaxBytes+1))
	if err != nil {
		return nil, refuse(ReasonKeyResolutionFailed, fmt.Errorf("read JWKS %s: %w", s.url, err))
	}
	if len(body) > jwksMaxBytes {
		return nil, refuse(ReasonKeyResolutionFailed, errors.New("read JWKS "+s.url+": document is larger than 1 MiB"))
	}
	keys, err := ParseJWKS(body)
	if err != nil {
		return nil, refuse(ReasonKeyResolutionFailed, fmt.Errorf("JWKS %s: %w", s.url, err))
	}
	m := make(map[string]*ecdsa.PublicKey, len(keys))
	for _, k := range keys {
		m[k.KID] = k.PublicKey
	}
	return m, nil
}
