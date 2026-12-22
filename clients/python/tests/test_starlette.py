"""AuthstarMiddleware and authstar_claims in a Starlette app and a FastAPI app, with tokens minted here."""

from __future__ import annotations

import subprocess
import sys
import time
from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager
from typing import Annotated, Any

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.ec import EllipticCurvePublicKey
from fastapi import Depends, FastAPI, WebSocket
from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import JSONResponse, PlainTextResponse
from starlette.routing import Route, WebSocketRoute
from starlette.testclient import TestClient, WebSocketDenialResponse
from starlette.types import Message
from starlette.websockets import WebSocket as StarletteWebSocket
from starlette.websockets import WebSocketDisconnect

from authstar_client import ANY_TENANT, AuthstarJwtError, Claims, KeySource, Reason, StaticKeys
from authstar_client.starlette import AuthstarMiddleware, authstar_claims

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


def body(claims: Claims) -> dict[str, Any]:
    return {"email": claims.email, "status": claims.enrichment_status.value, "roles": list(claims.roles)}


def starlette_app(keys: KeySource = KEYS, tenant: Any = "acme") -> Starlette:
    async def me(request: Request) -> JSONResponse:
        return JSONResponse(body(request.state.authstar))

    async def health(request: Request) -> PlainTextResponse:
        return PlainTextResponse("ok")

    async def ws(websocket: StarletteWebSocket) -> None:
        await websocket.accept()
        await websocket.send_json(body(websocket.state.authstar))
        await websocket.close()

    app = Starlette(routes=[Route("/me", me), Route("/_health", health), WebSocketRoute("/ws", ws)])
    app.add_middleware(AuthstarMiddleware, keys=keys, tenant=tenant, exempt_paths={"/_health"})
    return app


def fastapi_app(keys: KeySource = KEYS, tenant: Any = "acme") -> FastAPI:
    app = FastAPI()

    @app.get("/me")
    def me(claims: Annotated[Claims, Depends(authstar_claims)]) -> dict[str, Any]:
        return body(claims)

    @app.get("/_health")
    def health(claims: Annotated[Claims, Depends(authstar_claims)]) -> dict[str, Any]:
        return body(claims)

    @app.websocket("/ws")
    async def ws(websocket: WebSocket, claims: Annotated[Claims, Depends(authstar_claims)]) -> None:
        await websocket.accept()
        await websocket.send_json(body(claims))
        await websocket.close()

    app.add_middleware(AuthstarMiddleware, keys=keys, tenant=tenant, exempt_paths={"/_health"})
    return app


APPS: list[Callable[..., Any]] = [starlette_app, fastapi_app]
both = pytest.mark.parametrize("make_app", APPS, ids=["starlette", "fastapi"])


@both
def test_a_valid_token_reaches_the_handler_with_its_claims(make_app: Callable[..., Any]) -> None:
    response = TestClient(make_app()).get("/me", headers=bearer(mint()))
    assert response.status_code == 200
    assert response.json() == {"email": "ada@example.com", "status": "ok", "roles": ["member"]}


@both
def test_a_degraded_token_reaches_the_handler(make_app: Callable[..., Any]) -> None:
    response = TestClient(make_app()).get("/me", headers=bearer(mint(status="degraded")))
    assert response.status_code == 200
    assert response.json() == {"email": "ada@example.com", "status": "degraded", "roles": []}


@both
@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"Authorization": "Basic YWRhOnB3"},
        {"Authorization": "Bearer "},
        bearer("not-a-jwt"),
        bearer(mint(exp_in=-60)),
        bearer(mint(tenant="globex")),
    ],
    ids=["missing", "not-bearer", "empty-bearer", "malformed", "expired", "wrong-tenant"],
)
def test_a_refused_token_is_401_with_a_bearer_challenge(make_app: Callable[..., Any], headers: dict[str, str]) -> None:
    response = TestClient(make_app()).get("/me", headers=headers)
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"
    assert response.text == "Unauthorized"


@both
def test_unreadable_keys_are_503(make_app: Callable[..., Any]) -> None:
    response = TestClient(make_app(keys=UnreadableKeys())).get("/me", headers=bearer(mint()))
    assert response.status_code == 503
    assert "www-authenticate" not in response.headers


def test_any_tenant_accepts_each_tenant_and_reports_it() -> None:
    app = Starlette(routes=[Route("/t", lambda r: PlainTextResponse(r.state.authstar.tenant))])
    app.add_middleware(AuthstarMiddleware, keys=KEYS, tenant=ANY_TENANT)
    client = TestClient(app)
    assert client.get("/t", headers=bearer(mint(tenant="globex"))).text == "globex"
    assert client.get("/t", headers=bearer(mint(tenant="acme"))).text == "acme"


def test_an_exempt_path_passes_unverified() -> None:
    assert TestClient(starlette_app()).get("/_health").text == "ok"


def test_the_dependency_answers_401_where_the_middleware_did_not_verify() -> None:
    response = TestClient(fastapi_app()).get("/_health")
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"


@both
def test_a_websocket_upgrade_with_a_valid_token_is_accepted(make_app: Callable[..., Any]) -> None:
    with TestClient(make_app()).websocket_connect("/ws", headers=bearer(mint(status="degraded"))) as ws:
        assert ws.receive_json() == {"email": "ada@example.com", "status": "degraded", "roles": []}


@both
@pytest.mark.parametrize(
    ("headers", "keys", "status"),
    [
        ({}, KEYS, 401),
        (bearer(mint(exp_in=-60)), KEYS, 401),
        (bearer(mint(tenant="globex")), KEYS, 401),
        (bearer(mint()), UnreadableKeys(), 503),
    ],
    ids=["missing", "expired", "wrong-tenant", "keys-unreadable"],
)
def test_a_refused_websocket_upgrade_is_denied_before_it_is_accepted(
    make_app: Callable[..., Any], headers: dict[str, str], keys: KeySource, status: int
) -> None:
    client = TestClient(make_app(keys=keys))
    with pytest.raises(WebSocketDenialResponse) as denied, client.websocket_connect("/ws", headers=headers):
        pass
    assert denied.value.status_code == status


@pytest.mark.parametrize(("keys", "code"), [(KEYS, 1008), (UnreadableKeys(), 1013)])
async def test_without_the_denial_extension_a_refused_upgrade_is_closed(keys: KeySource, code: int) -> None:
    async def app(scope: Any, receive: Any, send: Any) -> None:
        raise AssertionError("the app must not run")

    sent: list[Message] = []

    async def receive() -> Message:
        return {"type": "websocket.connect"}

    async def send(message: Message) -> None:
        sent.append(message)

    token = mint(tenant="globex") if code == 1008 else mint()
    scope = {"type": "websocket", "path": "/ws", "headers": [(b"authorization", f"Bearer {token}".encode())]}
    await AuthstarMiddleware(app, keys=keys, tenant="acme")(scope, receive, send)
    assert sent == [{"type": "websocket.close", "code": code, "reason": ""}]


def test_lifespan_passes_through() -> None:
    started: list[bool] = []

    @asynccontextmanager
    async def lifespan(app: Starlette) -> AsyncIterator[None]:
        started.append(True)
        yield

    app = Starlette(lifespan=lifespan)
    app.add_middleware(AuthstarMiddleware, keys=KEYS, tenant="acme")
    with TestClient(app):
        pass
    assert started == [True]


def test_a_websocket_close_before_accept_is_a_disconnect_to_the_client() -> None:
    async def app(scope: Any, receive: Any, send: Any) -> None:
        raise AssertionError("the app must not run")

    async def no_extension(scope: Any, receive: Any, send: Any) -> None:
        scope = {**scope, "extensions": {}}
        await AuthstarMiddleware(app, keys=KEYS, tenant="acme")(scope, receive, send)

    with pytest.raises(WebSocketDisconnect) as closed, TestClient(no_extension).websocket_connect("/ws"):
        pass
    assert closed.value.code == 1008


def test_importing_the_core_imports_no_framework() -> None:
    code = "import sys, authstar_client; assert not {'starlette', 'fastapi'} & set(sys.modules), sorted(sys.modules)"
    subprocess.run([sys.executable, "-c", code], check=True)
