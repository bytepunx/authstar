"""The Authstar Flask extension, protecting every route or only decorated views, with tokens minted here."""

from __future__ import annotations

import subprocess
import sys
import time
from typing import Any

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.ec import EllipticCurvePublicKey
from flask import Flask

from authstar_client import ANY_TENANT, AuthstarJwtError, Claims, KeySource, Reason, StaticKeys
from authstar_client.flask import Authstar, authstar_claims, require_authstar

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
        raise AuthstarJwtError(Reason.KEY_RESOLUTION_FAILED, "JWKS host down")


def body(claims: Claims) -> dict[str, Any]:
    return {"email": claims.email, "status": claims.enrichment_status.value, "roles": list(claims.roles)}


def create_app(
    *, keys: KeySource = KEYS, tenant: Any = "acme", protect_all: bool = True, exempt: tuple[str, ...] = ("/_health",)
) -> Flask:
    """An application made by a factory, as most Flask projects make theirs, with init_app."""
    authstar = Authstar(keys=keys, tenant=tenant, protect_all=protect_all, exempt_paths=exempt)
    app = Flask(__name__)
    authstar.init_app(app)

    @app.get("/me")
    def me() -> dict[str, Any]:
        return body(authstar_claims())

    @app.get("/me-async")
    async def me_async() -> dict[str, Any]:
        return body(authstar_claims())

    @app.get("/guarded")
    @require_authstar
    def guarded() -> dict[str, Any]:
        return body(authstar_claims())

    @app.get("/guarded-async")
    @require_authstar
    async def guarded_async() -> dict[str, Any]:
        return body(authstar_claims())

    @app.get("/open")
    def open_view() -> str:
        return "open"

    @app.get("/_health")
    def health() -> str:
        return "ok"

    return app


@pytest.mark.parametrize("route", ["/me", "/me-async"])
def test_a_valid_token_reaches_the_view_with_its_claims(route: str) -> None:
    response = create_app().test_client().get(route, headers=bearer(mint()))
    assert response.status_code == 200
    assert response.get_json() == {"email": "ada@example.com", "status": "ok", "roles": ["member"]}


def test_a_degraded_token_reaches_the_view() -> None:
    response = create_app().test_client().get("/me", headers=bearer(mint(status="degraded")))
    assert response.status_code == 200
    assert response.get_json() == {"email": "ada@example.com", "status": "degraded", "roles": []}


REFUSED = pytest.mark.parametrize(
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


@REFUSED
def test_a_refused_token_is_answered_401_with_a_bearer_challenge(headers: dict[str, str]) -> None:
    response = create_app().test_client().get("/me", headers=headers)
    assert response.status_code == 401
    assert response.headers["WWW-Authenticate"] == "Bearer"
    assert response.data == b"Unauthorized"


def test_unreadable_keys_are_answered_503() -> None:
    response = create_app(keys=UnreadableKeys()).test_client().get("/me", headers=bearer(mint()))
    assert response.status_code == 503
    assert "WWW-Authenticate" not in response.headers
    assert response.data == b"Service Unavailable"


def test_any_tenant_accepts_each_tenant() -> None:
    client = create_app(tenant=ANY_TENANT).test_client()
    assert client.get("/me", headers=bearer(mint(tenant="acme"))).status_code == 200
    assert client.get("/me", headers=bearer(mint(tenant="globex"))).status_code == 200


def test_an_exempt_path_passes_unverified() -> None:
    response = create_app().test_client().get("/_health")
    assert response.status_code == 200
    assert response.data == b"ok"


def test_a_decorated_view_under_protect_all_verifies_once() -> None:
    calls: list[str] = []

    class CountingKeys:
        def get_key(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
            calls.append(kid)
            return KEYS.get_key(tenant, kid)

        async def get_key_async(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
            return self.get_key(tenant, kid)

    response = create_app(keys=CountingKeys()).test_client().get("/guarded", headers=bearer(mint()))
    assert response.status_code == 200
    assert calls == ["k1"]


@pytest.mark.parametrize("route", ["/guarded", "/guarded-async"])
def test_only_decorated_views_are_protected_without_protect_all(route: str) -> None:
    client = create_app(protect_all=False).test_client()
    assert client.get("/open").data == b"open"
    assert client.get(route).status_code == 401
    response = client.get(route, headers=bearer(mint()))
    assert response.status_code == 200
    assert response.get_json()["email"] == "ada@example.com"


@REFUSED
def test_a_decorated_view_refuses_as_the_contract_says(headers: dict[str, str]) -> None:
    response = create_app(protect_all=False).test_client().get("/guarded", headers=headers)
    assert response.status_code == 401
    assert response.headers["WWW-Authenticate"] == "Bearer"


def test_a_decorated_view_answers_503_when_the_keys_cannot_be_read() -> None:
    app = create_app(keys=UnreadableKeys(), protect_all=False)
    assert app.test_client().get("/guarded", headers=bearer(mint())).status_code == 503


def test_the_extension_registers_on_the_app_given_to_its_constructor() -> None:
    app = Flask(__name__)
    authstar = Authstar(app, keys=KEYS, tenant="acme")
    assert app.extensions["authstar"] is authstar

    @app.get("/me")
    def me() -> dict[str, Any]:
        return body(authstar_claims())

    assert app.test_client().get("/me").status_code == 401
    assert app.test_client().get("/me", headers=bearer(mint())).status_code == 200


def test_require_authstar_without_the_extension_names_it() -> None:
    app = Flask(__name__)

    @app.get("/guarded")
    @require_authstar
    def guarded() -> str:
        return "never"

    app.config["PROPAGATE_EXCEPTIONS"] = True
    with pytest.raises(LookupError, match="init_app"):
        app.test_client().get("/guarded", headers=bearer(mint()))


def test_authstar_claims_names_the_missing_setup() -> None:
    app = create_app(protect_all=False)
    with app.test_request_context("/open"), pytest.raises(LookupError, match="require_authstar"):
        authstar_claims()


def test_importing_the_core_does_not_import_flask() -> None:
    code = "import sys, authstar_client; sys.exit('flask' in sys.modules)"
    assert subprocess.run([sys.executable, "-c", code], check=False).returncode == 0
