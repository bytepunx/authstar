package authstar

import (
	"context"
	"crypto/ecdsa"
	"crypto/elliptic"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
)

// Key is one ES256 public key of a tenant's key set, named by its kid.
type Key struct {
	// KID is the key's ID, which a token's header names.
	KID string
	// PublicKey is the P-256 public key.
	PublicKey *ecdsa.PublicKey
}

// KeySource answers the public key a token's kid names.
//
// tenant is the token's unverified header tenant, given so that a per-tenant source can
// choose which tenant's keys to look in; a source for one key set ignores it. A source
// refuses with an *Error whose reason is ReasonUnknownKID or ReasonKeyResolutionFailed.
// A KeySource is safe for concurrent use.
type KeySource interface {
	Key(ctx context.Context, tenant, kid string) (*ecdsa.PublicKey, error)
}

type jwk struct {
	Kty string `json:"kty"`
	Crv string `json:"crv"`
	Kid string `json:"kid"`
	X   string `json:"x"`
	Y   string `json:"y"`
}

// ParseJWKS reads the EC P-256 keys of a JWKS document, as portcullis serves it.
// Entries of another key type or curve are left out. A document that does not parse, or a
// P-256 entry whose point is not valid, is an *Error with ReasonKeyResolutionFailed.
func ParseJWKS(data []byte) ([]Key, error) {
	var doc struct {
		Keys []jwk `json:"keys"`
	}
	if err := json.Unmarshal(data, &doc); err != nil {
		return nil, refuse(ReasonKeyResolutionFailed, fmt.Errorf("parse JWKS: %w", err))
	}
	if doc.Keys == nil {
		return nil, refuse(ReasonKeyResolutionFailed, errors.New("parse JWKS: no keys array"))
	}
	keys := make([]Key, 0, len(doc.Keys))
	for i, k := range doc.Keys {
		if k.Kty != "EC" || k.Crv != "P-256" {
			continue
		}
		pub, err := p256Point(k.X, k.Y)
		if err != nil {
			return nil, refuse(ReasonKeyResolutionFailed, fmt.Errorf("parse JWKS key %d (kid %q): %w", i, k.Kid, err))
		}
		keys = append(keys, Key{KID: k.Kid, PublicKey: pub})
	}
	return keys, nil
}

func p256Point(x, y string) (*ecdsa.PublicKey, error) {
	xb, err := base64.RawURLEncoding.DecodeString(x)
	if err != nil {
		return nil, fmt.Errorf("x is not base64url: %w", err)
	}
	yb, err := base64.RawURLEncoding.DecodeString(y)
	if err != nil {
		return nil, fmt.Errorf("y is not base64url: %w", err)
	}
	if len(xb) != 32 || len(yb) != 32 {
		return nil, fmt.Errorf("x and y must be 32 bytes, got %d and %d", len(xb), len(yb))
	}
	point := make([]byte, 0, 65)
	point = append(point, 4)
	point = append(point, xb...)
	point = append(point, yb...)
	return ecdsa.ParseUncompressedPublicKey(elliptic.P256(), point)
}

// StaticKeys is a fixed key set, such as one read from a JWKS file at start-up.
type StaticKeys struct {
	keys map[string]*ecdsa.PublicKey
}

// NewStaticKeys returns a key source holding keys.
func NewStaticKeys(keys ...Key) *StaticKeys {
	m := make(map[string]*ecdsa.PublicKey, len(keys))
	for _, k := range keys {
		m[k.KID] = k.PublicKey
	}
	return &StaticKeys{keys: m}
}

// StaticKeysFromJWKS returns a key source holding the keys of a JWKS document.
func StaticKeysFromJWKS(data []byte) (*StaticKeys, error) {
	keys, err := ParseJWKS(data)
	if err != nil {
		return nil, err
	}
	return NewStaticKeys(keys...), nil
}

// Key answers the key kid names, or ReasonUnknownKID; tenant is ignored.
func (s *StaticKeys) Key(_ context.Context, _, kid string) (*ecdsa.PublicKey, error) {
	if k, ok := s.keys[kid]; ok {
		return k, nil
	}
	return nil, refuse(ReasonUnknownKID, fmt.Errorf("no key has kid %q", kid))
}
