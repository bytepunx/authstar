"""Verify the internal JWT in Django.

Install with the ``django`` extra and add the middleware to ``MIDDLEWARE``, configured by the
``AUTHSTAR`` setting::

    MIDDLEWARE = [..., "authstar_client.django.AuthstarMiddleware", ...]
    AUTHSTAR = {
        "KEYS": JwksKeys("https://acme.example.com/.well-known/jwks.json"),
        "TENANT": "acme",
        "EXEMPT_PATHS": ["/_health"],
    }

``KEYS`` is a key source, or the dotted path of one, such as ``"myapp.auth.KEYS"``; it is read
once, when Django builds the middleware, so its cache lasts across requests. ``TENANT`` is the
tenant the service serves, or ANY_TENANT with a per-tenant key source. ``EXEMPT_PATHS``, which
may be left out, lists paths that pass unverified and carry no claims.

The middleware verifies the ``Authorization: Bearer`` token of every request and sets the
claims on ``request.authstar``, which a view reads typed with ``authstar_claims(request)``.
It serves sync and async views alike: under WSGI, or a sync chain, it uses the key source's
synchronous path, and under ASGI with an async chain its asynchronous one, so it never blocks
the event loop. Refusals answer as
clients/conformance/README.md says: 401 with ``WWW-Authenticate: Bearer``, or 503 when the keys
cannot be read. A degraded token reaches the view, whose code decides what it may do. Django
serves no WebSocket of its own; Channels, which does, is not covered here.
"""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Any

from asgiref.sync import iscoroutinefunction, markcoroutinefunction
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.http import HttpRequest, HttpResponse, HttpResponseBase
from django.utils.module_loading import import_string

from .claims import Claims
from .errors import AuthstarJwtError, Reason
from .keys import KeySource
from .verify import ANY_TENANT, AnyTenant, verify_internal_jwt, verify_internal_jwt_async

REQUEST_ATTRIBUTE = "authstar"
"""The attribute of the request that holds the verified Claims."""

_SyncGetResponse = Callable[[HttpRequest], HttpResponseBase]
_AsyncGetResponse = Callable[[HttpRequest], Awaitable[HttpResponseBase]]


class AuthstarMiddleware:
    """Django middleware that verifies the Bearer token of each request, from the AUTHSTAR setting."""

    sync_capable = True
    async_capable = True

    def __init__(self, get_response: _SyncGetResponse | _AsyncGetResponse) -> None:
        self.get_response = get_response
        self.keys, self.tenant, self.exempt_paths = _read_settings()
        self._async = iscoroutinefunction(get_response)
        if self._async:
            markcoroutinefunction(self)

    def __call__(self, request: HttpRequest) -> HttpResponseBase | Awaitable[HttpResponseBase]:
        if self._async:
            return self._acall(request)
        if request.path in self.exempt_paths:
            return self._sync_response(request)
        try:
            claims = verify_internal_jwt(_bearer_token(request), self.keys, self.tenant)
        except AuthstarJwtError as err:
            return _refusal(err)
        setattr(request, REQUEST_ATTRIBUTE, claims)
        return self._sync_response(request)

    async def _acall(self, request: HttpRequest) -> HttpResponseBase:
        get_response: _AsyncGetResponse = self.get_response  # type: ignore[assignment]  # async when _async is set
        if request.path in self.exempt_paths:
            return await get_response(request)
        try:
            claims = await verify_internal_jwt_async(_bearer_token(request), self.keys, self.tenant)
        except AuthstarJwtError as err:
            return _refusal(err)
        setattr(request, REQUEST_ATTRIBUTE, claims)
        return await get_response(request)

    def _sync_response(self, request: HttpRequest) -> HttpResponseBase:
        get_response: _SyncGetResponse = self.get_response  # type: ignore[assignment]  # sync when _async is not set
        return get_response(request)


def authstar_claims(request: HttpRequest) -> Claims:
    """The Claims AuthstarMiddleware verified for this request, typed for the view."""
    claims = getattr(request, REQUEST_ATTRIBUTE, None)
    if not isinstance(claims, Claims):
        raise LookupError(
            f"authstar: request to {request.path!r} carries no verified claims; "
            "add authstar_client.django.AuthstarMiddleware to MIDDLEWARE and keep the path out of EXEMPT_PATHS"
        )
    return claims


def _read_settings() -> tuple[KeySource, str | AnyTenant, frozenset[str]]:
    config: Any = getattr(settings, "AUTHSTAR", None)
    if not isinstance(config, dict):
        raise ImproperlyConfigured("authstar: set AUTHSTAR to a dict with KEYS and TENANT to use AuthstarMiddleware")
    keys = config.get("KEYS")
    if isinstance(keys, str):
        keys = import_string(keys)
    if not isinstance(keys, KeySource):
        raise ImproperlyConfigured(
            "authstar: AUTHSTAR['KEYS'] must be a key source, such as JwksKeys or StaticKeys, or its dotted path"
        )
    tenant = config.get("TENANT")
    if not (tenant is ANY_TENANT or (isinstance(tenant, str) and tenant)):
        raise ImproperlyConfigured("authstar: AUTHSTAR['TENANT'] must be the tenant the service serves, or ANY_TENANT")
    exempt = config.get("EXEMPT_PATHS", ())
    if isinstance(exempt, str) or not all(isinstance(p, str) for p in exempt):
        raise ImproperlyConfigured("authstar: AUTHSTAR['EXEMPT_PATHS'] must be a list of paths")
    return keys, tenant, frozenset(exempt)


def _bearer_token(request: HttpRequest) -> str:
    header = request.headers.get("Authorization", "")
    scheme, _, token = header.partition(" ")
    if scheme.lower() == "bearer" and token.strip():
        return token.strip()
    raise AuthstarJwtError(Reason.MALFORMED, "no Authorization: Bearer token")


def _refusal(err: AuthstarJwtError) -> HttpResponse:
    if err.status == 503:
        return HttpResponse("Service Unavailable", status=503, content_type="text/plain")
    response = HttpResponse("Unauthorized", status=401, content_type="text/plain")
    response["WWW-Authenticate"] = "Bearer"
    return response
