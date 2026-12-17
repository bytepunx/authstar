//! Verifies tokens of two tenants through `PerTenantJwksKeys` against a local HTTPS server that
//! serves each tenant's JWKS at its `authstar.<domain>` host, under a test CA, with tokens
//! minted by portcullis's own `sign_internal`.
#![cfg(feature = "jwks")]

use std::collections::HashMap;
use std::net::SocketAddr;
use std::sync::{Arc, Mutex};

use authstar_client::{
    verify_internal_jwt, verify_internal_jwt_per_tenant, BoxError, ErrorReason, PerTenantJwksKeys,
};
use authstar_middleware::jwt::internal::{allow_claims, sign_internal, BaselineIdentity};
use authstar_middleware::keys::EcKeyPair;
use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use rcgen::{BasicConstraints, CertificateParams, DnType, IsCa, KeyPair};
use ring::rand::SystemRandom;
use ring::signature::{EcdsaKeyPair, ECDSA_P256_SHA256_FIXED_SIGNING};
use serde_json::json;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;
use tokio_rustls::rustls::pki_types::{PrivateKeyDer, PrivatePkcs8KeyDer};
use tokio_rustls::rustls::{self, ServerConfig};
use tokio_rustls::TlsAcceptor;

const ACME_DOMAIN: &str = "acme.test";
const GLOBEX_DOMAIN: &str = "globex.test";

/// A keypair built as portcullis builds one from a signet secret: a PKCS#8 PEM.
fn portcullis_keypair() -> EcKeyPair {
    let pkcs8 =
        EcdsaKeyPair::generate_pkcs8(&ECDSA_P256_SHA256_FIXED_SIGNING, &SystemRandom::new())
            .expect("generate a P-256 key");
    let body = STANDARD.encode(pkcs8.as_ref());
    let mut pem = String::from("-----BEGIN PRIVATE KEY-----\n");
    for line in body.as_bytes().chunks(64) {
        pem.push_str(std::str::from_utf8(line).unwrap());
        pem.push('\n');
    }
    pem.push_str("-----END PRIVATE KEY-----\n");
    EcKeyPair::from_pem_bytes(pem.as_bytes()).expect("portcullis parses the key")
}

fn token(key: &EcKeyPair, tenant: &str) -> String {
    let claims = allow_claims(
        BaselineIdentity {
            email: "admin@example.com",
            idp: "dex",
            identity_hash: "abc123",
        },
        "acct-1".to_string(),
        vec![],
        vec!["member".to_string()],
        vec![],
        json!({}),
        false,
    );
    sign_internal(key, &claims, tenant).unwrap()
}

/// An HTTPS server on 127.0.0.1 that answers each `GET /.well-known/jwks.json` with the JWKS of
/// the host the request names, and records every host it was asked for.
struct JwksServer {
    addr: SocketAddr,
    ca_pem: String,
    requests: Arc<Mutex<Vec<String>>>,
}

impl JwksServer {
    async fn start(jwks_by_host: HashMap<String, serde_json::Value>) -> Self {
        let hosts: Vec<String> = jwks_by_host.keys().cloned().collect();
        let ca_key = KeyPair::generate().unwrap();
        let mut ca_params = CertificateParams::new(Vec::<String>::new()).unwrap();
        ca_params.is_ca = IsCa::Ca(BasicConstraints::Unconstrained);
        ca_params
            .distinguished_name
            .push(DnType::CommonName, "authstar-client test CA");
        let ca = ca_params.self_signed(&ca_key).unwrap();
        let leaf_key = KeyPair::generate().unwrap();
        let mut leaf_params = CertificateParams::new(hosts).unwrap();
        leaf_params
            .distinguished_name
            .push(DnType::CommonName, "authstar-client test JWKS host");
        let leaf = leaf_params.signed_by(&leaf_key, &ca, &ca_key).unwrap();

        let provider = Arc::new(rustls::crypto::ring::default_provider());
        let config = ServerConfig::builder_with_provider(provider)
            .with_safe_default_protocol_versions()
            .unwrap()
            .with_no_client_auth()
            .with_single_cert(
                vec![leaf.der().clone()],
                PrivateKeyDer::Pkcs8(PrivatePkcs8KeyDer::from(leaf_key.serialize_der())),
            )
            .unwrap();
        let acceptor = TlsAcceptor::from(Arc::new(config));
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let requests = Arc::new(Mutex::new(Vec::new()));
        let seen = Arc::clone(&requests);
        let jwks_by_host = Arc::new(jwks_by_host);
        tokio::spawn(async move {
            loop {
                let Ok((stream, _)) = listener.accept().await else {
                    return;
                };
                let (acceptor, seen, jwks_by_host) = (
                    acceptor.clone(),
                    Arc::clone(&seen),
                    Arc::clone(&jwks_by_host),
                );
                tokio::spawn(async move {
                    let Ok(mut tls) = acceptor.accept(stream).await else {
                        return;
                    };
                    let request = read_head(&mut tls).await;
                    let host = header_value(&request, "host").unwrap_or_default();
                    seen.lock().unwrap().push(host.clone());
                    let response = match jwks_by_host.get(&host) {
                        Some(jwks) if request.starts_with("GET /.well-known/jwks.json ") => {
                            let body = jwks.to_string();
                            format!(
                                "HTTP/1.1 200 OK\r\ncontent-type: application/json\r\n\
                                 content-length: {}\r\nconnection: close\r\n\r\n{body}",
                                body.len()
                            )
                        }
                        _ => "HTTP/1.1 404 Not Found\r\ncontent-length: 0\r\nconnection: close\r\n\r\n"
                            .to_string(),
                    };
                    let _ = tls.write_all(response.as_bytes()).await;
                    let _ = tls.shutdown().await;
                });
            }
        });
        Self {
            addr,
            ca_pem: ca.pem(),
            requests,
        }
    }

    /// A client that trusts the test CA and reaches every given host at this server, over
    /// rustls as the crate's own `rustls-tls` reqwest does (the test build also has the
    /// native TLS backend, through dev-dependencies).
    fn client(&self, hosts: &[&str]) -> reqwest::Client {
        let mut builder = reqwest::Client::builder()
            .use_rustls_tls()
            .add_root_certificate(reqwest::Certificate::from_pem(self.ca_pem.as_bytes()).unwrap());
        for host in hosts {
            builder = builder.resolve(host, self.addr);
        }
        builder.build().unwrap()
    }

    fn requests(&self) -> Vec<String> {
        self.requests.lock().unwrap().clone()
    }
}

async fn read_head<S: AsyncReadExt + Unpin>(stream: &mut S) -> String {
    let mut head = Vec::new();
    let mut buf = [0u8; 1024];
    while !head.windows(4).any(|w| w == b"\r\n\r\n") {
        match stream.read(&mut buf).await {
            Ok(0) | Err(_) => break,
            Ok(n) => head.extend_from_slice(&buf[..n]),
        }
    }
    String::from_utf8_lossy(&head).into_owned()
}

fn header_value(head: &str, name: &str) -> Option<String> {
    head.lines().find_map(|line| {
        let (key, value) = line.split_once(':')?;
        key.trim()
            .eq_ignore_ascii_case(name)
            .then(|| value.trim().to_string())
    })
}

/// Two tenants, each with its own key, served at `authstar.<domain>`; and a source whose
/// resolver maps `acme` and `globex` to `domains`' answers and knows no other tenant.
struct Fixture {
    server: JwksServer,
    acme: EcKeyPair,
    globex: EcKeyPair,
    resolved: Arc<Mutex<Vec<String>>>,
}

impl Fixture {
    async fn start() -> Self {
        let (acme, globex) = (portcullis_keypair(), portcullis_keypair());
        let server = JwksServer::start(HashMap::from([
            (
                format!("authstar.{ACME_DOMAIN}"),
                json!({ "keys": [acme.to_jwk()] }),
            ),
            (
                format!("authstar.{GLOBEX_DOMAIN}"),
                json!({ "keys": [globex.to_jwk()] }),
            ),
        ]))
        .await;
        Self {
            server,
            acme,
            globex,
            resolved: Arc::default(),
        }
    }

    /// A per-tenant source whose resolver answers from `domains`.
    fn source(
        &self,
        domains: &[(&str, &str)],
    ) -> PerTenantJwksKeys<
        impl Fn(String) -> std::future::Ready<Result<Option<String>, BoxError>> + Send + Sync,
    > {
        let domains: HashMap<String, String> = domains
            .iter()
            .map(|(t, d)| (t.to_string(), d.to_string()))
            .collect();
        let resolved = Arc::clone(&self.resolved);
        let client = self.server.client(&[
            &format!("authstar.{ACME_DOMAIN}"),
            &format!("authstar.{GLOBEX_DOMAIN}"),
        ]);
        PerTenantJwksKeys::with_client(
            move |tenant: String| {
                resolved.lock().unwrap().push(tenant.clone());
                std::future::ready(Ok(domains.get(&tenant).cloned()))
            },
            client,
        )
    }

    fn resolved(&self) -> Vec<String> {
        self.resolved.lock().unwrap().clone()
    }
}

const BOTH: &[(&str, &str)] = &[("acme", ACME_DOMAIN), ("globex", GLOBEX_DOMAIN)];

#[tokio::test]
async fn each_tenants_token_verifies_under_its_own_domains_jwks() {
    let fixture = Fixture::start().await;
    let keys = fixture.source(BOTH);

    let claims = verify_internal_jwt_per_tenant(&token(&fixture.acme, "acme"), &keys)
        .await
        .unwrap();
    assert_eq!(claims.tenant, "acme");
    let claims = verify_internal_jwt_per_tenant(&token(&fixture.globex, "globex"), &keys)
        .await
        .unwrap();
    assert_eq!(claims.tenant, "globex");

    let mut hosts = fixture.server.requests();
    hosts.sort();
    assert_eq!(
        hosts,
        vec![
            format!("authstar.{ACME_DOMAIN}"),
            format!("authstar.{GLOBEX_DOMAIN}")
        ]
    );
}

#[tokio::test]
async fn a_tenant_is_resolved_and_fetched_once_for_many_tokens() {
    let fixture = Fixture::start().await;
    let keys = fixture.source(BOTH);
    for _ in 0..3 {
        let token = token(&fixture.acme, "acme");
        assert!(verify_internal_jwt_per_tenant(&token, &keys.clone())
            .await
            .is_ok());
    }
    assert_eq!(fixture.resolved(), vec!["acme"]);
    assert_eq!(fixture.server.requests().len(), 1);
}

#[tokio::test]
async fn a_token_of_one_tenant_is_refused_under_another_tenants_keys() {
    let fixture = Fixture::start().await;
    // The resolver sends acme to globex's domain: acme's token does not verify there.
    let keys = fixture.source(&[("acme", GLOBEX_DOMAIN)]);
    let err = verify_internal_jwt_per_tenant(&token(&fixture.acme, "acme"), &keys)
        .await
        .unwrap_err();
    assert!(
        matches!(
            err.reason(),
            ErrorReason::UnknownKid | ErrorReason::SignatureInvalid
        ),
        "{err}"
    );
    assert_eq!(
        fixture.server.requests(),
        vec![format!("authstar.{GLOBEX_DOMAIN}")]
    );
}

#[tokio::test]
async fn a_token_signed_by_another_tenant_claiming_this_one_is_refused() {
    let fixture = Fixture::start().await;
    let keys = fixture.source(BOTH);
    // globex signs a token whose header names acme: acme's keys do not hold globex's key.
    let forged = token(&fixture.globex, "acme");
    let err = verify_internal_jwt_per_tenant(&forged, &keys)
        .await
        .unwrap_err();
    assert_eq!(err.reason(), ErrorReason::UnknownKid, "{err}");
}

#[tokio::test]
async fn a_tenant_that_is_not_a_slug_is_refused_before_any_resolve_or_fetch() {
    let fixture = Fixture::start().await;
    let keys = fixture.source(BOTH);
    for tenant in ["acme.test", "acme/../globex", "a/b", "Acme"] {
        let err = verify_internal_jwt_per_tenant(&token(&fixture.acme, tenant), &keys)
            .await
            .unwrap_err();
        assert_eq!(err.reason(), ErrorReason::MissingClaim, "{tenant}: {err}");
    }
    assert!(fixture.resolved().is_empty());
    assert!(fixture.server.requests().is_empty());
}

#[tokio::test]
async fn an_unknown_tenant_is_key_resolution_failed_and_asked_again_later() {
    let fixture = Fixture::start().await;
    let keys = fixture.source(&[("acme", ACME_DOMAIN)]);
    for _ in 0..2 {
        let err = verify_internal_jwt_per_tenant(&token(&fixture.globex, "globex"), &keys)
            .await
            .unwrap_err();
        assert_eq!(err.reason(), ErrorReason::KeyResolutionFailed, "{err}");
    }
    assert_eq!(fixture.resolved(), vec!["globex", "globex"]);
    assert!(fixture.server.requests().is_empty());
}

#[tokio::test]
async fn a_resolver_error_is_key_resolution_failed() {
    let fixture = Fixture::start().await;
    let keys = PerTenantJwksKeys::with_client(
        |_tenant: String| async { Err::<Option<String>, BoxError>("tower is unreachable".into()) },
        fixture.server.client(&[]),
    );
    let err = verify_internal_jwt_per_tenant(&token(&fixture.acme, "acme"), &keys)
        .await
        .unwrap_err();
    assert_eq!(err.reason(), ErrorReason::KeyResolutionFailed, "{err}");
    assert!(fixture.server.requests().is_empty());
}

#[tokio::test]
async fn the_fixed_tenant_mode_still_checks_the_tenant() {
    let fixture = Fixture::start().await;
    let keys = authstar_client::JwksKeys::with_client(
        &format!("https://authstar.{ACME_DOMAIN}/.well-known/jwks.json"),
        fixture.server.client(&[&format!("authstar.{ACME_DOMAIN}")]),
    )
    .unwrap();
    let acme = token(&fixture.acme, "acme");
    assert!(verify_internal_jwt(&acme, &keys, "acme").await.is_ok());
    let err = verify_internal_jwt(&acme, &keys, "globex")
        .await
        .unwrap_err();
    assert_eq!(err.reason(), ErrorReason::WrongTenant);
}
