//! Mints the conformance vectors every authstar client passes, `clients/conformance/jwks.json`
//! and `clients/conformance/vectors.json`, with portcullis's own signing code
//! (`authstar-middleware`'s `sign_internal` and its claim builders), so the vectors carry what
//! portcullis mints and nothing a client invented. `clients/conformance/README.md` is the
//! contract the vectors test and says how a vector is read.
//!
//! ```text
//! cargo run --example conformance             # write the two files
//! cargo run --example conformance -- --check  # exit 1 when the files differ from what it mints
//! ```
//!
//! The keys below are test keys made for the vectors, never used anywhere else: they are not
//! secrets. ES256 signatures are randomized, so a token whose header and payload are unchanged
//! keeps the token the files already hold, which still verifies under the same fixed key: run
//! again, the generator writes the same bytes, and the committed files stay its output.

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

use authstar_middleware::jwt::internal::{
    allow_claims, api_key_claims, degraded_claims, sign_internal, BaselineIdentity, InternalClaims,
    OrganizationMembership,
};
use authstar_middleware::keys::EcKeyPair;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use jsonwebtoken::{Algorithm, EncodingKey};
use serde_json::{json, Map, Value};

/// The current internal key of tenant `acme`, published in the JWKS.
const CURRENT_KEY: &str = "-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQg64JJ8iWsz3RfyKSr
TLOrIUbLSWkval6ZefN6K8Q+y5GhRANCAASnIut7igUSXyDS/FEbQ6VgtDbYD9fM
HhUW/isSnfW6ebeQoK1qAbCoCeFoAiE+hXGWTnwuTGEynSMv6Ei7ZXYf
-----END PRIVATE KEY-----
";

/// The previous generation of the same key (ADR-0088), still published, so a client must
/// choose the key by `kid` rather than try the first.
const PREVIOUS_KEY: &str = "-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgQlWncsKSGvWPrL+s
5rEDl7D/T8kLAyrXEUA28krPEcWhRANCAARh97QW00UJRhTAYX2clQW43tlV9v/Y
D3ltKqztE/XOKgDPU7pz5UT+ZE7d+31vpy81Ym5IyVvDf+hcaoXZQRvk
-----END PRIVATE KEY-----
";

/// A key the JWKS leaves out: it signs the unknown-`kid` and the forged vectors.
const UNPUBLISHED_KEY: &str = "-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQg1ETQ79NRJYhjxcEb
AUn0klPKXBl+kTFTjaWcOlTM/LShRANCAATlkSfbaqgFIywxCAT+h30mfy30D8um
MDfTryHzAZtepMq45ozYAM3hlmCIhgCFjIW+RwWY/zDihcxKyXz7OanG
-----END PRIVATE KEY-----
";

/// The tenant every vector expects.
const TENANT: &str = "acme";

/// The time every vector is verified at: 2026-01-01T00:00:00Z, in seconds since the epoch.
const AT: u64 = 1_767_225_600;

/// The claims a client returns, in the order the README lists them: the payload's claims
/// with portcullis's names, and `tenant` from the verified protected header. A payload claim
/// outside this list stops the generator, so a claim portcullis adds reaches the contract
/// before any vector.
const CONTRACT_CLAIMS: [&str; 14] = [
    "sub",
    "idp",
    "identityHash",
    "tenant",
    "enrichmentStatus",
    "accountId",
    "organizationMemberships",
    "roles",
    "permissions",
    "usage",
    "isNewAccount",
    "apiKeyId",
    "iat",
    "exp",
];

/// The claims a client returns as an empty list, never as absent, when the payload omits them.
const LIST_CLAIMS: [&str; 3] = ["organizationMemberships", "roles", "permissions"];

/// One vector: a token, the time and tenant to verify it at, and the claims or the reason.
struct Vector {
    name: &'static str,
    description: &'static str,
    token: String,
    expect: Expect,
}

enum Expect {
    Claims(Value),
    Reason(&'static str),
}

fn key(pem: &str) -> EcKeyPair {
    EcKeyPair::from_pem_bytes(pem.as_bytes()).expect("portcullis parses the test key")
}

fn identity() -> BaselineIdentity<'static> {
    BaselineIdentity {
        email: "admin@example.com",
        idp: "dex",
        identity_hash: "3f2b9c1e7a",
    }
}

/// Sets the token's lifetime to `exp - iat`, as portcullis sets it, ending at `exp`.
fn timed(mut claims: InternalClaims, exp: u64) -> InternalClaims {
    let ttl = claims.exp - claims.iat;
    claims.exp = exp;
    claims.iat = exp - ttl;
    claims
}

/// Live at [`AT`]: issued 10 seconds before it.
fn live(claims: InternalClaims) -> InternalClaims {
    let ttl = claims.exp - claims.iat;
    timed(claims, AT - 10 + ttl)
}

fn valid_claims() -> InternalClaims {
    live(allow_claims(
        identity(),
        "acct-1".to_string(),
        Vec::new(),
        vec!["member".to_string()],
        vec!["tenant:manage".to_string()],
        Value::Null,
        false,
    ))
}

/// Every claim `allow_claims` can set, set.
fn memberships_claims() -> InternalClaims {
    live(allow_claims(
        identity(),
        "acct-1".to_string(),
        vec![
            OrganizationMembership {
                organization_id: "org-1".to_string(),
                roles: vec!["manager".to_string(), "member".to_string()],
            },
            OrganizationMembership {
                organization_id: "org-2".to_string(),
                roles: vec!["member".to_string()],
            },
        ],
        vec!["member".to_string(), "beta".to_string()],
        vec!["tenant:manage".to_string(), "billing:manage".to_string()],
        json!({ "seats": { "used": 3, "limit": 5 } }),
        true,
    ))
}

fn degraded() -> InternalClaims {
    live(degraded_claims(identity()))
}

fn api_key() -> InternalClaims {
    live(api_key_claims(
        "admin@example.com".to_string(),
        "key-7f3a".to_string(),
        Some("acct-1".to_string()),
        vec!["reader".to_string()],
    ))
}

/// The claims a client returns for `claims` signed for `tenant`: every contract claim, an
/// absent optional claim as `null`, an absent list as `[]`.
fn expected(claims: &InternalClaims, tenant: &str) -> Value {
    let mut payload = match serde_json::to_value(claims).expect("serialize the claims") {
        Value::Object(map) => map,
        _ => unreachable!("claims serialize as an object"),
    };
    payload.insert("tenant".to_string(), Value::String(tenant.to_string()));
    for name in payload.keys() {
        assert!(
            CONTRACT_CLAIMS.contains(&name.as_str()),
            "portcullis mints the claim {name:?}, which the contract does not name: add it to \
             clients/conformance/README.md, CONTRACT_CLAIMS here, and every client, then run \
             this again",
        );
    }
    let mut out = Map::new();
    for name in CONTRACT_CLAIMS {
        let value = payload.remove(name).unwrap_or_else(|| {
            if LIST_CLAIMS.contains(&name) {
                Value::Array(Vec::new())
            } else {
                Value::Null
            }
        });
        out.insert(name.to_string(), value);
    }
    Value::Object(out)
}

fn b64_json(value: &Value) -> String {
    URL_SAFE_NO_PAD.encode(serde_json::to_vec(value).expect("serialize"))
}

/// A token with `header` and `claims`, signed ES256 by `key` outside `sign_internal`: for the
/// faults `sign_internal` cannot make.
fn sign_by_hand(key: &EcKeyPair, header: &Value, claims: &Value) -> String {
    let message = format!("{}.{}", b64_json(header), b64_json(claims));
    let signature = jsonwebtoken::crypto::sign(message.as_bytes(), &key.encoding, Algorithm::ES256)
        .expect("sign ES256");
    format!("{message}.{signature}")
}

fn mint(key: &EcKeyPair, claims: &InternalClaims, tenant: &str) -> String {
    sign_internal(key, claims, tenant).expect("portcullis signs the claims")
}

fn vectors(current: &EcKeyPair, previous: &EcKeyPair, unpublished: &EcKeyPair) -> Vec<Vector> {
    let claims = |claims: &InternalClaims| Expect::Claims(expected(claims, TENANT));
    let mut v = Vec::new();

    let c = valid_claims();
    v.push(Vector {
        name: "valid",
        description: "An enriched token under the current key verifies and returns its claims.",
        token: mint(current, &c, TENANT),
        expect: claims(&c),
    });

    let c = valid_claims();
    v.push(Vector {
        name: "valid-previous-key",
        description: "A token under the previous key generation, still published, verifies: \
                      the key is chosen by kid.",
        token: mint(previous, &c, TENANT),
        expect: claims(&c),
    });

    let c = degraded();
    v.push(Vector {
        name: "degraded",
        description: "A degraded token verifies and returns its claims, with no account, roles, \
                      permissions, or memberships: never an error.",
        token: mint(current, &c, TENANT),
        expect: claims(&c),
    });

    let c = api_key();
    v.push(Vector {
        name: "api-key",
        description: "A token minted from an API key verifies and returns its apiKeyId.",
        token: mint(current, &c, TENANT),
        expect: claims(&c),
    });

    let c = memberships_claims();
    v.push(Vector {
        name: "organization-memberships",
        description: "A token with every claim portcullis sets, organization memberships, \
                      usage, and isNewAccount among them, returns each as signed.",
        token: mint(current, &c, TENANT),
        expect: claims(&c),
    });

    let c = timed(valid_claims(), AT - 3);
    v.push(Vector {
        name: "inside-leeway",
        description: "A token 3 seconds past its exp, inside the 5-second leeway, verifies.",
        token: mint(current, &c, TENANT),
        expect: claims(&c),
    });

    v.push(Vector {
        name: "expired",
        description: "A token an hour past its exp is refused as expired.",
        token: mint(current, &timed(valid_claims(), AT - 3600), TENANT),
        expect: Expect::Reason("expired"),
    });

    v.push(Vector {
        name: "wrong-tenant",
        description: "A token portcullis minted for tenant globex is refused by a client that \
                      expects acme.",
        token: mint(current, &valid_claims(), "globex"),
        expect: Expect::Reason("wrong-tenant"),
    });

    v.push(Vector {
        name: "unknown-kid",
        description: "A token under a key the JWKS does not hold is refused as unknown-kid.",
        token: mint(unpublished, &valid_claims(), TENANT),
        expect: Expect::Reason("unknown-kid"),
    });

    let forged = {
        let mut forger = key(UNPUBLISHED_KEY);
        forger.kid = current.kid.clone();
        mint(&forger, &valid_claims(), TENANT)
    };
    v.push(Vector {
        name: "forged-signature",
        description: "A token naming the current key's kid but signed by another key is \
                      refused as signature-invalid.",
        token: forged,
        expect: Expect::Reason("signature-invalid"),
    });

    let payload = serde_json::to_value(valid_claims()).expect("serialize");
    let hs256 = {
        // The classic algorithm-confusion forgery: HS256 with the public key's PEM as the secret.
        let header = json!({ "typ": "JWT", "alg": "HS256", "kid": current.kid, "tenant": TENANT });
        let message = format!("{}.{}", b64_json(&header), b64_json(&payload));
        let secret = EncodingKey::from_secret(current.public_key_pem.as_bytes());
        let signature = jsonwebtoken::crypto::sign(message.as_bytes(), &secret, Algorithm::HS256)
            .expect("sign HS256");
        format!("{message}.{signature}")
    };
    v.push(Vector {
        name: "wrong-algorithm-hs256",
        description: "A token signed HS256 with the public key's PEM as the secret is refused \
                      as wrong-algorithm.",
        token: hs256,
        expect: Expect::Reason("wrong-algorithm"),
    });

    let none = format!(
        "{}.{}.",
        b64_json(&json!({ "typ": "JWT", "alg": "none", "kid": current.kid, "tenant": TENANT })),
        b64_json(&payload),
    );
    v.push(Vector {
        name: "wrong-algorithm-none",
        description: "An unsigned token, alg none, is refused as wrong-algorithm.",
        token: none,
        expect: Expect::Reason("wrong-algorithm"),
    });

    v.push(Vector {
        name: "missing-tenant",
        description: "A token whose protected header has no tenant, otherwise valid, is \
                      refused as missing-claim.",
        token: sign_by_hand(
            current,
            &json!({ "typ": "JWT", "alg": "ES256", "kid": current.kid }),
            &payload,
        ),
        expect: Expect::Reason("missing-claim"),
    });

    let mut no_sub = payload.clone();
    no_sub.as_object_mut().expect("object").remove("sub");
    v.push(Vector {
        name: "missing-sub",
        description: "A token with no sub, otherwise valid, is refused as missing-claim.",
        token: sign_by_hand(
            current,
            &json!({ "typ": "JWT", "alg": "ES256", "kid": current.kid, "tenant": TENANT }),
            &no_sub,
        ),
        expect: Expect::Reason("missing-claim"),
    });

    v.push(Vector {
        name: "malformed-segments",
        description: "A token of two segments is refused as malformed.",
        token: "eyJhbGciOiJFUzI1NiJ9.e30".to_string(),
        expect: Expect::Reason("malformed"),
    });

    v.push(Vector {
        name: "malformed-header",
        description: "A token whose header is not base64url JSON is refused as malformed.",
        token: "!!.e30.c2ln".to_string(),
        expect: Expect::Reason("malformed"),
    });

    v
}

/// The tokens the vectors file at `path` holds, by vector name; none when it does not exist.
fn existing_tokens(path: &Path) -> BTreeMap<String, String> {
    let Ok(bytes) = std::fs::read(path) else {
        return BTreeMap::new();
    };
    let file: Value = serde_json::from_slice(&bytes).unwrap_or_else(|e| {
        panic!(
            "{} is not JSON: {e}; delete it and run again",
            path.display()
        )
    });
    file["vectors"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|v| {
            Some((
                v["name"].as_str()?.to_string(),
                v["token"].as_str()?.to_string(),
            ))
        })
        .collect()
}

/// The header and payload segments of a token, which its signature covers.
fn signed_part(token: &str) -> &str {
    token.rsplit_once('.').map_or(token, |(message, _)| message)
}

fn vectors_json(vectors: Vec<Vector>, keep: &BTreeMap<String, String>) -> Value {
    let vectors: Vec<Value> = vectors
        .into_iter()
        .map(|v| {
            let token = match keep.get(v.name) {
                Some(old) if signed_part(old) == signed_part(&v.token) => old.clone(),
                _ => v.token,
            };
            let mut entry = json!({
                "name": v.name,
                "description": v.description,
                "token": token,
                "at": AT,
                "tenant": TENANT,
            });
            let object = entry.as_object_mut().expect("object");
            match v.expect {
                Expect::Claims(claims) => object.insert("claims".to_string(), claims),
                Expect::Reason(reason) => object.insert("reason".to_string(), json!(reason)),
            };
            entry
        })
        .collect();
    json!({
        "description": "Conformance vectors for the internal JWT. Each client verifies every \
                        token at its `at` for its `tenant` against jwks.json, and returns \
                        `claims` or refuses with `reason`. See README.md.",
        "generator": "clients/rust/examples/conformance.rs",
        "vectors": vectors,
    })
}

fn pretty(value: &Value) -> String {
    let mut text = serde_json::to_string_pretty(value).expect("serialize");
    text.push('\n');
    text
}

fn main() {
    let check = std::env::args().skip(1).any(|a| a == "--check");
    let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../conformance");
    let (jwks_path, vectors_path) = (dir.join("jwks.json"), dir.join("vectors.json"));

    let (current, previous, unpublished) =
        (key(CURRENT_KEY), key(PREVIOUS_KEY), key(UNPUBLISHED_KEY));
    let jwks = pretty(&json!({ "keys": [current.to_jwk(), previous.to_jwk()] }));
    let keep = existing_tokens(&vectors_path);
    let vectors = pretty(&vectors_json(
        vectors(&current, &previous, &unpublished),
        &keep,
    ));

    if check {
        let mut stale = Vec::new();
        for (path, want) in [(&jwks_path, &jwks), (&vectors_path, &vectors)] {
            if std::fs::read_to_string(path).ok().as_deref() != Some(want.as_str()) {
                stale.push(path.display().to_string());
            }
        }
        if !stale.is_empty() {
            eprintln!(
                "conformance files differ from what portcullis mints: {}; run `cargo run \
                 --example conformance` in clients/rust and commit them",
                stale.join(", ")
            );
            std::process::exit(1);
        }
        return;
    }

    std::fs::create_dir_all(&dir).expect("create clients/conformance");
    std::fs::write(&jwks_path, jwks).expect("write jwks.json");
    std::fs::write(&vectors_path, vectors).expect("write vectors.json");
    eprintln!(
        "wrote {} and {}",
        jwks_path.display(),
        vectors_path.display()
    );
}
