"""The contract's reason codes and the error every refusal raises."""

from __future__ import annotations

from enum import StrEnum


class Reason(StrEnum):
    """Why a token was refused, spelt as in clients/conformance/README.md."""

    MALFORMED = "malformed"
    EXPIRED = "expired"
    SIGNATURE_INVALID = "signature-invalid"
    UNKNOWN_KID = "unknown-kid"
    WRONG_ALGORITHM = "wrong-algorithm"
    WRONG_TENANT = "wrong-tenant"
    MISSING_CLAIM = "missing-claim"
    KEY_RESOLUTION_FAILED = "key-resolution-failed"


class AuthstarJwtError(Exception):
    """A refused internal JWT: its reason code and the HTTP status a middleware answers."""

    reason: Reason

    def __init__(self, reason: Reason, detail: str = "") -> None:
        self.reason = reason
        self.detail = detail
        super().__init__(f"authstar: {reason.value}: {detail}" if detail else f"authstar: {reason.value}")

    @property
    def status(self) -> int:
        """503 when the keys could not be read, otherwise 401."""
        return 503 if self.reason is Reason.KEY_RESOLUTION_FAILED else 401
