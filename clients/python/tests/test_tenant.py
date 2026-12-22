"""PerTenantJwksKeys: the tenant guard, the caller's resolver, and one JWKS source per tenant.

The tenants' hosts, authstar.<domain>, are served by httpx's MockTransport, so the test
needs no DNS; test_jwks.py covers fetching over real HTTPS.
"""

from __future__ import annotations

import json
from collections import Counter
from typing import Any

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from jwt.algorithms import ECAlgorithm
from jwt.utils import base64url_encode

from authstar_client import (
    ANY_TENANT,
    AuthstarJwtError,
    PerTenantJwksKeys,
    Reason,
    verify_internal_jwt,
    verify_internal_jwt_async,
)

NOW = 1_767_225_600
KEYS = {"acme": ec.generate_private_key(ec.SECP256R1()), "globex": ec.generate_private_key(ec.SECP256R1())}
DOMAINS = {"acme": "acme.example", "globex": "globex.example"}


def document(key: ec.EllipticCurvePrivateKey) -> bytes:
    entry = ECAlgorithm.to_jwk(key.public_key(), as_dict=True)
    entry.update(kid="k1", use="sig", alg="ES256")
    return json.dumps({"keys": [entry]}).encode()


class Tenants:
    """The tenants' JWKS hosts and a resolver, counting what each is asked."""

    def __init__(self) -> None:
        self.requests: list[str] = []
        self.resolved: Counter[str] = Counter()
        self.transport = httpx.MockTransport(self.handle)

    def handle(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(str(request.url))
        for tenant, domain in DOMAINS.items():
            if request.url.host == f"authstar.{domain}" and request.url.path == "/.well-known/jwks.json":
                return httpx.Response(200, content=document(KEYS[tenant]))
        return httpx.Response(404)

    def resolve(self, tenant: str) -> str | None:
        self.resolved[tenant] += 1
        return DOMAINS.get(tenant)

    async def resolve_async(self, tenant: str) -> str | None:
        return self.resolve(tenant)

    def source(self, **kwargs: Any) -> PerTenantJwksKeys:
        return PerTenantJwksKeys(
            kwargs.pop("resolver", self.resolve),
            client=httpx.Client(transport=self.transport),
            async_client=httpx.AsyncClient(transport=self.transport),
            **kwargs,
        )


@pytest.fixture
def tenants() -> Tenants:
    return Tenants()


def mint(tenant: str, *, key: ec.EllipticCurvePrivateKey | None = None) -> str:
    claims: dict[str, Any] = {
        "sub": f"ada@{tenant}.example",
        "idp": "dex",
        "identityHash": "h",
        "enrichmentStatus": "ok",
        "exp": NOW + 60,
    }
    return jwt.encode(claims, key or KEYS[tenant], algorithm="ES256", headers={"kid": "k1", "tenant": tenant})


async def verify(token: str, source: PerTenantJwksKeys, mode: str) -> str:
    if mode == "sync":
        return verify_internal_jwt(token, source, ANY_TENANT, now=NOW).tenant
    return (await verify_internal_jwt_async(token, source, ANY_TENANT, now=NOW)).tenant


MODES = pytest.mark.parametrize("mode", ["sync", "async"])


@MODES
async def test_two_tenants_verify_against_their_own_reserved_hosts(mode: str, tenants: Tenants) -> None:
    source = tenants.source()
    assert await verify(mint("acme"), source, mode) == "acme"
    assert await verify(mint("globex"), source, mode) == "globex"
    assert tenants.requests == [
        "https://authstar.acme.example/.well-known/jwks.json",
        "https://authstar.globex.example/.well-known/jwks.json",
    ]


@MODES
async def test_each_tenant_is_resolved_once_and_its_keys_cached(mode: str, tenants: Tenants) -> None:
    source = tenants.source()
    for _ in range(3):
        await verify(mint("acme"), source, mode)
    assert tenants.resolved == Counter({"acme": 1})
    assert len(tenants.requests) == 1


@MODES
async def test_a_token_signed_for_one_tenant_does_not_verify_as_another(mode: str, tenants: Tenants) -> None:
    source = tenants.source()
    with pytest.raises(AuthstarJwtError) as caught:
        await verify(mint("globex", key=KEYS["acme"]), source, mode)
    assert caught.value.reason is Reason.SIGNATURE_INVALID


@MODES
@pytest.mark.parametrize(
    "tenant",
    ["acme.evil.example", "acme/../x", "Acme", "-acme", "acme-", "a" * 64, "acme:443", "acme example"],
)
async def test_a_tenant_that_is_not_one_dns_label_is_refused_before_any_resolve_or_fetch(
    mode: str, tenant: str, tenants: Tenants
) -> None:
    source = tenants.source()
    with pytest.raises(AuthstarJwtError) as caught:
        if mode == "sync":
            source.get_key(tenant, "k1")
        else:
            await source.get_key_async(tenant, "k1")
    assert caught.value.reason is Reason.MISSING_CLAIM
    assert tenants.resolved == Counter()
    assert tenants.requests == []


@MODES
async def test_a_crafted_tenant_in_a_token_is_missing_claim(mode: str, tenants: Tenants) -> None:
    token = mint("acme").split(".")
    header = json.dumps({"alg": "ES256", "kid": "k1", "tenant": "evil.example/x"}).encode()
    crafted = ".".join([base64url_encode(header).decode(), token[1], token[2]])
    with pytest.raises(AuthstarJwtError) as caught:
        await verify(crafted, tenants.source(), mode)
    assert caught.value.reason is Reason.MISSING_CLAIM
    assert tenants.requests == []


@MODES
async def test_a_tenant_the_resolver_does_not_know_is_key_resolution_failed_and_asked_again(
    mode: str, tenants: Tenants
) -> None:
    source = tenants.source()
    for _ in range(2):
        with pytest.raises(AuthstarJwtError) as caught:
            await verify(mint("initech", key=KEYS["acme"]), source, mode)
        assert caught.value.reason is Reason.KEY_RESOLUTION_FAILED
        assert caught.value.status == 503
    assert tenants.resolved == Counter({"initech": 2})
    assert tenants.requests == []


def broken(tenant: str) -> str | None:
    raise RuntimeError("tenant table unreachable")


def empty(tenant: str) -> str | None:
    return ""


@MODES
@pytest.mark.parametrize("resolver", [broken, empty])
async def test_a_resolver_that_fails_is_key_resolution_failed(mode: str, resolver: Any, tenants: Tenants) -> None:
    with pytest.raises(AuthstarJwtError) as caught:
        await verify(mint("acme"), tenants.source(resolver=resolver), mode)
    assert caught.value.reason is Reason.KEY_RESOLUTION_FAILED


async def test_the_async_path_asks_the_async_resolver_when_it_is_given(tenants: Tenants) -> None:
    sync_calls: list[str] = []

    def sync_resolver(tenant: str) -> str | None:
        sync_calls.append(tenant)
        return None

    source = tenants.source(resolver=sync_resolver, async_resolver=tenants.resolve_async)
    assert await verify(mint("acme"), source, "async") == "acme"
    assert sync_calls == []
    assert tenants.resolved == Counter({"acme": 1})


async def test_a_resolver_that_raises_in_the_async_resolver_is_key_resolution_failed(tenants: Tenants) -> None:
    async def failing(tenant: str) -> str | None:
        raise RuntimeError("down")

    source = tenants.source(async_resolver=failing)
    with pytest.raises(AuthstarJwtError) as caught:
        await verify(mint("acme"), source, "async")
    assert caught.value.reason is Reason.KEY_RESOLUTION_FAILED


async def test_a_wrong_tenant_still_applies_with_a_fixed_expected_tenant(tenants: Tenants) -> None:
    source = tenants.source()
    with pytest.raises(AuthstarJwtError) as caught:
        await verify_internal_jwt_async(mint("globex"), source, "acme", now=NOW)
    assert caught.value.reason is Reason.WRONG_TENANT
