"""Every vector of clients/conformance, verified at the vector's time, from sync and async code."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest

from authstar_client import AuthstarJwtError, StaticKeys, verify_internal_jwt, verify_internal_jwt_async

CONFORMANCE = Path(__file__).resolve().parents[2] / "conformance"
KEYS = StaticKeys.from_jwks((CONFORMANCE / "jwks.json").read_bytes())
VECTORS: list[dict[str, Any]] = json.loads((CONFORMANCE / "vectors.json").read_text())["vectors"]


def test_the_vectors_are_read() -> None:
    assert len(VECTORS) > 0
    for vector in VECTORS:
        assert ("claims" in vector) != ("reason" in vector), vector["name"]


@pytest.mark.parametrize("vector", VECTORS, ids=[v["name"] for v in VECTORS])
def test_vector(vector: dict[str, Any]) -> None:
    if "claims" in vector:
        claims = verify_internal_jwt(vector["token"], KEYS, vector["tenant"], now=vector["at"])
        assert claims.to_contract_dict() == vector["claims"]
    else:
        with pytest.raises(AuthstarJwtError) as caught:
            verify_internal_jwt(vector["token"], KEYS, vector["tenant"], now=vector["at"])
        assert caught.value.reason.value == vector["reason"]


@pytest.mark.parametrize("vector", VECTORS, ids=[v["name"] for v in VECTORS])
async def test_vector_async(vector: dict[str, Any]) -> None:
    if "claims" in vector:
        claims = await verify_internal_jwt_async(vector["token"], KEYS, vector["tenant"], now=vector["at"])
        assert claims.to_contract_dict() == vector["claims"]
    else:
        with pytest.raises(AuthstarJwtError) as caught:
            await verify_internal_jwt_async(vector["token"], KEYS, vector["tenant"], now=vector["at"])
        assert caught.value.reason.value == vector["reason"]
