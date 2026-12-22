"""Verifies portcullis's internal JWT as clients/conformance/README.md gives the contract.

The token is parsed here, rule by rule, so that each refusal carries the contract's reason
code in the contract's order: the algorithm before any key is looked up, the key by
``kid`` alone, the signature, then the claims, ``exp``, and the tenant. PyJWT, with the
``crypto`` extra over ``cryptography``, supplies the two parts that are cryptography: it
reads a JWK's point into a P-256 public key and checks an ES256 signature in JOSE's raw
``r || s`` form. It is the most used maintained JWT library for Python, typed, and its
``jwt.decode`` is not used because its exceptions do not map one to one onto the reason
codes and it cannot verify at a given time, which the vectors need.
"""

from __future__ import annotations

import base64
import binascii
import json
import re
import time
from dataclasses import dataclass
from datetime import datetime
from typing import Any, Final

from cryptography.hazmat.primitives.asymmetric.ec import EllipticCurvePublicKey
from jwt.algorithms import ECAlgorithm

from .claims import Claims, EnrichmentStatus, OrganizationMembership
from .errors import AuthstarJwtError, Reason
from .keys import KeySource

LEEWAY_SECONDS: Final = 5
"""How many seconds past ``exp`` a token is still accepted."""

_ES256: Final = ECAlgorithm(ECAlgorithm.SHA256)
_BASE64URL: Final = re.compile(r"[A-Za-z0-9_-]*")


class AnyTenant:
    """The type of ANY_TENANT."""

    _instance: AnyTenant | None = None

    def __new__(cls) -> AnyTenant:
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __repr__(self) -> str:
        return "ANY_TENANT"


ANY_TENANT: Final = AnyTenant()
"""Pass as the expected tenant to accept a token of any tenant.

For a per-tenant key source, whose keys already belong to the tenant the token's header
names, so that a service serving every tenant verifies with no fixed tenant. The tenant
is then read from ``Claims.tenant``.
"""


@dataclass(frozen=True)
class _Parsed:
    header: dict[str, Any]
    payload: dict[str, Any]
    signing_input: bytes
    signature: bytes
    tenant: str
    kid: str


def verify_internal_jwt(
    token: str,
    keys: KeySource,
    expected_tenant: str | AnyTenant,
    *,
    now: datetime | float | None = None,
) -> Claims:
    """Verify an internal JWT from synchronous code and return its claims.

    Refuses with an AuthstarJwtError carrying the contract's reason code. A token for a
    tenant other than ``expected_tenant`` is ``wrong-tenant`` unless it is ANY_TENANT. A
    degraded token is returned as claims, never raised. ``now`` verifies at that time
    instead of the clock's, as a datetime or seconds since the epoch.
    """
    parsed = _parse(token)
    try:
        key = keys.get_key(parsed.tenant, parsed.kid)
    except AuthstarJwtError:
        raise
    except Exception as err:
        raise AuthstarJwtError(Reason.KEY_RESOLUTION_FAILED, f"read the keys: {err}") from err
    return _finish(parsed, key, expected_tenant, now)


async def verify_internal_jwt_async(
    token: str,
    keys: KeySource,
    expected_tenant: str | AnyTenant,
    *,
    now: datetime | float | None = None,
) -> Claims:
    """Verify an internal JWT from asynchronous code, as verify_internal_jwt does."""
    parsed = _parse(token)
    try:
        key = await keys.get_key_async(parsed.tenant, parsed.kid)
    except AuthstarJwtError:
        raise
    except Exception as err:
        raise AuthstarJwtError(Reason.KEY_RESOLUTION_FAILED, f"read the keys: {err}") from err
    return _finish(parsed, key, expected_tenant, now)


def _parse(token: str) -> _Parsed:
    parts = token.split(".")
    if len(parts) != 3:
        raise AuthstarJwtError(Reason.MALFORMED, f"token has {len(parts)} segments, want 3")
    header = _decode_object("header", parts[0])
    payload = _decode_object("payload", parts[1])
    signature = _b64url("signature", parts[2])

    alg = header.get("alg")
    if alg != "ES256":
        raise AuthstarJwtError(Reason.WRONG_ALGORITHM, f"header alg is {alg!r}, want 'ES256'")
    tenant = _required_string(header, "tenant", "header")
    kid = header.get("kid", "")
    if not isinstance(kid, str):
        raise AuthstarJwtError(Reason.UNKNOWN_KID, "header kid is not a string")
    signing_input = f"{parts[0]}.{parts[1]}".encode("ascii")
    return _Parsed(header, payload, signing_input, signature, tenant, kid)


def _finish(
    parsed: _Parsed,
    key: EllipticCurvePublicKey,
    expected_tenant: str | AnyTenant,
    now: datetime | float | None,
) -> Claims:
    if not _ES256.verify(parsed.signing_input, key, parsed.signature):
        raise AuthstarJwtError(Reason.SIGNATURE_INVALID, f"signature does not verify under kid {parsed.kid!r}")
    claims = _read_claims(parsed.payload, parsed.tenant)
    at = time.time() if now is None else now.timestamp() if isinstance(now, datetime) else float(now)
    if at > claims.exp + LEEWAY_SECONDS:
        raise AuthstarJwtError(Reason.EXPIRED, f"token expired at {claims.exp}")
    if not isinstance(expected_tenant, AnyTenant) and parsed.tenant != expected_tenant:
        raise AuthstarJwtError(Reason.WRONG_TENANT, f"token is for tenant {parsed.tenant!r}, want {expected_tenant!r}")
    return claims


def _b64url(what: str, segment: str) -> bytes:
    if not _BASE64URL.fullmatch(segment):
        raise AuthstarJwtError(Reason.MALFORMED, f"{what} is not base64url")
    try:
        return base64.urlsafe_b64decode(segment + "=" * (-len(segment) % 4))
    except (binascii.Error, ValueError) as err:
        raise AuthstarJwtError(Reason.MALFORMED, f"{what} is not base64url: {err}") from err


def _decode_object(what: str, segment: str) -> dict[str, Any]:
    data = _b64url(what, segment)
    try:
        obj = json.loads(data)
    except ValueError as err:
        raise AuthstarJwtError(Reason.MALFORMED, f"{what} is not JSON: {err}") from err
    if not isinstance(obj, dict):
        raise AuthstarJwtError(Reason.MALFORMED, f"{what} is not a JSON object")
    return obj


def _missing(where: str, name: str, why: str) -> AuthstarJwtError:
    return AuthstarJwtError(Reason.MISSING_CLAIM, f"{where} {name} {why}")


def _required_string(obj: dict[str, Any], name: str, where: str) -> str:
    value = obj.get(name)
    if value is None:
        raise _missing(where, name, "is missing")
    if not isinstance(value, str):
        raise _missing(where, name, "is not a string")
    if value == "":
        raise _missing(where, name, "is empty")
    return value


def _is_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _optional_string(p: dict[str, Any], name: str) -> str | None:
    value = p.get(name)
    if value is not None and not isinstance(value, str):
        raise _missing("payload", name, "is of the wrong type")
    return value


def _string_list(value: Any, name: str) -> tuple[str, ...]:
    if value is None:
        return ()
    if not isinstance(value, list) or not all(isinstance(v, str) for v in value):
        raise _missing("payload", name, "is not a list of strings")
    return tuple(value)


def _memberships(value: Any) -> tuple[OrganizationMembership, ...]:
    if value is None:
        return ()
    if not isinstance(value, list):
        raise _missing("payload", "organizationMemberships", "is not a list")
    out = []
    for entry in value:
        if not isinstance(entry, dict) or not isinstance(entry.get("organizationId"), str):
            raise _missing("payload", "organizationMemberships", "has an entry with no organizationId")
        out.append(
            OrganizationMembership(
                organization_id=entry["organizationId"],
                roles=_string_list(entry.get("roles"), "organizationMemberships.roles"),
            )
        )
    return tuple(out)


def _read_claims(p: dict[str, Any], tenant: str) -> Claims:
    sub = _required_string(p, "sub", "payload")
    idp = _required_string(p, "idp", "payload")
    identity_hash = _required_string(p, "identityHash", "payload")
    status = _required_string(p, "enrichmentStatus", "payload")
    try:
        enrichment_status = EnrichmentStatus(status)
    except ValueError as err:
        raise _missing("payload", "enrichmentStatus", f"is {status!r}, want 'ok' or 'degraded'") from err
    exp = p.get("exp")
    if exp is None:
        raise _missing("payload", "exp", "is missing")
    if not _is_int(exp):
        raise _missing("payload", "exp", "is not an integer")
    iat = p.get("iat")
    if iat is not None and not _is_int(iat):
        raise _missing("payload", "iat", "is not an integer")
    is_new_account = p.get("isNewAccount")
    if is_new_account is not None and not isinstance(is_new_account, bool):
        raise _missing("payload", "isNewAccount", "is not a boolean")
    return Claims(
        sub=sub,
        idp=idp,
        identity_hash=identity_hash,
        tenant=tenant,
        enrichment_status=enrichment_status,
        exp=exp,
        iat=iat,
        account_id=_optional_string(p, "accountId"),
        organization_memberships=_memberships(p.get("organizationMemberships")),
        roles=_string_list(p.get("roles"), "roles"),
        permissions=_string_list(p.get("permissions"), "permissions"),
        usage=p.get("usage"),
        is_new_account=is_new_account,
        api_key_id=_optional_string(p, "apiKeyId"),
    )
