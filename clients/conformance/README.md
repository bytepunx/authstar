# Client conformance

The contract every authstar client keeps when it verifies portcullis's internal JWT, whatever
its language, and the vectors that test it. A client passes every vector in
[`vectors.json`](vectors.json) against [`jwks.json`](jwks.json) in its own test tier.

portcullis's own signing code mints the vectors: `clients/rust/examples/conformance.rs` calls
`authstar-middleware`'s `sign_internal` and its claim builders, so a vector carries what
portcullis mints, not what a client assumes. The token's shape is portcullis's
`portcullis/crates/authstar-middleware/src/jwt/internal.rs`; why its header carries `tenant`
is [ADR-0089](../../design/adrs/0089-internal-jwt-carries-its-own-tenant-hint.md).

## The token

- **ES256 only.** A token whose header `alg` is anything else, `HS256` and `none` included,
  is refused as `wrong-algorithm`, before any key is looked up.
- **The key is chosen by `kid`.** The JWKS may hold several generations of a tenant's key
  (ADR-0088). A client verifies with the key whose `kid` the header names, never by trying
  each. A `kid` no key has is `unknown-kid`; a signature that does not verify under the key
  its `kid` names is `signature-invalid`.
- **`exp` is enforced with 5 seconds of leeway.** A token is refused as `expired` once the
  time is more than 5 seconds past its `exp`. The vectors do not test the exact second at the
  edge, where libraries differ on whether the bound is inclusive. The token lives 60 seconds,
  so the leeway stays small.
- **The protected header's `tenant` is checked against the expected tenant** (ADR-0089). The
  caller says which tenant it serves; a token for another is `wrong-tenant`. A header with no
  `tenant`, or an empty one, is `missing-claim`. The `tenant` a client returns is read from
  the header only once the signature verified, since the signature covers the header.
- **`enrichmentStatus: "degraded"` is returned as claims, never as an error.** It is
  portcullis's fail-open token when tower is unreachable: the identity is real, and
  `accountId`, `organizationMemberships`, `roles`, `permissions`, and `usage` are empty,
  never fabricated. The caller decides what a degraded identity may do.
- **`roles` and `permissions` stay apart.** `roles` is an open vocabulary each application
  owns; `permissions` is the closed vocabulary authstar owns (ADR-0069). A client never merges
  them.
- **`sub` is the email.** There is no separate email claim. A client offers an accessor named
  for the email, such as `getEmail()` or `email()`, that returns `sub`.
- **A required claim missing is `missing-claim`.** The required claims are `sub`, `idp`,
  `identityHash`, `enrichmentStatus` (`ok` or `degraded`), and `exp`, with the header's
  `tenant`.
- **A token that cannot be parsed is `malformed`:** not three dot-separated segments, or a
  header or payload that is not base64url JSON.

## The claims a client returns

Every client returns the same claims, with portcullis's names in the token or the language's
own casing of them:

| Claim | Type | When the token omits it |
|-------|------|-------------------------|
| `sub` | string, the email | required |
| `idp` | string, such as `dex` or `api-key` | required |
| `identityHash` | string | required |
| `tenant` | string, from the verified header | required |
| `enrichmentStatus` | `ok` or `degraded` | required |
| `accountId` | string | absent |
| `organizationMemberships` | list of `{ organizationId, roles }` | empty list |
| `roles` | list of strings | empty list |
| `permissions` | list of strings | empty list |
| `usage` | any JSON value, tower's shape | absent |
| `isNewAccount` | boolean | absent |
| `apiKeyId` | string, only on a token minted from an API key (ADR-0101) | absent |
| `iat` | integer seconds since the epoch | required by portcullis, always set |
| `exp` | integer seconds since the epoch | required |

A claim portcullis adds is added here, to the generator's `CONTRACT_CLAIMS`, and to every
client; the generator stops on a payload claim this table does not name.

## Key sources

### The JWKS key source

For an upstream reached at a tenant's host: one fixed URL,
`https://<tenant-host>/.well-known/jwks.json` (ADR-0086, ADR-0087).

- **HTTPS only.** A URL that is not `https://` is refused when the source is made.
- **Cached up to 10 minutes.** A key is answered from the cache for 10 minutes after the
  fetch that brought it.
- **Fetched again on an unknown `kid`, with a 30-second cooldown.** A `kid` the cache lacks
  is fetched for once more before it is answered `unknown-kid`, so a key rotation needs no
  restart. Within 30 seconds of the last fetch it is answered from the cache, so forged
  `kid`s cannot make the source fetch on every request.
- **A failed fetch is `key-resolution-failed`**, never `unknown-kid`: the service could not
  read the keys, and the token may be fine. So is a JWKS document that does not parse.
- Each JWKS entry carries `x` and `y` and, beside them, `publicKeyPem` (ADR-0087), for a
  language whose crypto takes PEM rather than a JWK's point.

### The per-tenant key source

For a service reached at its own address, serving every tenant, such as tower, keep, or
herald (ADR-0089, ADR-0091):

- It reads the token's unverified header `tenant`, only to choose which tenant's keys to try,
  as `kid` chooses the key.
- **It guards the tenant value before it builds a URL.** A `tenant` that is not one DNS label,
  `^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$`, is refused as `missing-claim`, so a crafted header
  cannot steer the URL or the resolver.
- It asks the caller's domain resolver for the tenant's domain, once per tenant. A tenant the
  resolver does not know is `key-resolution-failed`.
- It fetches `https://authstar.<domain>/.well-known/jwks.json`, the tenant's reserved
  `authstar` host, through a JWKS key source cached per tenant, with the rules above.

## The middleware's answers

Each framework integration answers the same way:

| Request | Answer |
|---------|--------|
| No `Authorization: Bearer` token | 401, with `WWW-Authenticate: Bearer` |
| A token refused for any reason but `key-resolution-failed` | 401, with `WWW-Authenticate: Bearer` |
| The keys cannot be read, `key-resolution-failed` | 503 |
| A degraded token | reaches the handler, with its claims |
| A WebSocket upgrade request | verified as any other request: portcullis sends the token on the upgrade |

## Reason codes

One reason per refusal, spelt the same in every language:

| Reason | Meaning |
|--------|---------|
| `malformed` | Not three base64url segments, or a header or payload that is not JSON |
| `expired` | More than 5 seconds past `exp` |
| `signature-invalid` | The signature does not verify under the key its `kid` names |
| `unknown-kid` | No key in the tenant's key set has the token's `kid` |
| `wrong-algorithm` | The header's `alg` is not `ES256` |
| `wrong-tenant` | The header's `tenant` is not the tenant the caller expects |
| `missing-claim` | A required claim, or the header's `tenant`, is missing or of the wrong type |
| `key-resolution-failed` | The key set could not be read |

A client may keep a reason of its own beside these, such as one for a session-JWT check, but
never answers a case this contract covers with it.

## Reading the vectors

[`jwks.json`](jwks.json) is a JWKS as portcullis serves it, with two key generations of
tenant `acme`. Load it as the client's static key source.

[`vectors.json`](vectors.json) is an object whose `vectors` is a list. Each vector is an
object:

| Field | Type | Meaning |
|-------|------|---------|
| `name` | string | The case, such as `wrong-tenant`; name the test after it |
| `description` | string | What the case shows |
| `token` | string | The compact JWT to verify |
| `at` | integer | The time to verify at, in seconds since the Unix epoch. Verify at this time, never the clock: the tokens expired long ago by the clock |
| `tenant` | string | The tenant the caller expects |
| `claims` | object | Present when the token verifies: the claims the client returns |
| `reason` | string | Present when the token is refused: the reason code |

Each vector has exactly one of `claims` and `reason`, and each refused vector has exactly one
fault, so the order in which a client makes its checks does not change the reason.

`claims` holds every claim of the table above, with portcullis's camelCase names. A claim the
token omits is `null` when it is optional and `[]` when it is a list. To compare, convert the
client's claims to JSON with those names, an absent value as `null`, and compare the two
objects for equality, keys in any order. A client whose language casts names differently,
such as `identity_hash`, converts them back to portcullis's names first.

A test reads both files from this directory by a path relative to the client's own
directory, so a change here runs every client's tier.

## Making the vectors again

```sh
cd clients/rust
cargo run --example conformance             # write jwks.json and vectors.json
cargo run --example conformance -- --check  # exit 1 when they differ from what it mints
```

The generator's keys are fixed test keys made for the vectors, not secrets. ES256 signatures
are randomized, so the generator keeps a token the file already holds whenever its header and
payload are unchanged: run again, it writes the same bytes. Commit the two files it writes,
never a hand edit of them.
