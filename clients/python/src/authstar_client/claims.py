"""The claims a verified internal JWT carries, as clients/conformance/README.md lists them."""

from __future__ import annotations

from dataclasses import dataclass
from enum import StrEnum
from typing import Any


class EnrichmentStatus(StrEnum):
    """Whether tower enriched the token (``ok``) or portcullis failed open (``degraded``)."""

    OK = "ok"
    DEGRADED = "degraded"


@dataclass(frozen=True, kw_only=True)
class OrganizationMembership:
    """One organization the account belongs to and the roles it holds there."""

    organization_id: str
    roles: tuple[str, ...] = ()


@dataclass(frozen=True, kw_only=True)
class Claims:
    """The verified claims of portcullis's internal JWT.

    ``roles`` is the application's open vocabulary and ``permissions`` authstar's closed
    one; they are never merged. A degraded token has empty ``roles``, ``permissions``, and
    ``organization_memberships`` and no ``account_id``: the caller decides what it may do.
    """

    sub: str
    idp: str
    identity_hash: str
    tenant: str
    enrichment_status: EnrichmentStatus
    exp: int
    iat: int | None = None
    account_id: str | None = None
    organization_memberships: tuple[OrganizationMembership, ...] = ()
    roles: tuple[str, ...] = ()
    permissions: tuple[str, ...] = ()
    usage: Any = None
    is_new_account: bool | None = None
    api_key_id: str | None = None

    @property
    def email(self) -> str:
        """The account's email, which the token carries as ``sub``."""
        return self.sub

    @property
    def degraded(self) -> bool:
        """True for portcullis's fail-open token, minted while tower was unreachable."""
        return self.enrichment_status is EnrichmentStatus.DEGRADED

    def to_contract_dict(self) -> dict[str, Any]:
        """The claims with portcullis's camelCase names, an absent value as None."""
        return {
            "sub": self.sub,
            "idp": self.idp,
            "identityHash": self.identity_hash,
            "tenant": self.tenant,
            "enrichmentStatus": self.enrichment_status.value,
            "accountId": self.account_id,
            "organizationMemberships": [
                {"organizationId": m.organization_id, "roles": list(m.roles)} for m in self.organization_memberships
            ],
            "roles": list(self.roles),
            "permissions": list(self.permissions),
            "usage": self.usage,
            "isNewAccount": self.is_new_account,
            "apiKeyId": self.api_key_id,
            "iat": self.iat,
            "exp": self.exp,
        }
