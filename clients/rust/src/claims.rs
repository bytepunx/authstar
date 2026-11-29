use serde::{Deserialize, Serialize};

/// Whether tower enriched the token. `Degraded` is portcullis's fail-open path when tower's
/// `/enrich` is unreachable: the identity is real, and `roles`, `permissions`,
/// `organization_memberships`, `usage`, and `account_id` are empty, never fabricated.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum EnrichmentStatus {
    /// Tower answered; every claim is present as tower holds it.
    Ok,
    /// Tower was unreachable; the token carries identity only.
    Degraded,
}

/// One organization the account belongs to, and the roles it holds there (ADR-0100).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OrganizationMembership {
    /// The organization's ID.
    pub organization_id: String,
    /// The account's roles within the organization: an open, app-owned vocabulary.
    #[serde(default)]
    pub roles: Vec<String>,
}

/// The verified claims of an internal JWT, with the field names of portcullis's
/// `authstar-middleware/src/jwt/internal.rs`, plus `tenant` from the verified protected header
/// (ADR-0089).
///
/// A `Degraded` token is a valid token: handle it, never discard it as an error. `roles` (open,
/// app-owned) and `permissions` (closed, authstar-owned) are separate vocabularies, never merged
/// (ADR-0069).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InternalClaims {
    /// The user's email: there is no separate email claim. Read it with [`Self::email`].
    pub sub: String,
    /// The provider that authenticated the session, such as `dex`, or `api-key`.
    pub idp: String,
    /// The identity's hash, stable per identity and tenant.
    pub identity_hash: String,
    /// The tenant slug, from the token's protected header, read once the signature verified.
    pub tenant: String,
    /// Whether tower enriched the token.
    pub enrichment_status: EnrichmentStatus,
    /// The account, absent on a degraded token or before tower has one.
    pub account_id: Option<String>,
    /// Every organization the account belongs to; empty on a degraded token.
    pub organization_memberships: Vec<OrganizationMembership>,
    /// Open, app-owned roles; empty on a degraded token.
    pub roles: Vec<String>,
    /// Closed, authstar-owned permissions; empty on a degraded token.
    pub permissions: Vec<String>,
    /// Tower's usage data, whose shape is tower's.
    pub usage: Option<serde_json::Value>,
    /// `Some(true)` only right after tower made the account.
    pub is_new_account: Option<bool>,
    /// The API key the token was minted from, present only for an API-key credential (ADR-0101).
    pub api_key_id: Option<String>,
    /// Issued at, in seconds since the Unix epoch.
    pub iat: u64,
    /// Expires at, in seconds since the Unix epoch.
    pub exp: u64,
}

impl InternalClaims {
    /// The user's email, which the token carries as `sub`.
    pub fn email(&self) -> &str {
        &self.sub
    }

    /// Whether the token is portcullis's fail-open, identity-only token.
    pub fn is_degraded(&self) -> bool {
        self.enrichment_status == EnrichmentStatus::Degraded
    }
}

/// The payload as portcullis serializes it: every field of [`InternalClaims`] but `tenant`.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Payload {
    sub: String,
    idp: String,
    identity_hash: String,
    enrichment_status: EnrichmentStatus,
    #[serde(default)]
    account_id: Option<String>,
    #[serde(default)]
    organization_memberships: Vec<OrganizationMembership>,
    #[serde(default)]
    roles: Vec<String>,
    #[serde(default)]
    permissions: Vec<String>,
    #[serde(default)]
    usage: Option<serde_json::Value>,
    #[serde(default)]
    is_new_account: Option<bool>,
    #[serde(default)]
    api_key_id: Option<String>,
    iat: u64,
    exp: u64,
}

impl Payload {
    pub(crate) fn into_claims(self, tenant: String) -> InternalClaims {
        InternalClaims {
            sub: self.sub,
            idp: self.idp,
            identity_hash: self.identity_hash,
            tenant,
            enrichment_status: self.enrichment_status,
            account_id: self.account_id,
            organization_memberships: self.organization_memberships,
            roles: self.roles,
            permissions: self.permissions,
            usage: self.usage,
            is_new_account: self.is_new_account,
            api_key_id: self.api_key_id,
            iat: self.iat,
            exp: self.exp,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_support::{degraded_payload, ok_payload};

    #[test]
    fn an_ok_payload_keeps_roles_and_permissions_apart() {
        let payload: Payload = serde_json::from_value(ok_payload()).unwrap();
        let claims = payload.into_claims("acme".to_string());
        assert_eq!(claims.roles, vec!["member"]);
        assert_eq!(claims.permissions, vec!["tenant:manage"]);
        assert_eq!(claims.tenant, "acme");
        assert_eq!(claims.account_id.as_deref(), Some("acct-1"));
        assert_eq!(
            claims.organization_memberships,
            vec![OrganizationMembership {
                organization_id: "org-1".to_string(),
                roles: vec!["manager".to_string()],
            }]
        );
        assert!(!claims.is_degraded());
    }

    #[test]
    fn a_degraded_payload_has_identity_only() {
        let payload: Payload = serde_json::from_value(degraded_payload()).unwrap();
        let claims = payload.into_claims("acme".to_string());
        assert!(claims.is_degraded());
        assert_eq!(claims.email(), "admin@example.com");
        assert!(claims.roles.is_empty());
        assert!(claims.permissions.is_empty());
        assert!(claims.organization_memberships.is_empty());
        assert_eq!(claims.account_id, None);
    }

    #[test]
    fn an_api_key_payload_carries_its_key_id() {
        let mut value = ok_payload();
        value["apiKeyId"] = "key-1".into();
        value["idp"] = "api-key".into();
        let payload: Payload = serde_json::from_value(value).unwrap();
        let claims = payload.into_claims("acme".to_string());
        assert_eq!(claims.api_key_id.as_deref(), Some("key-1"));
    }

    #[test]
    fn an_unknown_enrichment_status_does_not_parse() {
        let mut value = ok_payload();
        value["enrichmentStatus"] = "partial".into();
        assert!(serde_json::from_value::<Payload>(value).is_err());
    }

    #[test]
    fn claims_serialize_with_portcullis_field_names() {
        let payload: Payload = serde_json::from_value(ok_payload()).unwrap();
        let json = serde_json::to_value(payload.into_claims("acme".to_string())).unwrap();
        assert_eq!(json["identityHash"], "abc123");
        assert_eq!(json["enrichmentStatus"], "ok");
        assert_eq!(
            json["organizationMemberships"][0]["organizationId"],
            "org-1"
        );
        assert_eq!(json["tenant"], "acme");
    }
}
