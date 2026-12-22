"""The JWKS key source: one fixed HTTPS URL, cached, fetched again on an unknown ``kid``.

The rules are clients/conformance/README.md's "The JWKS key source". httpx fetches the
document, since it gives a synchronous and an asynchronous client with the same TLS
verification, so Flask and Django call ``get_key`` and Starlette ``get_key_async`` without
blocking its event loop.
"""

from __future__ import annotations

import asyncio
import ssl
import threading
import time
import weakref
from collections.abc import Callable
from typing import Final

import httpx
from cryptography.hazmat.primitives.asymmetric.ec import EllipticCurvePublicKey

from .errors import AuthstarJwtError, Reason
from .keys import parse_jwks

CACHE_SECONDS: Final = 600.0
"""How long a key is answered from the cache after the fetch that brought it."""

COOLDOWN_SECONDS: Final = 30.0
"""How long after a fetch an unknown ``kid`` is answered from the cache, not fetched for."""

DEFAULT_TIMEOUT_SECONDS: Final = 5.0
"""How long a fetch of the JWKS may take before it is ``key-resolution-failed``."""


class _Fetch:
    """The answer of a cache lookup that needs a fetch."""


_FETCH: Final = _Fetch()


class JwksKeys:
    """A key source for one JWKS URL, such as ``https://<tenant-host>/.well-known/jwks.json``.

    A key is answered from the cache for 10 minutes after the fetch that brought it. A
    ``kid`` the cache lacks is fetched for once more, unless the last fetch was within 30
    seconds, so a key rotation needs no restart and forged ``kid``s cannot make it fetch on
    every request. A failed fetch, or a document that does not parse, is
    ``key-resolution-failed``, and is not tried again within those 30 seconds either.

    ``client`` and ``async_client`` are the httpx clients to fetch with; without them the
    source makes its own, verifying TLS with ``ssl_context`` or the system's trust store.
    The source makes a new asynchronous client for each fetch, so one source serves any
    number of event loops; an ``async_client`` given here is used only on its own loop.
    Both ways of getting a key are safe to call from several threads at once.
    """

    def __init__(
        self,
        url: str,
        *,
        client: httpx.Client | None = None,
        async_client: httpx.AsyncClient | None = None,
        ssl_context: ssl.SSLContext | None = None,
        timeout: float = DEFAULT_TIMEOUT_SECONDS,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        if not url.startswith("https://"):
            raise ValueError(f"authstar: JWKS URL {url!r} is not https://; give the tenant host's https URL")
        self.url = url
        self._verify: ssl.SSLContext | bool = ssl_context if ssl_context is not None else True
        self._timeout = timeout
        self._client = client
        self._async_client = async_client
        self._clock = clock
        self._state = threading.Lock()
        self._fetching = threading.Lock()
        self._async_fetching: weakref.WeakKeyDictionary[asyncio.AbstractEventLoop, asyncio.Lock] = (
            weakref.WeakKeyDictionary()
        )
        self._keys: dict[str, EllipticCurvePublicKey] = {}
        self._fetched_at: float | None = None
        self._tried_at: float | None = None
        self._failure: str | None = None

    def get_key(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        """The key ``kid`` names, for synchronous code; ``tenant`` is ignored."""
        found = self._lookup(kid)
        if not isinstance(found, _Fetch):
            return found
        with self._fetching:
            found = self._lookup(kid)
            if not isinstance(found, _Fetch):
                return found
            at = self._clock()
            try:
                document = self._fetch()
            except httpx.HTTPError as err:
                raise self._failed(at, f"fetch {self.url}: {err}") from err
            return self._store(document, kid, at)

    async def get_key_async(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        """The key ``kid`` names, for asynchronous code; ``tenant`` is ignored."""
        found = self._lookup(kid)
        if not isinstance(found, _Fetch):
            return found
        async with self._async_lock():
            found = self._lookup(kid)
            if not isinstance(found, _Fetch):
                return found
            at = self._clock()
            try:
                document = await self._fetch_async()
            except httpx.HTTPError as err:
                raise self._failed(at, f"fetch {self.url}: {err}") from err
            return self._store(document, kid, at)

    def _lookup(self, kid: str) -> EllipticCurvePublicKey | _Fetch:
        now = self._clock()
        with self._state:
            fresh = self._fetched_at is not None and now - self._fetched_at < CACHE_SECONDS
            if fresh and kid in self._keys:
                return self._keys[kid]
            if self._tried_at is not None and now - self._tried_at < COOLDOWN_SECONDS:
                if self._failure is not None:
                    raise AuthstarJwtError(Reason.KEY_RESOLUTION_FAILED, f"{self._failure} (not retried yet)")
                if fresh:
                    raise AuthstarJwtError(Reason.UNKNOWN_KID, f"no key in {self.url} has kid {kid!r}")
            return _FETCH

    def _store(self, document: bytes, kid: str, at: float) -> EllipticCurvePublicKey:
        try:
            keys = parse_jwks(document)
        except AuthstarJwtError as err:
            raise self._failed(at, f"{self.url}: {err.detail}") from err
        with self._state:
            self._keys = keys
            self._fetched_at = at
            self._tried_at = at
            self._failure = None
        key = keys.get(kid)
        if key is None:
            raise AuthstarJwtError(Reason.UNKNOWN_KID, f"no key in {self.url} has kid {kid!r}")
        return key

    def _failed(self, at: float, why: str) -> AuthstarJwtError:
        with self._state:
            self._tried_at = at
            self._failure = why
        return AuthstarJwtError(Reason.KEY_RESOLUTION_FAILED, why)

    def _fetch(self) -> bytes:
        if self._client is not None:
            response = self._client.get(self.url, timeout=self._timeout)
        else:
            with httpx.Client(verify=self._verify, timeout=self._timeout) as client:
                response = client.get(self.url)
        response.raise_for_status()
        return response.content

    async def _fetch_async(self) -> bytes:
        if self._async_client is not None:
            response = await self._async_client.get(self.url, timeout=self._timeout)
        else:
            async with httpx.AsyncClient(verify=self._verify, timeout=self._timeout) as client:
                response = await client.get(self.url)
        response.raise_for_status()
        return response.content

    def _async_lock(self) -> asyncio.Lock:
        loop = asyncio.get_running_loop()
        with self._state:
            lock = self._async_fetching.get(loop)
            if lock is None:
                lock = asyncio.Lock()
                self._async_fetching[loop] = lock
            return lock
