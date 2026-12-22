# authstar-client

Verifies the internal JWT that authstar's portcullis forwards to its upstreams: ES256, the
key chosen by `kid`, `exp` enforced with 5 seconds of leeway, and the token's tenant checked.
A degraded token is returned as claims, never refused.

```ruby
# Gemfile
gem "authstar-client"
```

```ruby
require "authstar/client"

keys = Authstar::Client::StaticKeys.from_jwks(File.read("jwks.json"))
claims = Authstar::Client.verify_internal_jwt(token, keys: keys, expected_tenant: "acme")
claims.email     # the token's sub
claims.degraded? # true for portcullis's fail-open token
```

A refusal raises `Authstar::Client::Error`, whose `reason` is the contract's reason code, such
as `"signature-invalid"`, and whose `http_status` is 401, or 503 when the keys could not be read.

It needs Ruby 3.3 or later and only Ruby's standard library at run time: ES256 is OpenSSL's
ECDSA, so it depends on no JWT gem. How it verifies, each key source, and the Rack and Rails
setup are in the [clients README](https://github.com/bytepunx/authstar/blob/main/clients/README.md#ruby).

Licensed under Apache-2.0.
