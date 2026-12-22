"""verify_internal_jwt against static keys, case by case, with tokens minted here."""

from __future__ import annotations

import base64
import json
from datetime import UTC, datetime
from typing import Any

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.ec import EllipticCurvePublicKey
from jwt.algorithms import ECAlgorithm

from authstar_client import (
    ANY_TENANT,
    AuthstarJwtError,
    Claims,
    EnrichmentStatus,
    KeySource,
    Reason,
    StaticKeys,
    parse_jwks,
    verify_internal_jwt,
    verify_internal_jwt_async,
)

NOW = 1_767_225_600
SIGNING_KEY = ec.generate_private_key(ec.SECP256R1())
OTHER_KEY = ec.generate_private_key(ec.SECP256R1())
KEYS = StaticKeys({"k1": SIGNING_KEY.public_key()})


def payload(**overrides: Any) -> dict[str, Any]:
    base: dict[str, Any] = {
        "sub": "ada@example.com",
        "idp": "dex",
        "identityHash": "h1",
        "enrichmentStatus": "ok",
        "accountId": "acct-1",
        "roles": ["member"],
        "permissions": ["tenant:manage"],
        "iat": NOW - 10,
        "exp": NOW + 50,
    }
    base.update(overrides)
    return {k: v for k, v in base.items() if v is not ...}


def mint(
    claims: dict[str, Any] | None = None,
    *,
    tenant: Any = "acme",
    kid: Any = "k1",
    key: ec.EllipticCurvePrivateKey = SIGNING_KEY,
) -> str:
    headers: dict[str, Any] = {"kid": kid}
    if tenant is not ...:
        headers["tenant"] = tenant
    return jwt.encode(payload() if claims is None else claims, key, algorithm="ES256", headers=headers)


def b64(obj: Any) -> str:
    raw = obj if isinstance(obj, bytes) else json.dumps(obj).encode()
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def refused(token: str, tenant: Any = "acme", keys: KeySource = KEYS) -> AuthstarJwtError:
    with pytest.raises(AuthstarJwtError) as caught:
        verify_internal_jwt(token, keys, tenant, now=NOW)
    return caught.value


def test_a_valid_token_returns_typed_claims() -> None:
    claims = verify_internal_jwt(mint(), KEYS, "acme", now=NOW)
    assert isinstance(claims, Claims)
    assert claims.email == "ada@example.com" == claims.sub
    assert claims.tenant == "acme"
    assert claims.enrichment_status is EnrichmentStatus.OK
    assert not claims.degraded
    assert claims.roles == ("member",)
    assert claims.permissions == ("tenant:manage",)
    assert claims.account_id == "acct-1"
    assert claims.organization_memberships == ()


def test_a_degraded_token_returns_claims_and_raises_nothing() -> None:
    token = mint(payload(enrichmentStatus="degraded", accountId=..., roles=..., permissions=...))
    claims = verify_internal_jwt(token, KEYS, "acme", now=NOW)
    assert claims.degraded
    assert claims.enrichment_status is EnrichmentStatus.DEGRADED
    assert claims.roles == () and claims.permissions == () and claims.account_id is None


def test_roles_and_permissions_stay_apart() -> None:
    claims = verify_internal_jwt(mint(payload(roles=["a"], permissions=["b"])), KEYS, "acme", now=NOW)
    assert claims.roles == ("a",)
    assert claims.permissions == ("b",)


def test_organization_memberships_and_optional_claims_are_read() -> None:
    token = mint(
        payload(
            organizationMemberships=[{"organizationId": "org-1", "roles": ["admin"]}, {"organizationId": "org-2"}],
            usage={"seats": 3},
            isNewAccount=True,
            apiKeyId="key-1",
        )
    )
    claims = verify_internal_jwt(token, KEYS, "acme", now=NOW)
    assert [(m.organization_id, m.roles) for m in claims.organization_memberships] == [
        ("org-1", ("admin",)),
        ("org-2", ()),
    ]
    assert claims.usage == {"seats": 3}
    assert claims.is_new_account is True
    assert claims.api_key_id == "key-1"


def test_now_may_be_a_datetime() -> None:
    claims = verify_internal_jwt(mint(), KEYS, "acme", now=datetime.fromtimestamp(NOW, UTC))
    assert claims.sub == "ada@example.com"


def test_the_clock_is_used_when_now_is_not_given() -> None:
    assert refused_at_clock().reason is Reason.EXPIRED


def refused_at_clock() -> AuthstarJwtError:
    with pytest.raises(AuthstarJwtError) as caught:
        verify_internal_jwt(mint(), KEYS, "acme")
    return caught.value


def test_exp_has_five_seconds_of_leeway() -> None:
    assert verify_internal_jwt(mint(payload(exp=NOW - 4)), KEYS, "acme", now=NOW).exp == NOW - 4
    err = refused(mint(payload(exp=NOW - 6)))
    assert err.reason is Reason.EXPIRED
    assert err.status == 401


def test_another_tenant_is_wrong_tenant() -> None:
    assert refused(mint(tenant="globex")).reason is Reason.WRONG_TENANT


def test_any_tenant_accepts_the_header_tenant() -> None:
    claims = verify_internal_jwt(mint(tenant="globex"), KEYS, ANY_TENANT, now=NOW)
    assert claims.tenant == "globex"


@pytest.mark.parametrize("tenant", [..., "", 7, None])
def test_a_missing_or_empty_header_tenant_is_missing_claim(tenant: Any) -> None:
    assert refused(mint(tenant=tenant)).reason is Reason.MISSING_CLAIM


def test_a_tenant_is_checked_even_under_any_tenant() -> None:
    with pytest.raises(AuthstarJwtError) as caught:
        verify_internal_jwt(mint(tenant=...), KEYS, ANY_TENANT, now=NOW)
    assert caught.value.reason is Reason.MISSING_CLAIM


def test_hs256_is_wrong_algorithm_before_any_key_lookup() -> None:
    secret = "a-test-secret-long-enough-for-hs256"
    token = jwt.encode(payload(), secret, algorithm="HS256", headers={"kid": "nope", "tenant": "acme"})
    assert refused(token, keys=ExplodingKeys()).reason is Reason.WRONG_ALGORITHM


def test_alg_none_is_wrong_algorithm() -> None:
    token = f"{b64({'alg': 'none', 'kid': 'k1', 'tenant': 'acme'})}.{b64(payload())}."
    assert refused(token).reason is Reason.WRONG_ALGORITHM


def test_a_header_with_no_alg_is_wrong_algorithm() -> None:
    token = f"{b64({'kid': 'k1', 'tenant': 'acme'})}.{b64(payload())}.{b64(b'x' * 64)}"
    assert refused(token).reason is Reason.WRONG_ALGORITHM


def test_an_unknown_kid_is_unknown_kid() -> None:
    assert refused(mint(kid="other")).reason is Reason.UNKNOWN_KID


def test_a_non_string_kid_is_unknown_kid() -> None:
    signing_input = f"{b64({'alg': 'ES256', 'kid': 5, 'tenant': 'acme'})}.{b64(payload())}"
    signature = ECAlgorithm(ECAlgorithm.SHA256).sign(signing_input.encode(), SIGNING_KEY)
    assert refused(f"{signing_input}.{b64(signature)}").reason is Reason.UNKNOWN_KID


def test_a_signature_by_another_key_is_signature_invalid() -> None:
    assert refused(mint(key=OTHER_KEY)).reason is Reason.SIGNATURE_INVALID


def test_a_truncated_signature_is_signature_invalid() -> None:
    header, body, _ = mint().split(".")
    assert refused(f"{header}.{body}.{b64(b'x' * 10)}").reason is Reason.SIGNATURE_INVALID


@pytest.mark.parametrize(
    "token",
    [
        "",
        "a.b",
        "a.b.c.d",
        "!!!.e30.e30",
        f"{b64(b'not json')}.{b64({})}.",
        f"{b64([1, 2])}.{b64({})}.",
        f"{b64({'alg': 'ES256'})}.{b64(b'not json')}.",
        f"{b64({'alg': 'ES256'})}.{b64({})}.a+b/",
        "e30.e30.a",
    ],
)
def test_an_unparseable_token_is_malformed(token: str) -> None:
    assert refused(token).reason is Reason.MALFORMED


@pytest.mark.parametrize("name", ["sub", "idp", "identityHash", "enrichmentStatus", "exp"])
def test_a_missing_required_claim_is_missing_claim(name: str) -> None:
    assert refused(mint(payload(**{name: ...}))).reason is Reason.MISSING_CLAIM


@pytest.mark.parametrize(
    "overrides",
    [
        {"sub": ""},
        {"sub": 5},
        {"enrichmentStatus": "partial"},
        {"exp": "soon"},
        {"exp": True},
        {"exp": 1.5},
        {"iat": "then"},
        {"accountId": 3},
        {"apiKeyId": []},
        {"roles": "member"},
        {"permissions": [1]},
        {"isNewAccount": "yes"},
        {"organizationMemberships": {}},
        {"organizationMemberships": [{"roles": []}]},
        {"organizationMemberships": [{"organizationId": "o", "roles": [3]}]},
    ],
)
def test_a_claim_of_the_wrong_type_is_missing_claim(overrides: dict[str, Any]) -> None:
    assert refused(mint(payload(**overrides))).reason is Reason.MISSING_CLAIM


class ExplodingKeys:
    """A key source whose reads fail, as a JWKS fetch that cannot reach its host."""

    def get_key(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        raise OSError("connection refused")

    async def get_key_async(self, tenant: str, kid: str) -> EllipticCurvePublicKey:
        raise OSError("connection refused")


def test_a_key_source_that_fails_is_key_resolution_failed_with_503() -> None:
    err = refused(mint(), keys=ExplodingKeys())
    assert err.reason is Reason.KEY_RESOLUTION_FAILED
    assert err.status == 503
    assert isinstance(err.__cause__, OSError)


async def test_a_key_source_that_fails_async_is_key_resolution_failed() -> None:
    with pytest.raises(AuthstarJwtError) as caught:
        await verify_internal_jwt_async(mint(), ExplodingKeys(), "acme", now=NOW)
    assert caught.value.reason is Reason.KEY_RESOLUTION_FAILED


async def test_the_async_path_verifies_and_refuses_as_the_sync_one() -> None:
    claims = await verify_internal_jwt_async(mint(), KEYS, "acme", now=NOW)
    assert claims.email == "ada@example.com"
    with pytest.raises(AuthstarJwtError) as caught:
        await verify_internal_jwt_async(mint(kid="other"), KEYS, "acme", now=NOW)
    assert caught.value.reason is Reason.UNKNOWN_KID


def test_static_keys_are_a_key_source() -> None:
    assert isinstance(KEYS, KeySource)


def test_errors_name_their_reason() -> None:
    err = AuthstarJwtError(Reason.EXPIRED, "token expired at 1")
    assert str(err) == "authstar: expired: token expired at 1"
    assert str(AuthstarJwtError(Reason.MALFORMED)) == "authstar: malformed"


def jwk(key: ec.EllipticCurvePrivateKey, kid: str) -> dict[str, Any]:
    data: dict[str, Any] = json.loads(ECAlgorithm.to_jwk(key.public_key()))
    data["kid"] = kid
    return data


def test_parse_jwks_reads_p256_keys_and_skips_others() -> None:
    doc = {"keys": [jwk(SIGNING_KEY, "a"), {"kty": "RSA", "kid": "r", "n": "x", "e": "AQAB"}]}
    keys = parse_jwks(json.dumps(doc))
    assert list(keys) == ["a"]
    assert StaticKeys.from_jwks(doc).get_key("acme", "a").public_numbers() == SIGNING_KEY.public_key().public_numbers()


@pytest.mark.parametrize(
    "document",
    [
        "not json",
        b"[]",
        {"keys": "no"},
        {"keys": [{"kty": "EC", "crv": "P-256", "kid": "a", "x": "AAAA", "y": "AAAA"}]},
        {"keys": [{"kty": "EC", "crv": "P-256", "kid": 1, "x": "AAAA", "y": "AAAA"}]},
    ],
)
def test_parse_jwks_refuses_a_bad_document_as_key_resolution_failed(document: Any) -> None:
    with pytest.raises(AuthstarJwtError) as caught:
        parse_jwks(document)
    assert caught.value.reason is Reason.KEY_RESOLUTION_FAILED
