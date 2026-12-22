"""Verify the internal JWT in Starlette, FastAPI, and every other Starlette-based framework.

Install with the ``starlette`` extra, or ``fastapi`` for FastAPI. ``AuthstarMiddleware`` is
a pure ASGI middleware: it verifies the ``Authorization: Bearer`` token of every HTTP request
and WebSocket upgrade with the key source's asynchronous path, so it never blocks the event
loop, and puts the claims on the connection's state, where ``request.state.authstar`` and
``websocket.state.authstar`` read them. ``authstar_claims`` hands them to a FastAPI route as a
dependency. Refusals answer as clients/conformance/README.md says: 401 with
``WWW-Authenticate: Bearer``, or 503 when the keys cannot be read. A degraded token reaches
the handler, whose code decides what it may do.
"""

from __future__ import annotations

from collections.abc import Collection

from starlette.exceptions import HTTPException
from starlette.requests import HTTPConnection
from starlette.responses import PlainTextResponse
from starlette.types import ASGIApp, Receive, Scope, Send

from .claims import Claims
from .errors import AuthstarJwtError, Reason
from .keys import KeySource
from .verify import AnyTenant, verify_internal_jwt_async

STATE_KEY = "authstar"
"""The key of the connection's state that holds the verified Claims."""

_CHALLENGE = {"WWW-Authenticate": "Bearer"}
_POLICY_VIOLATION = 1008
_TRY_AGAIN_LATER = 1013


class AuthstarMiddleware:
    """ASGI middleware that verifies the Bearer token of each HTTP request and WebSocket upgrade.

    Add it with ``app.add_middleware(AuthstarMiddleware, keys=..., tenant=...)``. ``tenant`` is
    the tenant the service serves, or ANY_TENANT with a per-tenant key source. Requests to a
    path in ``exempt_paths``, such as ``/_health``, pass unverified and carry no claims. A
    refused WebSocket upgrade is answered 401 or 503 before it is accepted where the server
    supports the denial response extension, and otherwise closed with code 1008, or 1013
    when the keys cannot be read.
    """

    def __init__(
        self,
        app: ASGIApp,
        *,
        keys: KeySource,
        tenant: str | AnyTenant,
        exempt_paths: Collection[str] = (),
    ) -> None:
        self.app = app
        self.keys = keys
        self.tenant = tenant
        self.exempt_paths = frozenset(exempt_paths)

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] not in ("http", "websocket") or scope["path"] in self.exempt_paths:
            await self.app(scope, receive, send)
            return
        try:
            token = _bearer_token(scope)
            claims = await verify_internal_jwt_async(token, self.keys, self.tenant)
        except AuthstarJwtError as err:
            await _refuse(err, scope, receive, send)
            return
        scope.setdefault("state", {})[STATE_KEY] = claims
        await self.app(scope, receive, send)


def authstar_claims(connection: HTTPConnection) -> Claims:
    """The claims AuthstarMiddleware verified, for a route as ``Depends(authstar_claims)``.

    It reads what the middleware put on the connection's state and verifies nothing itself,
    so the middleware must run before the route. A route the middleware did not cover, such
    as an exempt path, is answered 401.
    """
    claims = getattr(connection.state, STATE_KEY, None)
    if not isinstance(claims, Claims):
        raise HTTPException(status_code=401, headers=_CHALLENGE)
    return claims


def _bearer_token(scope: Scope) -> str:
    for name, value in scope["headers"]:
        if name == b"authorization":
            header: str = value.decode("latin-1")
            scheme, _, token = header.partition(" ")
            if scheme.lower() == "bearer" and token.strip():
                return token.strip()
            break
    raise AuthstarJwtError(Reason.MALFORMED, "no Authorization: Bearer token")


async def _refuse(err: AuthstarJwtError, scope: Scope, receive: Receive, send: Send) -> None:
    if err.status == 503:
        response = PlainTextResponse("Service Unavailable", status_code=503)
    else:
        response = PlainTextResponse("Unauthorized", status_code=401, headers=_CHALLENGE)
    if scope["type"] == "websocket" and "websocket.http.response" not in scope.get("extensions", {}):
        code = _TRY_AGAIN_LATER if err.status == 503 else _POLICY_VIOLATION
        await send({"type": "websocket.close", "code": code, "reason": ""})
        return
    await response(scope, receive, send)
