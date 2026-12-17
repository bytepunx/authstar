# authstar-client

Verifies the internal JWT that authstar's portcullis forwards to its upstreams: ES256, the
key chosen by `kid`, `exp` enforced, and the token's tenant checked.

```toml
[dependencies]
authstar-client = { version = "0.1", features = ["actix"] }
```

| Feature | Default | Gives |
|---------|---------|-------|
| `jwks` | on | `JwksKeys`, one tenant's JWKS over HTTPS, and `PerTenantJwksKeys`, every tenant's, resolved from its domain |
| `axum` | off | A tower layer and an axum extractor for the claims |
| `actix` | off | An actix-web 4 middleware and an extractor for the claims |

It needs Rust 1.78 or later. How it verifies, each key source, and each framework's setup
are in the [clients README](https://github.com/bytepunx/authstar/blob/main/clients/README.md#rust).

Licensed under Apache-2.0.
