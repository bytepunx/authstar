"""AuthstarMiddleware in a minimal Django project, sync and async views, with tokens minted here."""

from __future__ import annotations

import subprocess
import sys
import time
from typing import Any

import django
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.ec import EllipticCurvePublicKey
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.http import HttpRequest, HttpResponse, JsonResponse
from django.test import AsyncClient, Client, override_settings
from django.urls import path

from authstar_client import ANY_TENANT, AuthstarJwtError, Claims, Reason, StaticKeys
from authstar_client.django import AuthstarMiddleware, authstar_claims

SIGNING_KEY = ec.generate_private_key(ec.SECP256R1())
KEYS = StaticKeys({"k1": SIGNING_KEY.public_key()})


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


class UnreadableKeys:
    """A key source whose keys can never be read."""

    def get_key(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        raise AuthstarJwtError(Reason.KEY_RESOLUTION_FAILED, "JWKS host down")

    async def get_key_async(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        raise OSError("connection refused")


class RecordingKeys:
    """Static keys that record which path, sync or async, was asked."""

    def __init__(self) -> None:
        self.calls: list[str] = []

    def get_key(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        self.calls.append("sync")
        return KEYS.get_key(tenant, kid)

    async def get_key_async(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        self.calls.append("async")
        return KEYS.get_key(tenant, kid)


def body(claims: Claims) -> dict[str, Any]:
    return {"email": claims.email, "status": claims.enrichment_status.value, "roles": list(claims.roles)}


def me(request: HttpRequest) -> JsonResponse:
    return JsonResponse(body(authstar_claims(request)))


async def me_async(request: HttpRequest) -> JsonResponse:
    return JsonResponse(body(authstar_claims(request)))


def health(request: HttpRequest) -> HttpResponse:
    return HttpResponse("ok", content_type="text/plain")


urlpatterns = [path("me", me), path("me-async", me_async), path("_health", health)]

if not settings.configured:
    settings.configure(
        DEBUG=False,
        SECRET_KEY="authstar-client-tests-only",
        ALLOWED_HOSTS=["testserver"],
        ROOT_URLCONF=__name__,
        INSTALLED_APPS=[],
        MIDDLEWARE=["authstar_client.django.AuthstarMiddleware"],
        AUTHSTAR={"KEYS": KEYS, "TENANT": "acme", "EXEMPT_PATHS": ["/_health"]},
    )
    django.setup()


def authstar(**overrides: Any) -> dict[str, Any]:
    return {"KEYS": KEYS, "TENANT": "acme", "EXEMPT_PATHS": ["/_health"], **overrides}


@pytest.mark.parametrize("route", ["/me", "/me-async"])
def test_a_valid_token_reaches_the_view_with_its_claims(route: str) -> None:
    response = Client().get(route, headers=bearer(mint()))
    assert response.status_code == 200
    assert response.json() == {"email": "ada@example.com", "status": "ok", "roles": ["member"]}


def test_a_degraded_token_reaches_the_view() -> None:
    response = Client().get("/me", headers=bearer(mint(status="degraded")))
    assert response.status_code == 200
    assert response.json() == {"email": "ada@example.com", "status": "degraded", "roles": []}


@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"Authorization": "Basic YWRhOnB3"},
        {"Authorization": "Bearer "},
        {"Authorization": "Bearer not.a.jwt"},
        bearer(mint(exp_in=-60)),
        bearer(mint(tenant="other")),
    ],
    ids=["missing", "not-bearer", "empty-bearer", "malformed", "expired", "wrong-tenant"],
)
def test_a_refused_token_is_answered_401_with_a_bearer_challenge(headers: dict[str, str]) -> None:
    response = Client().get("/me", headers=headers)
    assert response.status_code == 401
    assert response["WWW-Authenticate"] == "Bearer"
    assert response.content == b"Unauthorized"


def test_unreadable_keys_are_answered_503() -> None:
    with override_settings(AUTHSTAR=authstar(KEYS=UnreadableKeys())):
        response = Client().get("/me", headers=bearer(mint()))
    assert response.status_code == 503
    assert "WWW-Authenticate" not in response
    assert response.content == b"Service Unavailable"


def test_any_tenant_accepts_each_tenant() -> None:
    with override_settings(AUTHSTAR=authstar(TENANT=ANY_TENANT)):
        client = Client()
        assert client.get("/me", headers=bearer(mint(tenant="acme"))).status_code == 200
        assert client.get("/me", headers=bearer(mint(tenant="globex"))).status_code == 200


def test_an_exempt_path_passes_unverified() -> None:
    response = Client().get("/_health")
    assert response.status_code == 200
    assert response.content == b"ok"


def test_keys_by_dotted_path() -> None:
    with override_settings(AUTHSTAR=authstar(KEYS=f"{__name__}.KEYS")):
        assert Client().get("/me", headers=bearer(mint())).status_code == 200


def test_a_wsgi_request_uses_the_sync_key_path() -> None:
    keys = RecordingKeys()
    with override_settings(AUTHSTAR=authstar(KEYS=keys)):
        assert Client().get("/me", headers=bearer(mint())).status_code == 200
    assert keys.calls == ["sync"]


@pytest.mark.parametrize("route", ["/me", "/me-async"])
async def test_an_asgi_request_uses_the_async_key_path(route: str) -> None:
    keys = RecordingKeys()
    with override_settings(AUTHSTAR=authstar(KEYS=keys)):
        response = await AsyncClient().get(route, headers=bearer(mint()))
    assert response.status_code == 200
    assert response.json()["email"] == "ada@example.com"
    assert keys.calls == ["async"]


@pytest.mark.parametrize(
    ("overrides", "status"),
    [
        ({}, 200),
        ({"status": "degraded"}, 200),
        ({"exp_in": -60}, 401),
        ({"tenant": "other"}, 401),
    ],
    ids=["valid", "degraded", "expired", "wrong-tenant"],
)
async def test_an_async_view_answers_as_the_contract_says(overrides: dict[str, Any], status: int) -> None:
    response = await AsyncClient().get("/me-async", headers=bearer(mint(**overrides)))
    assert response.status_code == status


async def test_an_async_request_without_a_token_is_answered_401() -> None:
    response = await AsyncClient().get("/me-async")
    assert response.status_code == 401
    assert response["WWW-Authenticate"] == "Bearer"


async def test_an_async_request_with_unreadable_keys_is_answered_503() -> None:
    with override_settings(AUTHSTAR=authstar(KEYS=UnreadableKeys())):
        response = await AsyncClient().get("/me-async", headers=bearer(mint()))
    assert response.status_code == 503


@pytest.mark.parametrize(
    "config",
    [
        None,
        {"TENANT": "acme"},
        {"KEYS": object(), "TENANT": "acme"},
        {"KEYS": KEYS},
        {"KEYS": KEYS, "TENANT": ""},
        {"KEYS": KEYS, "TENANT": "acme", "EXEMPT_PATHS": "/_health"},
    ],
    ids=["unset", "no-keys", "not-a-key-source", "no-tenant", "empty-tenant", "exempt-not-a-list"],
)
def test_a_bad_setting_is_improperly_configured(config: dict[str, Any] | None) -> None:
    with override_settings(AUTHSTAR=config), pytest.raises(ImproperlyConfigured):
        AuthstarMiddleware(lambda request: HttpResponse())


def test_importing_the_core_does_not_import_django() -> None:
    code = "import sys, authstar_client; sys.exit('django' in sys.modules)"
    assert subprocess.run([sys.executable, "-c", code], check=False).returncode == 0


def test_authstar_claims_names_the_missing_middleware() -> None:
    request = HttpRequest()
    request.path = "/_health"
    with pytest.raises(LookupError, match="AuthstarMiddleware"):
        authstar_claims(request)
