"""Runs each Python example in clients/README.md's Python section against the package.

The examples build their key sources with JwksKeys and PerTenantJwksKeys. The tests put
stand-ins for both in their place, which keep the real constructors' checks but answer a test
key with no fetch, then drive each example's app with its framework's test client.
"""

from __future__ import annotations

import re
import time
import types
from pathlib import Path
from typing import Any

import django
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.ec import EllipticCurvePublicKey
from django.conf import settings
from django.test import Client, override_settings
from django.urls import path
from starlette.testclient import TestClient, WebSocketDenialResponse

import authstar_client
from authstar_client import AuthstarJwtError, Claims, DomainResolver, Reason, StaticKeys

README = Path(__file__).resolve().parents[2] / "README.md"
SIGNING_KEY = ec.generate_private_key(ec.SECP256R1())
KEYS = StaticKeys({"k1": SIGNING_KEY.public_key()})
REAL_JWKS_KEYS = authstar_client.JwksKeys
REAL_PER_TENANT_JWKS_KEYS = authstar_client.PerTenantJwksKeys

# Each example is found by a line only it holds.
MARKERS = {
    "core": "def claims_of(",
    "fastapi": "app = FastAPI()",
    "starlette": "app = Starlette(",
    "django": "AUTHSTAR = {",
    "flask": "def create_app(",
}


def mint(*, tenant: str = "acme", status: str = "ok", exp_in: int = 60) -> str:
    now = int(time.time())
    claims: dict[str, Any] = {
        "sub": "ada@example.com",
        "idp": "dex",
        "identityHash": "h1",
        "enrichmentStatus": status,
        "iat": now,
        "exp": now + exp_in,
    }
    if status == "ok":
        claims.update(accountId="acct-1", roles=["member"], permissions=["tenant:manage"])
    return jwt.encode(claims, SIGNING_KEY, algorithm="ES256", headers={"kid": "k1", "tenant": tenant})


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


class StandInJwksKeys:
    """JwksKeys as the examples make it: the real constructor's checks, the test key, no fetch."""

    def __init__(self, url: str, **options: Any) -> None:
        REAL_JWKS_KEYS(url, **options)
        self.url = url

    def get_key(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        return KEYS.get_key(tenant, kid)

    async def get_key_async(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        return KEYS.get_key(tenant, kid)


class StandInPerTenantJwksKeys:
    """PerTenantJwksKeys as the examples make it: the caller's resolver, the test key, no fetch."""

    def __init__(self, resolver: DomainResolver, **options: Any) -> None:
        REAL_PER_TENANT_JWKS_KEYS(resolver, **options)
        self.resolver = resolver

    def get_key(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        if self.resolver(tenant) is None:
            raise AuthstarJwtError(Reason.KEY_RESOLUTION_FAILED, f"resolve tenant {tenant!r}: unknown")
        return KEYS.get_key(tenant, kid)

    async def get_key_async(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        return self.get_key(tenant, kid)


def python_blocks() -> list[str]:
    text = README.read_text(encoding="utf-8")
    section = re.search(r"^## Python\n(.*?)(?=^## )", text, re.S | re.M)
    assert section is not None, f"{README} has no ## Python section"
    blocks = re.findall(r"^```python\n(.*?)^```", section.group(1), re.S | re.M)
    assert blocks, f"{README}'s Python section has no python example"
    return blocks


def example(name: str) -> str:
    found = [b for b in python_blocks() if MARKERS[name] in b]
    assert len(found) == 1, f"want one example holding {MARKERS[name]!r}, found {len(found)}"
    return found[0]


@pytest.fixture
def run(monkeypatch: pytest.MonkeyPatch) -> Any:
    """Runs an example by name in a namespace of its own, with the stand-in key sources."""
    monkeypatch.setattr(authstar_client, "JwksKeys", StandInJwksKeys)
    monkeypatch.setattr(authstar_client, "PerTenantJwksKeys", StandInPerTenantJwksKeys)

    def run_example(name: str) -> dict[str, Any]:
        namespace: dict[str, Any] = {"__name__": f"readme_{name}"}
        exec(compile(example(name), f"{README}:{name}", "exec"), namespace)
        return namespace

    return run_example


def test_every_python_example_is_run() -> None:
    for block in python_blocks():
        names = [name for name, marker in MARKERS.items() if marker in block]
        assert len(names) == 1, f"an example in {README} is run by {names or 'no test'}:\n{block}"


def test_the_core_example_verifies_and_refuses(run: Any, capsys: pytest.CaptureFixture[str]) -> None:
    ns = run("core")
    claims: Claims = ns["claims_of"](mint())
    assert claims.email == "ada@example.com"
    assert claims.roles == ("member",)
    assert ns["claims_of"](mint(tenant="globex")) is None
    assert "refused: wrong-tenant, answer 401" in capsys.readouterr().out
    assert ns["any_tenant_claims_of"](mint(tenant="acme")).tenant == "acme"
    with pytest.raises(AuthstarJwtError) as refused:
        ns["any_tenant_claims_of"](mint(tenant="globex"))
    assert refused.value.reason is Reason.KEY_RESOLUTION_FAILED


def test_the_fastapi_example_hands_the_route_its_claims(run: Any) -> None:
    client = TestClient(run("fastapi")["app"])
    response = client.get("/me", headers=bearer(mint()))
    assert response.status_code == 200
    assert response.json() == {"email": "ada@example.com", "roles": ["member"]}
    degraded = client.get("/me", headers=bearer(mint(status="degraded")))
    assert degraded.json() == {"email": "ada@example.com", "roles": None}
    for headers in ({}, bearer(mint(exp_in=-60)), bearer(mint(tenant="globex"))):
        refused = client.get("/me", headers=headers)
        assert refused.status_code == 401
        assert refused.headers["WWW-Authenticate"] == "Bearer"
    assert client.get("/_health").json() == {"status": "ok"}


def test_the_starlette_example_verifies_requests_and_upgrades(run: Any) -> None:
    client = TestClient(run("starlette")["app"])
    response = client.get("/me", headers=bearer(mint()))
    assert response.status_code == 200
    assert response.text == "ada@example.com"
    with client.websocket_connect("/feed", headers=bearer(mint())) as websocket:
        assert websocket.receive_text() == "hello ada@example.com"
    with pytest.raises(WebSocketDenialResponse) as denied, client.websocket_connect("/feed"):
        pass
    assert denied.value.status_code == 401


def test_the_django_example_sets_the_claims_on_the_request(run: Any) -> None:
    ns = run("django")
    if not settings.configured:
        settings.configure(DEBUG=False, SECRET_KEY="authstar-client-tests-only", ALLOWED_HOSTS=["testserver"])
        django.setup()
    urls = types.ModuleType("readme_django_urls")
    urls.urlpatterns = [path("me", ns["me"])]  # type: ignore[attr-defined]
    with override_settings(ROOT_URLCONF=urls, MIDDLEWARE=ns["MIDDLEWARE"], AUTHSTAR=ns["AUTHSTAR"]):
        response = Client().get("/me", headers=bearer(mint()))
        assert response.status_code == 200
        assert response.json() == {"email": "ada@example.com", "degraded": False}
        degraded = Client().get("/me", headers=bearer(mint(status="degraded")))
        assert degraded.json() == {"email": "ada@example.com", "degraded": True}
        refused = Client().get("/me")
        assert refused.status_code == 401
        assert refused["WWW-Authenticate"] == "Bearer"


def test_the_flask_example_protects_only_the_decorated_view(run: Any) -> None:
    client = run("flask")["create_app"]().test_client()
    response = client.get("/me", headers=bearer(mint()))
    assert response.status_code == 200
    assert response.get_json() == {"email": "ada@example.com", "roles": ["member"]}
    refused = client.get("/me")
    assert refused.status_code == 401
    assert refused.headers["WWW-Authenticate"] == "Bearer"
    assert client.get("/").status_code == 200
