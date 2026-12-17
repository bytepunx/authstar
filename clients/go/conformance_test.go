package authstar

import (
	"context"
	"encoding/json"
	"os"
	"reflect"
	"testing"
	"time"
)

type vector struct {
	Name        string          `json:"name"`
	Description string          `json:"description"`
	Token       string          `json:"token"`
	At          int64           `json:"at"`
	Tenant      string          `json:"tenant"`
	Claims      json.RawMessage `json:"claims"`
	Reason      *Reason         `json:"reason"`
}

// TestConformance checks every vector in clients/conformance against its JWKS.
func TestConformance(t *testing.T) {
	jwks, err := os.ReadFile("../conformance/jwks.json")
	if err != nil {
		t.Fatal(err)
	}
	keys, err := StaticKeysFromJWKS(jwks)
	if err != nil {
		t.Fatal(err)
	}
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
	if len(file.Vectors) == 0 {
		t.Fatal("vectors.json holds no vectors")
	}
	for _, v := range file.Vectors {
		t.Run(v.Name, func(t *testing.T) {
			claims, err := VerifyInternalJWT(context.Background(), v.Token, keys, v.Tenant, WithTime(time.Unix(v.At, 0)))
			if v.Reason != nil {
				if claims != nil {
					t.Fatalf("%s: got claims, want reason %q", v.Description, *v.Reason)
				}
				wantReason(t, err, *v.Reason)
				return
			}
			if err != nil {
				t.Fatalf("%s: %v", v.Description, err)
			}
			got, err := json.Marshal(claims)
			if err != nil {
				t.Fatal(err)
			}
			var gotMap, wantMap map[string]any
			if err := json.Unmarshal(got, &gotMap); err != nil {
				t.Fatal(err)
			}
			if err := json.Unmarshal(v.Claims, &wantMap); err != nil {
				t.Fatal(err)
			}
			if !reflect.DeepEqual(gotMap, wantMap) {
				t.Fatalf("%s:\n got  %s\n want %s", v.Description, got, v.Claims)
			}
		})
	}
}
