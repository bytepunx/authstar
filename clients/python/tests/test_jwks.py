"""JwksKeys against a local HTTPS server with a test certificate, from sync and async code."""

from __future__ import annotations

import asyncio
import datetime
import ipaddress
import json
import socket
import ssl
import threading
from collections import defaultdict
from collections.abc import Iterator
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

import httpx
import jwt
import pytest
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.ec import EllipticCurvePublicKey
from cryptography.x509.oid import ExtendedKeyUsageOID, NameOID
from jwt.algorithms import ECAlgorithm

from authstar_client import AuthstarJwtError, JwksKeys, Reason, verify_internal_jwt, verify_internal_jwt_async

CONFORMANCE = Path(__file__).resolve().parents[2] / "conformance"
PATH = "/.well-known/jwks.json"
KEY_1 = ec.generate_private_key(ec.SECP256R1())
KEY_2 = ec.generate_private_key(ec.SECP256R1())


class Clock:
    """A clock the test moves by hand."""

    def __init__(self) -> None:
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now


class JwksServer:
    """An HTTPS server answering each path with a status and a body, counting requests."""

    def __init__(self, context: ssl.SSLContext) -> None:
        self.routes: dict[str, tuple[int, bytes]] = {}
        self.hits: defaultdict[str, int] = defaultdict(int)
        server = self

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self) -> None:
                server.hits[self.path] += 1
                status, body = server.routes.get(self.path, (404, b"not found"))
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)

            def log_message(self, format: str, *args: Any) -> None:
                pass

        self.httpd = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.httpd.socket = context.wrap_socket(self.httpd.socket, server_side=True)
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()

    def url(self, path: str = PATH) -> str:
        return f"https://127.0.0.1:{self.httpd.server_address[1]}{path}"

    def serve(self, document: dict[str, Any] | bytes, status: int = 200, path: str = PATH) -> None:
        body = document if isinstance(document, bytes) else json.dumps(document).encode()
        self.routes[path] = (status, body)


def _certificate(subject: str, key: ec.EllipticCurvePrivateKey, issuer: x509.Name | None) -> x509.CertificateBuilder:
    now = datetime.datetime.now(datetime.UTC)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, subject)])
    return (
        x509.CertificateBuilder()
        .subject_name(name)
        .issuer_name(issuer or name)
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now - datetime.timedelta(minutes=5))
        .not_valid_after(now + datetime.timedelta(days=1))
    )


@pytest.fixture(scope="module")
def tls(tmp_path_factory: pytest.TempPathFactory) -> tuple[ssl.SSLContext, ssl.SSLContext]:
    """A server context with a leaf for 127.0.0.1 signed by a test CA, and a client context trusting that CA."""
    ca_key = ec.generate_private_key(ec.SECP256R1())
    ca = (
        _certificate("authstar test CA", ca_key, None)
        .add_extension(x509.BasicConstraints(ca=True, path_length=None), critical=True)
        .add_extension(
            x509.KeyUsage(
                digital_signature=True,
                content_commitment=False,
                key_encipherment=False,
                data_encipherment=False,
                key_agreement=False,
                key_cert_sign=True,
                crl_sign=True,
                encipher_only=False,
                decipher_only=False,
            ),
            critical=True,
        )
        .add_extension(x509.SubjectKeyIdentifier.from_public_key(ca_key.public_key()), critical=False)
        .sign(ca_key, hashes.SHA256())
    )
    leaf_key = ec.generate_private_key(ec.SECP256R1())
    leaf = (
        _certificate("127.0.0.1", leaf_key, ca.subject)
        .add_extension(x509.SubjectAlternativeName([x509.IPAddress(ipaddress.ip_address("127.0.0.1"))]), critical=False)
        .add_extension(x509.BasicConstraints(ca=False, path_length=None), critical=True)
        .add_extension(x509.AuthorityKeyIdentifier.from_issuer_public_key(ca_key.public_key()), critical=False)
        .add_extension(x509.ExtendedKeyUsage([ExtendedKeyUsageOID.SERVER_AUTH]), critical=False)
        .sign(ca_key, hashes.SHA256())
    )
    folder = tmp_path_factory.mktemp("tls")
    (folder / "leaf.pem").write_bytes(leaf.public_bytes(serialization.Encoding.PEM))
    (folder / "leaf.key").write_bytes(
        leaf_key.private_bytes(
            serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()
        )
    )
    server = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    server.load_cert_chain(folder / "leaf.pem", folder / "leaf.key")
    client = ssl.create_default_context(cadata=ca.public_bytes(serialization.Encoding.PEM).decode())
    return server, client


@pytest.fixture(scope="module")
def module_server(tls: tuple[ssl.SSLContext, ssl.SSLContext]) -> Iterator[JwksServer]:
    server = JwksServer(tls[0])
    yield server
    server.httpd.shutdown()
    server.httpd.server_close()


@pytest.fixture
def server(module_server: JwksServer) -> JwksServer:
    module_server.routes.clear()
    module_server.hits.clear()
    return module_server


@pytest.fixture
def trust(tls: tuple[ssl.SSLContext, ssl.SSLContext]) -> ssl.SSLContext:
    return tls[1]


def jwks(**keys: ec.EllipticCurvePrivateKey) -> dict[str, Any]:
    entries = []
    for kid, key in keys.items():
        entry = ECAlgorithm.to_jwk(key.public_key(), as_dict=True)
        entry.update(kid=kid, use="sig", alg="ES256")
        entries.append(entry)
    return {"keys": entries}


def same(a: EllipticCurvePublicKey, b: ec.EllipticCurvePrivateKey) -> bool:
    return a.public_numbers() == b.public_key().public_numbers()


async def get(source: JwksKeys, kid: str, mode: str) -> EllipticCurvePublicKey:
    if mode == "sync":
        return source.get_key("acme", kid)
    return await source.get_key_async("acme", kid)


MODES = pytest.mark.parametrize("mode", ["sync", "async"])


def test_an_http_url_is_refused_when_the_source_is_made() -> None:
    with pytest.raises(ValueError, match="https"):
        JwksKeys("http://acme.example/.well-known/jwks.json")


@MODES
async def test_a_key_is_answered_from_the_cache_for_10_minutes(
    mode: str, server: JwksServer, trust: ssl.SSLContext
) -> None:
    server.serve(jwks(k1=KEY_1))
    clock = Clock()
    source = JwksKeys(server.url(), ssl_context=trust, clock=clock)

    assert same(await get(source, "k1", mode), KEY_1)
    clock.now += 599
    assert same(await get(source, "k1", mode), KEY_1)
    assert server.hits[PATH] == 1

    clock.now += 2
    assert same(await get(source, "k1", mode), KEY_1)
    assert server.hits[PATH] == 2


@MODES
async def test_a_rotation_is_picked_up_on_a_new_kid(mode: str, server: JwksServer, trust: ssl.SSLContext) -> None:
    server.serve(jwks(k1=KEY_1))
    clock = Clock()
    source = JwksKeys(server.url(), ssl_context=trust, clock=clock)
    await get(source, "k1", mode)

    server.serve(jwks(k1=KEY_1, k2=KEY_2))
    clock.now += 31
    assert same(await get(source, "k2", mode), KEY_2)
    assert server.hits[PATH] == 2


@MODES
async def test_an_unknown_kid_within_the_cooldown_is_answered_from_the_cache(
    mode: str, server: JwksServer, trust: ssl.SSLContext
) -> None:
    server.serve(jwks(k1=KEY_1))
    clock = Clock()
    source = JwksKeys(server.url(), ssl_context=trust, clock=clock)
    await get(source, "k1", mode)

    clock.now += 29
    for _ in range(3):
        with pytest.raises(AuthstarJwtError) as caught:
            await get(source, "forged", mode)
        assert caught.value.reason is Reason.UNKNOWN_KID
    assert server.hits[PATH] == 1

    clock.now += 2
    with pytest.raises(AuthstarJwtError) as caught:
        await get(source, "forged", mode)
    assert caught.value.reason is Reason.UNKNOWN_KID
    assert server.hits[PATH] == 2

    with pytest.raises(AuthstarJwtError):
        await get(source, "forged", mode)
    assert server.hits[PATH] == 2


@MODES
async def test_a_failed_fetch_is_key_resolution_failed_and_waits_out_the_cooldown(
    mode: str, server: JwksServer, trust: ssl.SSLContext
) -> None:
    server.serve(b"unavailable", status=503)
    clock = Clock()
    source = JwksKeys(server.url(), ssl_context=trust, clock=clock)

    for _ in range(2):
        with pytest.raises(AuthstarJwtError) as caught:
            await get(source, "k1", mode)
        assert caught.value.reason is Reason.KEY_RESOLUTION_FAILED
        assert caught.value.status == 503
    assert server.hits[PATH] == 1

    server.serve(jwks(k1=KEY_1))
    clock.now += 31
    assert same(await get(source, "k1", mode), KEY_1)


@MODES
async def test_a_document_that_does_not_parse_is_key_resolution_failed(
    mode: str, server: JwksServer, trust: ssl.SSLContext
) -> None:
    server.serve(b"<html>not a jwks</html>")
    source = JwksKeys(server.url(), ssl_context=trust)
    with pytest.raises(AuthstarJwtError) as caught:
        await get(source, "k1", mode)
    assert caught.value.reason is Reason.KEY_RESOLUTION_FAILED


@MODES
async def test_an_unreachable_host_is_key_resolution_failed(mode: str) -> None:
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        port = probe.getsockname()[1]
    source = JwksKeys(f"https://127.0.0.1:{port}{PATH}", timeout=2)
    with pytest.raises(AuthstarJwtError) as caught:
        await get(source, "k1", mode)
    assert caught.value.reason is Reason.KEY_RESOLUTION_FAILED


@MODES
async def test_a_certificate_the_trust_store_does_not_hold_is_key_resolution_failed(
    mode: str, server: JwksServer
) -> None:
    server.serve(jwks(k1=KEY_1))
    source = JwksKeys(server.url())
    with pytest.raises(AuthstarJwtError) as caught:
        await get(source, "k1", mode)
    assert caught.value.reason is Reason.KEY_RESOLUTION_FAILED
    assert server.hits[PATH] == 0


async def test_clients_the_caller_gives_are_used(server: JwksServer, trust: ssl.SSLContext) -> None:
    server.serve(jwks(k1=KEY_1))
    with httpx.Client(verify=trust) as client:
        assert same(JwksKeys(server.url(), client=client).get_key("acme", "k1"), KEY_1)
    async with httpx.AsyncClient(verify=trust) as async_client:
        assert same(await JwksKeys(server.url(), async_client=async_client).get_key_async("acme", "k1"), KEY_1)
    assert server.hits[PATH] == 2


def test_threads_asking_at_once_share_one_fetch(server: JwksServer, trust: ssl.SSLContext) -> None:
    server.serve(jwks(k1=KEY_1))
    source = JwksKeys(server.url(), ssl_context=trust)
    found: list[EllipticCurvePublicKey] = []
    threads = [threading.Thread(target=lambda: found.append(source.get_key("acme", "k1"))) for _ in range(8)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert len(found) == 8
    assert server.hits[PATH] == 1


async def test_tasks_asking_at_once_share_one_fetch(server: JwksServer, trust: ssl.SSLContext) -> None:
    server.serve(jwks(k1=KEY_1))
    source = JwksKeys(server.url(), ssl_context=trust)
    found = await asyncio.gather(*(source.get_key_async("acme", "k1") for _ in range(8)))
    assert all(same(key, KEY_1) for key in found)
    assert server.hits[PATH] == 1


def test_one_source_serves_several_event_loops(server: JwksServer, trust: ssl.SSLContext) -> None:
    server.serve(jwks(k1=KEY_1))
    clock = Clock()
    source = JwksKeys(server.url(), ssl_context=trust, clock=clock)
    assert same(asyncio.run(source.get_key_async("acme", "k1")), KEY_1)
    clock.now += 601
    assert same(asyncio.run(source.get_key_async("acme", "k1")), KEY_1)
    assert server.hits[PATH] == 2


async def test_a_conformance_token_verifies_through_the_jwks_source(server: JwksServer, trust: ssl.SSLContext) -> None:
    server.serve((CONFORMANCE / "jwks.json").read_bytes())
    vectors: list[dict[str, Any]] = json.loads((CONFORMANCE / "vectors.json").read_text())["vectors"]
    vector = next(v for v in vectors if "claims" in v)
    source = JwksKeys(server.url(), ssl_context=trust)

    claims = verify_internal_jwt(vector["token"], source, vector["tenant"], now=vector["at"])
    assert claims.to_contract_dict() == vector["claims"]
    claims = await verify_internal_jwt_async(vector["token"], source, vector["tenant"], now=vector["at"])
    assert claims.to_contract_dict() == vector["claims"]
    assert server.hits[PATH] == 1


async def test_a_token_signed_by_a_rotated_key_verifies_after_the_cooldown(
    server: JwksServer, trust: ssl.SSLContext
) -> None:
    server.serve(jwks(k1=KEY_1))
    clock = Clock()
    source = JwksKeys(server.url(), ssl_context=trust, clock=clock)
    now = 1_767_225_600
    claims = {"sub": "ada@example.com", "idp": "dex", "identityHash": "h", "enrichmentStatus": "ok", "exp": now + 60}
    token = jwt.encode(claims, KEY_2, algorithm="ES256", headers={"kid": "k2", "tenant": "acme"})

    with pytest.raises(AuthstarJwtError) as caught:
        await verify_internal_jwt_async(token, source, "acme", now=now)
    assert caught.value.reason is Reason.UNKNOWN_KID

    server.serve(jwks(k1=KEY_1, k2=KEY_2))
    clock.now += 31
    assert (await verify_internal_jwt_async(token, source, "acme", now=now)).sub == "ada@example.com"
