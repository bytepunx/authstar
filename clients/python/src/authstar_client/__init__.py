"""Verify portcullis's internal JWT in a Python service behind authstar.

The contract is clients/conformance/README.md. The core needs no web framework; each
framework integration is an optional extra.
"""

from .claims import Claims, EnrichmentStatus, OrganizationMembership
from .errors import AuthstarJwtError, Reason
from .keys import KeySource, StaticKeys, parse_jwks
from .verify import ANY_TENANT, LEEWAY_SECONDS, AnyTenant, verify_internal_jwt, verify_internal_jwt_async

__all__ = [
    "ANY_TENANT",
    "LEEWAY_SECONDS",
    "AnyTenant",
    "AuthstarJwtError",
    "Claims",
    "EnrichmentStatus",
    "KeySource",
    "OrganizationMembership",
    "Reason",
    "StaticKeys",
    "parse_jwks",
    "verify_internal_jwt",
    "verify_internal_jwt_async",
]
