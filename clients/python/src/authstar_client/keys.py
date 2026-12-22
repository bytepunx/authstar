"""Key sources: the protocol every source keeps, JWKS parsing, and a fixed key set."""

from __future__ import annotations

import json
from collections.abc import Mapping
from typing import Any, Protocol, runtime_checkable

from cryptography.hazmat.primitives.asymmetric.ec import SECP256R1, EllipticCurvePublicKey
from jwt.algorithms import ECAlgorithm
from jwt.exceptions import InvalidKeyError

from .errors import AuthstarJwtError, Reason


@runtime_checkable
class KeySource(Protocol):
    """Answers the ES256 public key a token's ``kid`` names.

    ``tenant`` is the token's unverified header ``tenant``, given so that a per-tenant
    source can choose which tenant's keys to look in; a source for one key set ignores it.
    A source refuses with an AuthstarJwtError whose reason is ``unknown-kid`` or
    ``key-resolution-failed``; any other exception is treated as ``key-resolution-failed``.
    ``get_key`` serves synchronous code and ``get_key_async`` asynchronous code, which it
    must not block. Both are safe to call from several threads.
    """

    def get_key(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        """The key ``kid`` names, for synchronous code."""
        ...

    async def get_key_async(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        """The key ``kid`` names, for asynchronous code."""
        ...


def parse_jwks(document: bytes | str | Mapping[str, Any]) -> dict[str, EllipticCurvePublicKey]:
    """The EC P-256 keys of a JWKS document, by ``kid``, as portcullis serves it.

    Entries of another key type or curve are left out. A document that does not parse, or
    a P-256 entry whose point is not valid, raises ``key-resolution-failed``.
    """
    if isinstance(document, (bytes, str)):
        try:
            parsed: Any = json.loads(document)
        except ValueError as err:
            raise AuthstarJwtError(Reason.KEY_RESOLUTION_FAILED, f"parse JWKS: {err}") from err
    else:
        parsed = document
    if not isinstance(parsed, Mapping) or not isinstance(parsed.get("keys"), list):
        raise AuthstarJwtError(Reason.KEY_RESOLUTION_FAILED, "parse JWKS: no keys array")
    keys: dict[str, EllipticCurvePublicKey] = {}
    for i, entry in enumerate(parsed["keys"]):
        if not isinstance(entry, Mapping) or entry.get("kty") != "EC" or entry.get("crv") != "P-256":
            continue
        kid = entry.get("kid")
        if not isinstance(kid, str):
            raise AuthstarJwtError(Reason.KEY_RESOLUTION_FAILED, f"parse JWKS key {i}: kid is not a string")
        point = {"kty": "EC", "crv": "P-256", "x": entry.get("x"), "y": entry.get("y")}
        try:
            key = ECAlgorithm.from_jwk(point)
        except (InvalidKeyError, ValueError, TypeError) as err:
            raise AuthstarJwtError(Reason.KEY_RESOLUTION_FAILED, f"parse JWKS key {i} (kid {kid!r}): {err}") from err
        if not isinstance(key, EllipticCurvePublicKey) or not isinstance(key.curve, SECP256R1):
            raise AuthstarJwtError(
                Reason.KEY_RESOLUTION_FAILED, f"parse JWKS key {i} (kid {kid!r}): not a P-256 public key"
            )
        keys[kid] = key
    return keys


class StaticKeys:
    """A fixed key set, such as one read from a JWKS file at start-up."""

    def __init__(self, keys: Mapping[str, EllipticCurvePublicKey]) -> None:
        self._keys = dict(keys)

    @classmethod
    def from_jwks(cls, document: bytes | str | Mapping[str, Any]) -> StaticKeys:
        """A key source holding the keys of a JWKS document."""
        return cls(parse_jwks(document))

    def get_key(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        """The key ``kid`` names, or ``unknown-kid``; ``tenant`` is ignored."""
        key = self._keys.get(kid)
        if key is None:
            raise AuthstarJwtError(Reason.UNKNOWN_KID, f"no key has kid {kid!r}")
        return key

    async def get_key_async(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        """The key ``kid`` names, or ``unknown-kid``; ``tenant`` is ignored."""
        return self.get_key(tenant, kid)
