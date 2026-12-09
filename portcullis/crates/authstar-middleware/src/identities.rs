//! tower's identity resolution call (Story 006) — distinct from `enricher.rs`'s per-request
//! `/enrich` call: this one runs once, at login time, sending the *full* ordered candidate-hash
//! list (every still-retained identity-hash key generation, current first) so a `sub` hashed
//! under a since-rotated-out key can still be matched (ADR 0028's aliasing), and can create a
//! brand new account when nothing matches.
//!
//! Same wire-contract caveat as `enricher.rs`: the precise byte-for-byte shape below is this
//! pass's own reasonable contract, isolated here for easy adjustment once tower's real
//! `/identities/resolve` (or its ADR) is available to check against.

use std::time::Duration;

use serde::{Deserialize, Serialize};

/// The whole budget portcullis gives one `POST /identities/resolve`, under the 30 s of
/// `tower_http_client`: 15 s, so a login rides out a Postgres stall in tower of several seconds
/// (I-0084) rather than answering 500 after 5 s. There is no retry: tower's resolve of a new
/// identity is a find, then a create, so two at once could make two accounts.
pub const RESOLVE_TIMEOUT: Duration = Duration::from_secs(15);

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase", tag = "type")]
enum Redeem<'a> {
    #[serde(rename = "invite")]
    Invite { token: &'a str },
}

#[derive(Debug, Clone, Serialize)]
struct ResolveRequestBody<'a> {
    tenant: &'a str,
    idp: &'a str,
    #[serde(rename = "identityHashes")]
    identity_hashes: &'a [String],
    // The provider's email, a hint tower files the new account's contact
    // under (tower Story 003): an invite names its contact, so without it a
    // first login's invite can never be redeemed (S-0017).
    email: &'a str,
    // ADR 0092: an invite token carried through the OAuth round trip via the
    // `authstar-pending-invite` cookie (set at login initiation, read back
    // here) -- tower's own `/identities/resolve` already applies this if
    // present; portcullis previously never sent it at all, so no invite
    // ever actually granted anything on redemption.
    #[serde(skip_serializing_if = "Option::is_none")]
    redeem: Option<Redeem<'a>>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IdentityResolution {
    pub account_id: String,
    #[serde(default)]
    pub is_new_account: bool,
}

#[derive(Debug, thiserror::Error)]
pub enum IdentityResolveError {
    #[error("request to tower failed: {0}")]
    Request(String),
    #[error("tower returned HTTP {0}")]
    HttpStatus(u16),
    #[error("malformed response from tower: {0}")]
    Malformed(String),
}

/// Resolves the login's identity at tower within [`RESOLVE_TIMEOUT`].
pub async fn resolve_identity(
    client: &reqwest::Client,
    tower_base_url: &str,
    tenant: &str,
    idp: &str,
    candidate_hashes: &[String],
    email: &str,
    invite_token: Option<&str>,
) -> Result<IdentityResolution, IdentityResolveError> {
    resolve_identity_within(
        RESOLVE_TIMEOUT,
        client,
        tower_base_url,
        tenant,
        idp,
        candidate_hashes,
        email,
        invite_token,
    )
    .await
}

/// Resolves the login's identity at tower within `budget`, failing with
/// [`IdentityResolveError::Request`] when tower has not answered by then; a test gives a short
/// budget so that it need not wait the whole [`RESOLVE_TIMEOUT`].
// The budget is the one argument past `resolve_identity`'s seven, which are the wire request's
// own fields and the client; bundling them in a struct for a test seam would hide that.
#[allow(clippy::too_many_arguments)]
pub async fn resolve_identity_within(
    budget: Duration,
    client: &reqwest::Client,
    tower_base_url: &str,
    tenant: &str,
    idp: &str,
    candidate_hashes: &[String],
    email: &str,
    invite_token: Option<&str>,
) -> Result<IdentityResolution, IdentityResolveError> {
    let url = format!(
        "{}/identities/resolve",
        tower_base_url.trim_end_matches('/')
    );
    let body = ResolveRequestBody {
        tenant,
        idp,
        identity_hashes: candidate_hashes,
        email,
        redeem: invite_token.map(|token| Redeem::Invite { token }),
    };

    let response = client
        .post(&url)
        .json(&body)
        .timeout(budget)
        .send()
        .await
        .map_err(|e| IdentityResolveError::Request(e.to_string()))?;

    let status = response.status();
    if !status.is_success() {
        return Err(IdentityResolveError::HttpStatus(status.as_u16()));
    }

    response
        .json::<IdentityResolution>()
        .await
        .map_err(|e| IdentityResolveError::Malformed(e.to_string()))
}
