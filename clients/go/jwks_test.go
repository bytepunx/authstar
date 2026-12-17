package authstar

import (
	"context"
	"crypto/ecdsa"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

// fakeClock is a clock the test moves by hand.
type fakeClock struct {
	mu  sync.Mutex
	now time.Time
}

func newFakeClock() *fakeClock { return &fakeClock{now: testNow} }

func (c *fakeClock) Now() time.Time {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.now
}

func (c *fakeClock) Advance(d time.Duration) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.now = c.now.Add(d)
}

// jwksServer serves a JWKS document per path over TLS and counts the requests to each.
type jwksServer struct {
	*httptest.Server
	mu     sync.Mutex
	docs   map[string][]byte
	status int
	hits   map[string]*atomic.Int64
}

func newJWKSServer(t *testing.T) *jwksServer {
	t.Helper()
	s := &jwksServer{docs: map[string][]byte{}, hits: map[string]*atomic.Int64{}, status: http.StatusOK}
	s.Server = httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		s.mu.Lock()
		doc, ok := s.docs[r.URL.Path]
		status := s.status
		hits := s.hits[r.URL.Path]
		if hits == nil {
			hits = &atomic.Int64{}
			s.hits[r.URL.Path] = hits
		}
		s.mu.Unlock()
		hits.Add(1)
		if !ok {
			http.NotFound(w, r)
			return
		}
		w.WriteHeader(status)
		_, _ = w.Write(doc)
	}))
	t.Cleanup(s.Close)
	return s
}

func (s *jwksServer) set(path string, doc []byte) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.docs[path] = doc
}

func (s *jwksServer) setStatus(status int) {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.status = status
}

func (s *jwksServer) count(path string) int64 {
	s.mu.Lock()
	defer s.mu.Unlock()
	if h := s.hits[path]; h != nil {
		return h.Load()
	}
	return 0
}

type namedKey struct {
	kid string
	key *ecdsa.PrivateKey
}

func jwksDoc(t *testing.T, keys ...namedKey) []byte {
	t.Helper()
	entries := make([]map[string]string, 0, len(keys))
	for _, k := range keys {
		point, err := k.key.PublicKey.Bytes()
		if err != nil {
			t.Fatal(err)
		}
		entries = append(entries, map[string]string{
			"kty": "EC", "crv": "P-256", "alg": "ES256", "use": "sig", "kid": k.kid,
			"x": base64.RawURLEncoding.EncodeToString(point[1:33]),
			"y": base64.RawURLEncoding.EncodeToString(point[33:]),
		})
	}
	b, err := json.Marshal(map[string]any{"keys": entries})
	if err != nil {
		t.Fatal(err)
	}
	return b
}

func newTestJWKSKeys(t *testing.T, srv *jwksServer, path string, clock *fakeClock) *JWKSKeys {
	t.Helper()
	src, err := NewJWKSKeys(srv.URL+path, WithHTTPClient(srv.Client()), WithClock(clock.Now))
	if err != nil {
		t.Fatal(err)
	}
	return src
}

func TestJWKSKeysCachesTheKeySet(t *testing.T) {
	srv := newJWKSServer(t)
	clock := newFakeClock()
	key := newTestKey(t)
	srv.set("/jwks.json", jwksDoc(t, namedKey{"k1", key}))
	src := newTestJWKSKeys(t, srv, "/jwks.json", clock)

	for i := 0; i < 3; i++ {
		got, err := src.Key(context.Background(), "acme", "k1")
		if err != nil {
			t.Fatal(err)
		}
		if !got.Equal(&key.PublicKey) {
			t.Fatal("got another key than k1's")
		}
		clock.Advance(time.Minute)
	}
	if n := srv.count("/jwks.json"); n != 1 {
		t.Fatalf("fetched %d times, want 1", n)
	}
}

func TestJWKSKeysFetchesAgainOnceTheCacheExpires(t *testing.T) {
	srv := newJWKSServer(t)
	clock := newFakeClock()
	srv.set("/jwks.json", jwksDoc(t, namedKey{"k1", newTestKey(t)}))
	src := newTestJWKSKeys(t, srv, "/jwks.json", clock)

	if _, err := src.Key(context.Background(), "", "k1"); err != nil {
		t.Fatal(err)
	}
	clock.Advance(JWKSCacheTTL - time.Second)
	if _, err := src.Key(context.Background(), "", "k1"); err != nil {
		t.Fatal(err)
	}
	if n := srv.count("/jwks.json"); n != 1 {
		t.Fatalf("fetched %d times within the TTL, want 1", n)
	}
	clock.Advance(time.Second)
	if _, err := src.Key(context.Background(), "", "k1"); err != nil {
		t.Fatal(err)
	}
	if n := srv.count("/jwks.json"); n != 2 {
		t.Fatalf("fetched %d times after the TTL, want 2", n)
	}
}

func TestJWKSKeysPicksUpARotationOnANewKID(t *testing.T) {
	srv := newJWKSServer(t)
	clock := newFakeClock()
	old, rotated := newTestKey(t), newTestKey(t)
	srv.set("/jwks.json", jwksDoc(t, namedKey{"k1", old}))
	src := newTestJWKSKeys(t, srv, "/jwks.json", clock)
	if _, err := src.Key(context.Background(), "", "k1"); err != nil {
		t.Fatal(err)
	}

	srv.set("/jwks.json", jwksDoc(t, namedKey{"k2", rotated}, namedKey{"k1", old}))
	clock.Advance(JWKSRefetchCooldown)
	got, err := src.Key(context.Background(), "", "k2")
	if err != nil {
		t.Fatal(err)
	}
	if !got.Equal(&rotated.PublicKey) {
		t.Fatal("got another key than k2's")
	}
	if n := srv.count("/jwks.json"); n != 2 {
		t.Fatalf("fetched %d times, want 2", n)
	}
}

func TestJWKSKeysCooldownAnswersAnUnknownKIDFromTheCache(t *testing.T) {
	srv := newJWKSServer(t)
	clock := newFakeClock()
	srv.set("/jwks.json", jwksDoc(t, namedKey{"k1", newTestKey(t)}))
	src := newTestJWKSKeys(t, srv, "/jwks.json", clock)
	if _, err := src.Key(context.Background(), "", "k1"); err != nil {
		t.Fatal(err)
	}

	clock.Advance(JWKSRefetchCooldown - time.Second)
	for i := 0; i < 5; i++ {
		_, err := src.Key(context.Background(), "", "forged")
		wantReason(t, err, ReasonUnknownKID)
	}
	if n := srv.count("/jwks.json"); n != 1 {
		t.Fatalf("fetched %d times within the cooldown, want 1", n)
	}

	clock.Advance(time.Second)
	_, err := src.Key(context.Background(), "", "forged")
	wantReason(t, err, ReasonUnknownKID)
	if n := srv.count("/jwks.json"); n != 2 {
		t.Fatalf("fetched %d times after the cooldown, want 2", n)
	}
	_, err = src.Key(context.Background(), "", "forged")
	wantReason(t, err, ReasonUnknownKID)
	if n := srv.count("/jwks.json"); n != 2 {
		t.Fatalf("fetched %d times right after a refetch, want 2", n)
	}
}

func TestNewJWKSKeysRefusesAURLThatIsNotHTTPS(t *testing.T) {
	for _, u := range []string{"http://acme.example/.well-known/jwks.json", "acme.example/jwks.json", "https:///jwks.json", "://"} {
		if _, err := NewJWKSKeys(u); err == nil {
			t.Errorf("NewJWKSKeys(%q) made a source, want an error", u)
		}
	}
}

func TestJWKSKeysFailedFetchIsKeyResolutionFailed(t *testing.T) {
	t.Run("status", func(t *testing.T) {
		srv := newJWKSServer(t)
		srv.set("/jwks.json", jwksDoc(t, namedKey{"k1", newTestKey(t)}))
		srv.setStatus(http.StatusInternalServerError)
		_, err := newTestJWKSKeys(t, srv, "/jwks.json", newFakeClock()).Key(context.Background(), "", "k1")
		wantReason(t, err, ReasonKeyResolutionFailed)
	})
	t.Run("not found", func(t *testing.T) {
		srv := newJWKSServer(t)
		_, err := newTestJWKSKeys(t, srv, "/missing.json", newFakeClock()).Key(context.Background(), "", "k1")
		wantReason(t, err, ReasonKeyResolutionFailed)
	})
	t.Run("bad document", func(t *testing.T) {
		srv := newJWKSServer(t)
		srv.set("/jwks.json", []byte("<html>not json</html>"))
		_, err := newTestJWKSKeys(t, srv, "/jwks.json", newFakeClock()).Key(context.Background(), "", "k1")
		wantReason(t, err, ReasonKeyResolutionFailed)
	})
	t.Run("unreachable", func(t *testing.T) {
		srv := newJWKSServer(t)
		url := srv.URL
		client := srv.Client()
		srv.Close()
		src, err := NewJWKSKeys(url+"/jwks.json", WithHTTPClient(client))
		if err != nil {
			t.Fatal(err)
		}
		_, err = src.Key(context.Background(), "", "k1")
		wantReason(t, err, ReasonKeyResolutionFailed)
	})
	t.Run("untrusted certificate", func(t *testing.T) {
		srv := newJWKSServer(t)
		srv.set("/jwks.json", jwksDoc(t, namedKey{"k1", newTestKey(t)}))
		src, err := NewJWKSKeys(srv.URL + "/jwks.json")
		if err != nil {
			t.Fatal(err)
		}
		_, err = src.Key(context.Background(), "", "k1")
		wantReason(t, err, ReasonKeyResolutionFailed)
	})
}

func TestJWKSKeysConcurrentMissesFetchOnce(t *testing.T) {
	srv := newJWKSServer(t)
	srv.set("/jwks.json", jwksDoc(t, namedKey{"k1", newTestKey(t)}))
	src := newTestJWKSKeys(t, srv, "/jwks.json", newFakeClock())
	var wg sync.WaitGroup
	for i := 0; i < 20; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if _, err := src.Key(context.Background(), "", "k1"); err != nil {
				t.Error(err)
			}
		}()
	}
	wg.Wait()
	if n := srv.count("/jwks.json"); n != 1 {
		t.Fatalf("fetched %d times, want 1", n)
	}
}

// conformanceVector returns the named vector of clients/conformance/vectors.json.
func conformanceVector(t *testing.T, name string) vector {
	t.Helper()
	data, err := os.ReadFile("../conformance/vectors.json")
	if err != nil {
		t.Fatal(err)
	}
	var file struct {
		Vectors []vector `json:"vectors"`
	}
	if err := json.Unmarshal(data, &file); err != nil {
		t.Fatal(err)
	}
	for _, v := range file.Vectors {
		if v.Name == name {
			return v
		}
	}
	t.Fatalf("vectors.json has no vector %q", name)
	return vector{}
}

func conformanceJWKS(t *testing.T) []byte {
	t.Helper()
	data, err := os.ReadFile("../conformance/jwks.json")
	if err != nil {
		t.Fatal(err)
	}
	return data
}

func TestVerifyInternalJWTThroughJWKSKeys(t *testing.T) {
	srv := newJWKSServer(t)
	srv.set("/.well-known/jwks.json", conformanceJWKS(t))
	src := newTestJWKSKeys(t, srv, "/.well-known/jwks.json", newFakeClock())
	for _, name := range []string{"valid", "valid-previous-key"} {
		v := conformanceVector(t, name)
		claims, err := VerifyInternalJWT(context.Background(), v.Token, src, v.Tenant, WithTime(time.Unix(v.At, 0)))
		if err != nil {
			t.Fatalf("%s: %v", name, err)
		}
		if claims.Tenant != "acme" {
			t.Fatalf("%s: tenant %q, want acme", name, claims.Tenant)
		}
	}
	if n := srv.count("/.well-known/jwks.json"); n != 1 {
		t.Fatalf("fetched %d times, want 1", n)
	}
	v := conformanceVector(t, "unknown-kid")
	_, err := VerifyInternalJWT(context.Background(), v.Token, src, v.Tenant, WithTime(time.Unix(v.At, 0)))
	wantReason(t, err, ReasonUnknownKID)
}
