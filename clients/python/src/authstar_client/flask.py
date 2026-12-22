"""Verify the internal JWT in Flask.

Install with the ``flask`` extra. The extension verifies the ``Authorization: Bearer`` token
before each request and sets the claims on ``flask.g.authstar``, which a view reads typed with
``authstar_claims()``::

    authstar = Authstar(keys=JwksKeys("https://acme.example.com/.well-known/jwks.json"), tenant="acme")

    def create_app() -> Flask:
        app = Flask(__name__)
        authstar.init_app(app)
        return app

    @app.get("/me")
    def me() -> dict[str, str]:
        return {"email": authstar_claims().email}

``tenant`` is the tenant the service serves, or ANY_TENANT with a per-tenant key source.
``exempt_paths``, such as ``("/_health",)``, pass unverified and carry no claims. An application
that protects only some routes gives ``protect_all=False`` and decorates those views with
``require_authstar``, which verifies with the extension the application registered.

Refusals answer as clients/conformance/README.md says: 401 with ``WWW-Authenticate: Bearer``, or
503 when the keys cannot be read. A degraded token reaches the view, whose code decides what it
may do. Verification uses the key source's synchronous path, also for async views, which Flask
runs to completion in a worker thread; async views need Flask's own ``async`` extra,
``flask[async]``. Flask serves no WebSocket of its own, so none is covered.
"""

from __future__ import annotations

import functools
from collections.abc import Callable, Collection
from typing import Any, TypeVar, cast

from flask import Flask, Response, current_app, g, request

from .claims import Claims
from .errors import AuthstarJwtError, Reason
from .keys import KeySource
from .verify import AnyTenant, verify_internal_jwt

EXTENSION_KEY = "authstar"
"""The key of ``app.extensions`` that holds the Authstar extension, and of ``flask.g`` the Claims."""

_View = TypeVar("_View", bound=Callable[..., Any])


class Authstar:
    """Flask extension that verifies the Bearer token of each request, or of the views that opt in."""

    def __init__(
        self,
        app: Flask | None = None,
        *,
        keys: KeySource,
        tenant: str | AnyTenant,
        protect_all: bool = True,
        exempt_paths: Collection[str] = (),
    ) -> None:
        self.keys = keys
        self.tenant = tenant
        self.protect_all = protect_all
        self.exempt_paths = frozenset(exempt_paths)
        if app is not None:
            self.init_app(app)

    def init_app(self, app: Flask) -> None:
        """Register the extension on ``app``, and with ``protect_all`` verify before each request."""
        app.extensions[EXTENSION_KEY] = self
        if self.protect_all:
            app.before_request(self._before_request)

    def verify_request(self) -> Response | None:
        """Verify the current request and set ``g.authstar``; answer the refusal, or None to go on."""
        if EXTENSION_KEY in g:
            return None
        try:
            claims = verify_internal_jwt(_bearer_token(), self.keys, self.tenant)
        except AuthstarJwtError as err:
            return _refusal(err)
        setattr(g, EXTENSION_KEY, claims)
        return None

    def _before_request(self) -> Response | None:
        if request.path in self.exempt_paths:
            return None
        return self.verify_request()


def require_authstar(view: _View) -> _View:
    """Decorate a view so that it runs only for a verified token, with the registered extension."""

    @functools.wraps(view)
    def wrapper(*args: Any, **kwargs: Any) -> Any:
        extension = current_app.extensions.get(EXTENSION_KEY)
        if not isinstance(extension, Authstar):
            raise LookupError("authstar: require_authstar needs Authstar(...).init_app(app) on this application")
        refusal = extension.verify_request()
        if refusal is not None:
            return refusal
        return current_app.ensure_sync(view)(*args, **kwargs)

    return cast(_View, wrapper)


def authstar_claims() -> Claims:
    """The Claims the extension verified for the current request, typed for the view."""
    claims = g.get(EXTENSION_KEY)
    if not isinstance(claims, Claims):
        raise LookupError(
            f"authstar: request to {request.path!r} carries no verified claims; register Authstar with "
            "protect_all and keep the path out of exempt_paths, or decorate the view with require_authstar"
        )
    return claims


def _bearer_token() -> str:
    header = request.headers.get("Authorization", "")
    scheme, _, token = header.partition(" ")
    if scheme.lower() == "bearer" and token.strip():
        return token.strip()
    raise AuthstarJwtError(Reason.MALFORMED, "no Authorization: Bearer token")


def _refusal(err: AuthstarJwtError) -> Response:
    if err.status == 503:
        return Response("Service Unavailable", status=503, mimetype="text/plain")
    return Response("Unauthorized", status=401, mimetype="text/plain", headers={"WWW-Authenticate": "Bearer"})
