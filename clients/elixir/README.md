# authstar_client

Verifies the internal JWT that authstar's portcullis forwards to its upstreams: ES256, the
key chosen by `kid`, `exp` enforced, and the token's tenant checked.

```elixir
def deps do
  [
    {:authstar_client, "~> 0.1"},
    # Optional, for AuthstarClient.Plug and AuthstarClient.Phoenix:
    {:plug, "~> 1.14"},
    {:phoenix, "~> 1.7"}
  ]
end
```

| Module | Needs | Gives |
|--------|-------|-------|
| `AuthstarClient` | nothing | `verify_internal_jwt/4`, the claims, and the errors with the contract's reasons |
| `AuthstarClient.StaticKeys` | nothing | Keys read from a JWKS document the caller holds |
| `AuthstarClient.JwksKeys` | nothing | One JWKS URL, fetched over HTTPS and cached, under the application's supervision tree |
| `AuthstarClient.PerTenantKeys` | nothing | Every tenant's JWKS, resolved by a function the caller gives |
| `AuthstarClient.Plug` | `plug` | A plug that verifies the Bearer token and assigns the claims |
| `AuthstarClient.Phoenix` | `phoenix` | A router pipeline plug, role and permission plugs, and socket verification |

It needs Elixir 1.15 or later on OTP 25 or later. How it verifies, each key source, and each
framework's setup are in the
[clients README](https://github.com/bytepunx/authstar/blob/main/clients/README.md#elixir).

Licensed under Apache-2.0.
