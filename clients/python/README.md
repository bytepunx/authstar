# authstar-client

Verifies the internal JWT that authstar's portcullis forwards to its upstreams: ES256, the
key chosen by `kid`, `exp` enforced with 5 seconds of leeway, and the token's tenant checked.
A degraded token is returned as claims, never refused.

```sh
pip install "authstar-client[fastapi]"
```

| Extra | Gives |
|-------|-------|
| none | `verify_internal_jwt` and its async twin, typed `Claims`, and the key sources `StaticKeys`, `JwksKeys`, and `PerTenantJwksKeys` |
| `starlette` | An ASGI middleware for Starlette and every framework built on it |
| `fastapi` | The same middleware and a FastAPI dependency for the claims |
| `django` | A Django middleware, configured by the `AUTHSTAR` setting |
| `flask` | A Flask extension with `init_app` and a decorator for views that opt in |

It needs Python 3.11 or later. How it verifies, each key source, and each framework's setup
are in the [clients README](https://github.com/bytepunx/authstar/blob/main/clients/README.md#python).

Licensed under Apache-2.0.
