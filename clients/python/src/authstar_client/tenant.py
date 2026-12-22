"""The per-tenant key source, for a service that serves every tenant at its own address.

The rules are clients/conformance/README.md's "The per-tenant key source": the token's
unverified header ``tenant`` chooses which tenant's keys to try, after it is checked to be
one DNS label, and the caller's resolver gives that tenant's domain.
"""

from __future__ import annotations

import asyncio
import re
import ssl
import threading
import time
from collections.abc import Awaitable, Callable
from typing import Final

import httpx
from cryptography.hazmat.primitives.asymmetric.ec import EllipticCurvePublicKey

from .errors import AuthstarJwtError, Reason
from .jwks import DEFAULT_TIMEOUT_SECONDS, JwksKeys

TENANT_LABEL: Final = re.compile(r"[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?")
"""What a header ``tenant`` must be, whole, before it is used to resolve a domain."""

DomainResolver = Callable[[str], str | None]
"""Answers a tenant's domain, such as ``acme.example``, or None for a tenant it does not know."""

AsyncDomainResolver = Callable[[str], Awaitable[str | None]]
"""DomainResolver for asynchronous code."""


class PerTenantJwksKeys:
    """A key source over every tenant's JWKS, at ``https://authstar.<domain>/.well-known/jwks.json``.

    Verify with it and ANY_TENANT as the expected tenant: the key set it answers from is
    the one of the tenant the token's header names, and the signature covers that header.
    A header ``tenant`` that is not one DNS label is ``missing-claim``, before the resolver
    is asked. ``resolver`` is asked once per tenant for its domain; a tenant it answers None
    for, or raises on, is ``key-resolution-failed`` and is asked about again next time.
    Only a tenant the resolver answers is kept, so answer None for a tenant the service does
    not know: a resolver that answers every label lets forged headers grow the cache.
    Each tenant gets its own JwksKeys, cached as that source says, sharing ``client``,
    ``async_client``, ``ssl_context``, ``timeout``, and ``clock``.

    The asynchronous path asks ``async_resolver`` when it is given, and otherwise runs
    ``resolver`` in a worker thread, so a resolver that reads a database does not block
    the event loop. Both paths are safe to call from several threads at once.
    """

    def __init__(
        self,
        resolver: DomainResolver,
        *,
        async_resolver: AsyncDomainResolver | None = None,
        client: httpx.Client | None = None,
        async_client: httpx.AsyncClient | None = None,
        ssl_context: ssl.SSLContext | None = None,
        timeout: float = DEFAULT_TIMEOUT_SECONDS,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._resolver = resolver
        self._async_resolver = async_resolver
        self._client = client
        self._async_client = async_client
        self._ssl_context = ssl_context
        self._timeout = timeout
        self._clock = clock
        self._lock = threading.Lock()
        self._sources: dict[str, JwksKeys] = {}

    def get_key(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        """The key ``kid`` names in ``tenant``'s key set, for synchronous code."""
        _guard(tenant)
        source = self._cached(tenant)
        if source is None:
            source = self._source(tenant, _resolved(tenant, self._resolver))
        return source.get_key(tenant, kid)

    async def get_key_async(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        """The key ``kid`` names in ``tenant``'s key set, for asynchronous code."""
        _guard(tenant)
        source = self._cached(tenant)
        if source is None:
            if self._async_resolver is not None:
                domain = await _resolved_async(tenant, self._async_resolver)
            else:
                domain = await asyncio.to_thread(_resolved, tenant, self._resolver)
            source = self._source(tenant, domain)
        return await source.get_key_async(tenant, kid)

    def _cached(self, tenant: str) -> JwksKeys | None:
        with self._lock:
            return self._sources.get(tenant)

    def _source(self, tenant: str, domain: str) -> JwksKeys:
        source = JwksKeys(
            f"https://authstar.{domain}/.well-known/jwks.json",
            client=self._client,
            async_client=self._async_client,
            ssl_context=self._ssl_context,
            timeout=self._timeout,
            clock=self._clock,
        )
        with self._lock:
            return self._sources.setdefault(tenant, source)


def _guard(tenant: str) -> None:
    if not TENANT_LABEL.fullmatch(tenant):
        raise AuthstarJwtError(Reason.MISSING_CLAIM, f"header tenant {tenant!r} is not one DNS label")


def _checked(tenant: str, domain: object) -> str:
    if domain is None:
        raise AuthstarJwtError(
            Reason.KEY_RESOLUTION_FAILED, f"resolve tenant {tenant!r}: the resolver does not know it"
        )
    if not isinstance(domain, str) or domain == "":
        raise AuthstarJwtError(
            Reason.KEY_RESOLUTION_FAILED, f"resolve tenant {tenant!r}: the resolver answered {domain!r}, not a domain"
        )
    return domain


def _resolved(tenant: str, resolver: DomainResolver) -> str:
    try:
        domain = resolver(tenant)
    except Exception as err:
        raise AuthstarJwtError(Reason.KEY_RESOLUTION_FAILED, f"resolve tenant {tenant!r}: {err}") from err
    return _checked(tenant, domain)


async def _resolved_async(tenant: str, resolver: AsyncDomainResolver) -> str:
    try:
        domain = await resolver(tenant)
    except Exception as err:
        raise AuthstarJwtError(Reason.KEY_RESOLUTION_FAILED, f"resolve tenant {tenant!r}: {err}") from err
    return _checked(tenant, domain)
