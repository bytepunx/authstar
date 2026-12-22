# authstar-clients

Client SDKs for validating the JWTs [authstar](https://github.com/bytepunx/authstar)'s
`portcullis` reverse proxy issues, across languages and HTTP frameworks — mirrors
[signet-clients](https://github.com/bytepunx/signet-clients)' own one-repo-per-ecosystem,
one-top-level-directory-per-language layout.

What an application behind portcullis receives on each request, and what it must do
itself, such as on a WebSocket upgrade, is in the
[application developers guide](../docs/developers/index.md).

## What this validates

The contract every client keeps when it verifies the internal JWT, whatever its language,
is [`conformance/README.md`](conformance/README.md): the checks, the claims a client
returns, the key sources, the middleware's answers, and one reason code per refusal. Its
vectors, minted by portcullis's own `sign_internal`, are what every client's test tier
passes.

portcullis mints two distinct JWTs, both ES256, both carrying a `kid` (a stable
fingerprint of the signing key, for rotation) — see
`authstar/portcullis/crates/authstar-middleware/src/jwt/{session,internal}.rs` for the
authoritative source:

- **Session JWT** (`sub`, `idp`, `identityHash`, `iss`, `aud`, `iat`, `exp`) — the
  long-lived `jwt` cookie. Consumed mainly by portcullis itself.
- **Internal JWT** (`sub`, `idp`, `identityHash`, `enrichmentStatus`, `accountId?`,
  `organizationMemberships`, `roles`, `permissions`, `usage?`, `isNewAccount?`,
  `apiKeyId?`, `iat`,
  `exp` in the payload, plus a `tenant` field on the **protected header** alongside
  `alg`/`kid`/`typ` — ADR 0089) — a 60-second,
  upstream-facing `Authorization: Bearer` token portcullis mints fresh on every proxied
  request. Its own doc comment says it plainly: *"downstream services verify it
  independently against the tenant's public key, per ADR 0030's 'defense in depth'"* —
  this repo is that verification, so adopting services never have to hand-roll it. This
  is almost certainly the one your HTTP framework middleware needs.
  `enrichmentStatus: "degraded"` is a real, load-bearing case (portcullis's fail-open
  path when tower's `/enrich` is unreachable) — `roles`/`permissions`/`organizationMemberships`/`usage`
  are deliberately empty in that case, never fabricated. Handle it the same way, don't
  discard it as an error. `roles` is an open, app-owned vocabulary; `permissions` is a
  closed, authstar-owned vocabulary tower's own authorization is built on (ADR 0069) —
  the two are never merged. `organizationMemberships` (ADR 0100) is every organization
  the account currently belongs to, each with its own independent `roles` list — an
  account can belong to more than one at once, each conferring different standing.
  `apiKeyId?` (design/adrs/0101-api-keys.md) is present only when this token was
  minted from a verified API-key credential rather than a session — see `getEmail()`'s
  own doc comment for a caveat this implies about `sub` for an org-owned key.

Both JWTs are independently verifiable via a live JWKS endpoint: `GET
https://<tenant-host>/.well-known/jwks.json` (ADR 0086/0087), serving the tenant's
current internal-key public key as a standard JWK, plus a `publicKeyPem` member for
client libraries whose crypto API prefers PEM/DER over a JWK's raw EC point.

Which key-provider to use depends on how your service learns which tenant a request is
for:

- **`jwksKeyProvider(url)`** — a single, fixed JWKS URL. The right choice for portcullis
  itself, or any service reached at a tenant-branded host (`Host`-based tenant
  resolution, ADR 0002).
- **`perTenantJwksKeyProvider(resolveDomain)`** — for a service with no Host-based
  tenant signal at all (tower/keep/herald/web: one shared deployment serving every
  tenant, per ADR 0089). Reads the internal JWT's own `tenant` header field, resolves
  that tenant's own registered domain via `resolveDomain` (a `(tenantSlug) => string |
  undefined | Promise<string | undefined>` callback — tenants bring their own, unrelated
  domains, ADR 0091, so there's no fixed-formula `baseDomain` anymore, as of
  `@bytepunx/authstar-core@0.3.0`), then fetches `https://authstar.<tenant's own
  domain>/.well-known/jwks.json` (the tenant's reserved `authstar` application host),
  caching one `createRemoteJWKSet` per tenant for the life of the process. This is
  almost certainly what a non-portcullis backend service needs — see ADR 0091 for why
  trusting the unverified header this way is safe (the same principle `kid` selection
  already relies on) and the function's own doc comment for the SSRF guard on the tenant
  value before it's used to build a URL.
- **`staticKeyProvider(jwks)`** — a fixed, locally-held key set. For tests, or any
  deployment that prefers pinning keys over a runtime fetch.

Neither JWT has a distinct `email` claim — `sub` *is* the email, by design (see
`internal.rs`/`session.rs`'s own doc comments). Each core library exposes a `getEmail()`
helper rather than making every consumer rediscover that fact.

## Layout

```text
typescript/
  core/      @bytepunx/authstar-core    -- JWT parsing/verification, framework-agnostic
  fastify/   @bytepunx/authstar-fastify -- Fastify plugin, bundles core's source in
  express/   @bytepunx/authstar-express -- Express 4 and 5 middleware, bundles core's source in
  hono/      @bytepunx/authstar-hono    -- Hono 4 and 5 middleware, bundles core's source in
  koa/       @bytepunx/authstar-koa     -- Koa 2 and 3 middleware, bundles core's source in
  nestjs/    @bytepunx/authstar-nestjs  -- NestJS 11 and 12 guard and claims decorator, bundles core's source in
rust/        authstar-client            -- one crate: verification, JWKS fetch, per-tenant keys, axum and actix as features
go/          github.com/bytepunx/authstar/clients/go -- one module: verification, key sources, net/http, Gin, and Echo subpackages
elixir/      authstar_client            -- one Hex package: verification, supervised key sources, Plug and Phoenix as optional dependencies
python/      authstar-client            -- one PyPI package: verification, key sources, Starlette and FastAPI, Django, and Flask as extras
java/        io.github.bytepunx:authstar-client -- one Maven build: the core, a Jakarta Servlet filter, and a Spring Boot starter, released together
dotnet/      Authstar.Client            -- two NuGet packages from one solution at one version: the core, and Authstar.Client.AspNetCore
ruby/        authstar-client            -- one gem: verification, key sources, Rack middleware, and a Rails integration loaded only under Rails
conformance/ the contract and the vectors every client passes
```

No other language has a directory yet; [Adding a language](#adding-a-language) says how
one is added.

## Core, and how framework packages consume it

Each language gets a "core" implementation (parse, verify, typed claims, pluggable key
resolution) that framework-specific middleware wires in from **local source**, not a
separately-published, separately-versioned package dependency — the goal is avoiding
version-skew between core and N framework wrappers. The concrete mechanism is
ecosystem-appropriate, not identical across languages:

- **TypeScript**: an npm workspace (`core` beside `fastify`, `express`, `hono`, `koa`, and
  `nestjs` as sibling packages); each
  framework package's build (`tsup`) bundles core's compiled output directly into its
  own published `dist` — the published package has zero runtime dependency on a
  separately-published core. `core` is *also* published standalone, for non-HTTP
  consumers (workers, CLI tools) — framework packages just never depend on that
  published artifact themselves.
- **Go**: one module, `github.com/bytepunx/authstar/clients/go`, with each framework
  integration a subpackage, needs no bundling trick at all. See [Go](#go).
- **Rust**: one crate, `authstar-client`, with each framework integration a cargo feature
  rather than a crate of its own. It publishes to crates.io, so an upstream depends on it
  by version. See [Rust](#rust).
- **Elixir**: one Hex package, `authstar_client`, with Plug and Phoenix as optional
  dependencies: each integration module is compiled only when the application depends on
  its framework, so a non-web consumer pulls in neither. See [Elixir](#elixir).
- **Python**: one PyPI package, `authstar-client`, imported as `authstar_client`, with each
  framework integration an optional extra and a module of its own, so a non-web consumer
  installs no framework. See [Python](#python).
- **Java**: one Maven build at `java/` of three artifacts, `authstar-client`,
  `authstar-client-servlet`, and `authstar-client-spring-boot-starter`, under one parent POM
  and one version. Each framework artifact depends on the core at the build's own version, so
  a framework artifact always matches its core. See [Java](#java).
- **.NET**: one solution, two NuGet packages released together at one version:
  `Authstar.Client`, the core, and `Authstar.Client.AspNetCore`, the ASP.NET Core
  integration, which depends on the core at that same version. NuGet has no optional
  extras, and one package referencing ASP.NET Core would force its shared framework on
  every non-web consumer, so the integration is a package of its own. See [.NET](#net).
- **Ruby**: one gem, `authstar-client`, required as `authstar/client`. Its Rack middleware
  needs no gem of its own, and its Rails integration loads only when Rails is loaded, so a
  non-web consumer pulls in neither. See [Ruby](#ruby).

## Rust

`authstar-client`, at [`rust/`](rust/), verifies the internal JWT in a Rust upstream. It
is its own cargo workspace, edition 2021, and needs Rust 1.78 or later. It publishes to
crates.io; an upstream depends on it by version, turning on the features it uses:

```toml
[dependencies]
authstar-client = { version = "0.1", features = ["actix"] }
```

Depending by git or path instead is in the
[application developers guide](../docs/developers/index.md#rust-upstreams).

It treats the token as the TypeScript core does:

- ES256 only, the key chosen by `kid`, `exp` enforced with 5 seconds of leeway, and the
  protected header's `tenant` checked against the tenant the upstream serves (ADR 0089).
  Each refusal carries its own `ErrorReason`.
- `InternalClaims` is a typed struct with every claim above, `tenant` included.
  `enrichment_status` is `Ok` or `Degraded`: a degraded token verifies and returns its
  claims for the caller to handle. `roles` and `permissions` are separate fields.
  `email()` returns `sub`.

Key sources, each a `KeySource`:

- **`JwksKeys`** (the default `jwks` feature) — one fixed JWKS URL,
  `https://<tenant-host>/.well-known/jwks.json`, as `jwksKeyProvider` is for TypeScript:
  the right choice for an upstream reached at a tenant's host. It refuses a URL that is
  not `https://`, caches the keys for up to 10 minutes, and fetches once more on a `kid`
  it lacks, so a key rotation needs no restart; a 30-second cooldown stops forged `kid`s
  from fetching on every request. A failed fetch is `KeyResolutionFailed`, never
  `UnknownKid`.
- **`StaticKeys`** — keys the caller supplies, from a JWKS document: for tests, or to pin
  keys. With `default-features = false` the crate brings no HTTP client.

`verify_internal_jwt(token, &keys, expected_tenant)` verifies a token directly, and
`verify_internal_jwt_at(token, &keys, expected_tenant, now)` verifies it at a given
`SystemTime`, as the conformance vectors need.

A service shared by every tenant, such as tower or keep, has no one tenant to expect. It
verifies with `verify_internal_jwt_per_tenant(token, &keys)`, or
`verify_internal_jwt_per_tenant_at(token, &keys, now)`, and a `TenantKeySource`. These
check everything `verify_internal_jwt` checks but the tenant: the key comes from the key
set of the token's own `tenant` header, and the signature covers that header, so a token
that verifies is its tenant's own (ADR 0089, ADR 0091).

- **`PerTenantJwksKeys`** (the `jwks` feature) — the `TenantKeySource` that
  `perTenantJwksKeyProvider` is for TypeScript. `PerTenantJwksKeys::new(resolve)` takes
  an async resolver from tenant slug to the tenant's domain, returning
  `Result<Option<String>, BoxError>`. It refuses a `tenant` that is not a slug, one
  lower-case DNS label, as `MissingClaim`, before it asks the resolver or builds a URL.
  It then fetches `https://authstar.<domain>/.well-known/jwks.json` and keeps one
  `JwksKeys` per tenant for the life of the source, with its cache, refetch, and
  cooldown. A resolver that answers `None` or an error is `KeyResolutionFailed`, and is
  not kept, so a tenant created later is found. A domain that would not stay a plain
  host in that URL is `KeyResolutionFailed` too. `with_client` takes the
  `reqwest::Client` it fetches with, such as one that trusts a private CA.

```rust
use authstar_client::{verify_internal_jwt_per_tenant, BoxError, PerTenantJwksKeys};

let keys = PerTenantJwksKeys::new(|tenant: String| async move {
    // Look the tenant's domain up in tower, and cache it.
    Ok::<_, BoxError>(lookup_domain(&tenant).await)
});
let claims = verify_internal_jwt_per_tenant(&token, &keys).await?;
```

The `axum`
feature, off by default, adds `authstar_client::axum`: `InternalJwtLayer`, a plain
`tower::Layer` that works on any tower and `http` 1 server, and the `Claims` extractor.
The layer answers 401, with `WWW-Authenticate: Bearer`, when the `Authorization: Bearer`
token is missing or does not verify, and 503 when the key source cannot be read. It
verifies a WebSocket upgrade request as any other. A degraded token reaches the handler:

```rust
use authstar_client::axum::{Claims, InternalJwtLayer};
use authstar_client::{EnrichmentStatus, JwksKeys};
use axum::{routing::get, Router};

async fn me(Claims(claims): Claims) -> String {
    match claims.enrichment_status {
        EnrichmentStatus::Ok => format!("{} holds {:?}", claims.email(), claims.roles),
        EnrichmentStatus::Degraded => format!("{}: roles unavailable", claims.email()),
    }
}

#[tokio::main(flavor = "current_thread")]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let keys = JwksKeys::new("https://acme.example.com/.well-known/jwks.json")?;
    let app = Router::new()
        .route("/me", get(me))
        .layer(InternalJwtLayer::new(keys, "acme"));
    let listener = tokio::net::TcpListener::bind("0.0.0.0:8080").await?;
    axum::serve(listener, app).await?;
    Ok(())
}
```

This example is the doctest of `rust/src/axum.rs`, so `cargo test --all-features` compiles
it.

The `actix` feature, off by default, adds `authstar_client::actix` for actix-web 4:
`InternalJwt`, a middleware for `App::wrap` or `Scope::wrap`, and the `Claims` extractor.
`InternalJwt::new(keys, expected_tenant)` verifies for one tenant with a `KeySource`;
`InternalJwt::per_tenant(keys)` verifies for the token's own tenant with a
`TenantKeySource` such as `PerTenantJwksKeys`. It answers as the axum layer does, with an
empty body: 401, with `WWW-Authenticate: Bearer`, when the token is missing or does not
verify, and 503 when the key source cannot be read. The response's extensions hold the
`Rejection`, for an outer middleware to log. It verifies a WebSocket upgrade request as
any other, and a degraded token reaches the handler. `Claims` answers 401 on a route the
middleware does not cover:

```rust
use authstar_client::actix::{Claims, InternalJwt};
use authstar_client::{EnrichmentStatus, JwksKeys};
use actix_web::{web, App, HttpServer};

async fn me(Claims(claims): Claims) -> String {
    match claims.enrichment_status {
        EnrichmentStatus::Ok => format!("{} holds {:?}", claims.email(), claims.roles),
        EnrichmentStatus::Degraded => format!("{}: roles unavailable", claims.email()),
    }
}

#[actix_web::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let keys = JwksKeys::new("https://acme.example.com/.well-known/jwks.json")?;
    let jwt = InternalJwt::new(keys, "acme");
    HttpServer::new(move || {
        App::new()
            .wrap(jwt.clone())
            .route("/me", web::get().to(me))
    })
    .bind(("0.0.0.0", 8080))?
    .run()
    .await?;
    Ok(())
}
```

This example is the doctest of `rust/src/actix.rs`. The crate's tests verify tokens minted by portcullis's own `sign_internal`, so a claim
portcullis adds fails them until the crate carries it. `tests/conformance.rs` passes every
vector in [`conformance/`](conformance/), and fails when portcullis mints a claim no vector
carries. Run them with `scripts/test.sh clients/rust`. The generator that mints the
vectors is `rust/examples/conformance.rs`.

## TypeScript

`verifyInternalJwt(token, getKey, options)` in `@bytepunx/authstar-core` takes two options
beside `clockToleranceSeconds`: `expectedTenant`, the tenant the caller serves, which
refuses a token whose header `tenant` is missing (`missing-claim`) or another
(`wrong-tenant`) before any key is looked up; and `currentDate`, the time to verify at,
the clock by default. A token whose `alg` is not ES256 is `wrong-algorithm`. The Fastify
plugin takes `expectedTenantForRequest(request)` for the first, and answers each 401 with
`WWW-Authenticate: Bearer`. `core/src/conformance.test.ts` passes every vector in
[`conformance/`](conformance/).

### Framework packages

Each framework package verifies the `Authorization: Bearer` token on every request and
answers as [the middleware's answers](conformance/README.md#the-middlewares-answers) say:

- 401 with `WWW-Authenticate: Bearer` and `{ "error": "unauthorized", "reason": "<reason>" }`
  when the token is missing or refused.
- 503, with no challenge, when the keys cannot be read (`key-resolution-failed`).
- A degraded token reaches the handler with its claims.
- A WebSocket upgrade request is verified as any other request.

Each takes the same options: `getKeyForRequest(request)`, which returns the key provider;
`expectedTenantForRequest(request)`, the tenant the request must carry; `required`, true by
default, which when false lets a request without a valid token through with no claims set;
and `clockToleranceSeconds`, 5 by default. Each re-exports core's key providers,
`AuthstarJwtError`, `isAuthstarJwtError`, and its types.

| Package | Framework | Claims |
|---------|-----------|--------|
| `@bytepunx/authstar-fastify` | Fastify 5 | `request.authstar` |
| `@bytepunx/authstar-express` | Express 4 and 5 | `req.authstar`, or `getAuthstarClaims(req)` |
| `@bytepunx/authstar-hono` | Hono 4 and 5, on Node | `c.get('authstar')`, or `getAuthstarClaims(c)` |
| `@bytepunx/authstar-koa` | Koa 2 and 3 | `ctx.state.authstar`, or `getAuthstarClaims(ctx)` |
| `@bytepunx/authstar-nestjs` | NestJS 11 and 12, on its Express and Fastify platforms | `@AuthstarClaims()`, or `request.authstar` |

The Express, Hono, and Koa packages are tested on both majors. The NestJS package is tested
on Nest 12; its built package was checked once by hand on Nest 11.

Import the key providers and `AuthstarJwtError` from the framework package or from
`@bytepunx/authstar-core`: either works. Each framework package bundles its own copy of
core, so the published core's `AuthstarJwtError` is another class. Core recognises an
`AuthstarJwtError` from any copy with `isAuthstarJwtError`, by a brand every copy sets or,
for core 2.1.0 and earlier, by its name and a known `reason`, and `instanceof
AuthstarJwtError` asks the same. So a custom key provider that throws
`AuthstarJwtError('key-resolution-failed')` from either package is answered 503.

Fastify:

```ts
import Fastify from 'fastify'
import { authstarFastifyPlugin, jwksKeyProvider } from '@bytepunx/authstar-fastify'

const getKey = jwksKeyProvider('https://acme.example.com/.well-known/jwks.json')
const app = Fastify()
await app.register(authstarFastifyPlugin, {
  getKeyForRequest: () => getKey,
  expectedTenantForRequest: () => 'acme',
})
app.get('/me', async (request) => request.authstar)
```

Express:

```ts
import express from 'express'
import { authstarExpress, jwksKeyProvider } from '@bytepunx/authstar-express'

const getKey = jwksKeyProvider('https://acme.example.com/.well-known/jwks.json')
const app = express()
app.use(authstarExpress({ getKeyForRequest: () => getKey, expectedTenantForRequest: () => 'acme' }))
app.get('/me', (req, res) => {
  res.json(req.authstar)
})
```

Hono:

```ts
import { Hono } from 'hono'
import { authstarHono, jwksKeyProvider, type AuthstarEnv } from '@bytepunx/authstar-hono'

const getKey = jwksKeyProvider('https://acme.example.com/.well-known/jwks.json')
const app = new Hono<AuthstarEnv>()
app.use(authstarHono({ getKeyForRequest: () => getKey, expectedTenantForRequest: () => 'acme' }))
app.get('/me', (c) => c.json(c.get('authstar')))
```

Koa:

```ts
import Koa from 'koa'
import { authstarKoa, jwksKeyProvider, type AuthstarState } from '@bytepunx/authstar-koa'

const getKey = jwksKeyProvider('https://acme.example.com/.well-known/jwks.json')
const app = new Koa<AuthstarState>()
app.use(authstarKoa({ getKeyForRequest: () => getKey, expectedTenantForRequest: () => 'acme' }))
app.use((ctx) => {
  ctx.body = ctx.state.authstar
})
```

NestJS: `AuthstarModule.forRoot` is global and provides `AuthstarGuard`. Apply the guard to a
controller or route with `@UseGuards(AuthstarGuard)`, or to every route with
`{ provide: APP_GUARD, useExisting: AuthstarGuard }`. The guard covers HTTP routes and
WebSocket upgrade requests that reach them; it does not cover Nest gateways, which run on
Nest's WebSocket adapter.

```ts
import { Controller, Get, Module, UseGuards } from '@nestjs/common'
import {
  AuthstarClaims,
  AuthstarGuard,
  AuthstarModule,
  jwksKeyProvider,
  type InternalClaims,
} from '@bytepunx/authstar-nestjs'

const getKey = jwksKeyProvider('https://acme.example.com/.well-known/jwks.json')

@Controller()
@UseGuards(AuthstarGuard)
class MeController {
  @Get('me')
  me(@AuthstarClaims() claims: InternalClaims) {
    return claims
  }
}

@Module({
  imports: [AuthstarModule.forRoot({ getKeyForRequest: () => getKey, expectedTenantForRequest: () => 'acme' })],
  controllers: [MeController],
})
export class AppModule {}
```

A service shared by every tenant passes the same `perTenantJwksKeyProvider(resolveDomain)`
instance from `getKeyForRequest` instead: it picks the tenant from the token's own header
(ADR 0089) and asks `resolveDomain` for that tenant's domain.

### HTTPS

`jwksKeyProvider` refuses a URL that is not `https://` when it is made, throwing
`AuthstarJwtError` with reason `key-resolution-failed`, as the contract's "HTTPS only" rule
asks. It has no option to allow `http://`; a test passes its keys to `staticKeyProvider`
instead. This is new in `@bytepunx/authstar-core` 3.0.0.

## Go

The module `github.com/bytepunx/authstar/clients/go`, at [`go/`](go/), verifies the
internal JWT in a Go upstream. It needs Go 1.26 or later. Its core, package `authstar`,
uses the standard library alone; each framework integration is a subpackage, so an
upstream downloads Gin or Echo only when it imports their package. How an upstream adds it
is in the [application developers guide](../docs/developers/index.md#go-upstreams):

```sh
go get github.com/bytepunx/authstar/clients/go@latest
```

It treats the token as the contract says:

- ES256 only, the key chosen by `kid`, `exp` enforced with 5 seconds of leeway, and the
  protected header's `tenant` checked against the tenant the upstream serves (ADR 0089).
  A refusal is an `*authstar.Error` whose `Reason` is the contract's reason code;
  `authstar.ReasonOf(err)` reads it.
- `authstar.Claims` is a typed struct with every claim above, `Tenant` included.
  `EnrichmentStatus` is `EnrichmentOK` or `EnrichmentDegraded`: a degraded token verifies
  and returns its claims for the caller to handle. `Roles` and `Permissions` are separate
  fields. `Email()` returns `sub`.

Key sources, each an `authstar.KeySource`:

- **`NewJWKSKeys(url)`**: one fixed JWKS URL, `https://<tenant-host>/.well-known/jwks.json`,
  for an upstream reached at a tenant's host. It refuses a URL that is not `https://`,
  caches the keys for up to 10 minutes, and fetches once more on a `kid` it lacks, so a key
  rotation needs no restart; a 30-second cooldown stops forged `kid`s from fetching on every
  request. A failed fetch is `key-resolution-failed`, never `unknown-kid`.
- **`NewPerTenantKeys(resolver)`**: for a service that serves every tenant at its own
  address, such as tower, keep, or herald. It checks the header's `tenant` as one DNS label,
  asks the caller's `DomainResolver` for the tenant's domain once, and fetches
  `https://authstar.<domain>/.well-known/jwks.json` through a JWKS source of its own per
  tenant. Verify with it through `authstar.VerifyPerTenant`, or give the middleware
  `authstarhttp.WithAnyTenant()`: each token is then checked against its own tenant's keys,
  and `claims.Tenant` names the tenant.
- **`StaticKeysFromJWKS(document)`** or **`NewStaticKeys(keys...)`**: keys the caller
  supplies, for tests, or to pin keys.

`authstar.VerifyInternalJWT(ctx, token, keys, expectedTenant)` verifies a token directly;
`authstar.WithTime(t)` verifies it at a given time, as the conformance vectors need.

Each middleware reads the `Authorization: Bearer` token and answers alike: 401, with
`WWW-Authenticate: Bearer`, when the token is missing or does not verify, with
`error="invalid_token"` on a refused token; 503 when the key source cannot be read. The body
is JSON naming the reason code, never more. It verifies a WebSocket upgrade request as any
other. A degraded token reaches the handler, which decides what it may do.

**net/http**, package `authstarhttp`: `Middleware(keys, tenant)` wraps any `http.Handler`,
so it fits `http.ServeMux` and any router built on `http.Handler`, such as chi or
gorilla/mux. `ClaimsFrom(r.Context())` hands the claims to the handler:

```go
keys, err := authstar.NewJWKSKeys("https://acme.example.com/.well-known/jwks.json")
if err != nil {
    log.Fatal(err)
}
mux := http.NewServeMux()
mux.HandleFunc("GET /me", func(w http.ResponseWriter, r *http.Request) {
    claims, _ := authstarhttp.ClaimsFrom(r.Context())
    if claims.EnrichmentStatus == authstar.EnrichmentDegraded {
        fmt.Fprintf(w, "%s: roles unavailable\n", claims.Email())
        return
    }
    fmt.Fprintf(w, "%s holds %v\n", claims.Email(), claims.Roles)
})
log.Fatal(http.ListenAndServe(":8080", authstarhttp.Middleware(keys, "acme")(mux)))
```

**Gin**, package `authstargin`: `Middleware(keys, tenant)` is a `gin.HandlerFunc`, and
`ClaimsFrom(c)` reads the claims:

```go
r := gin.New()
r.Use(authstargin.Middleware(keys, "acme"))
r.GET("/me", func(c *gin.Context) {
    claims, _ := authstargin.ClaimsFrom(c)
    c.JSON(http.StatusOK, gin.H{"email": claims.Email(), "status": claims.EnrichmentStatus})
})
log.Fatal(r.Run(":8080"))
```

**Echo** v5, package `authstarecho`: `Middleware(keys, tenant)` is an
`echo.MiddlewareFunc`. It writes the answer itself rather than returning an
`echo.HTTPError`, so the app's error handler cannot change it. An app on Echo v4 cannot use
it.

```go
e := echo.New()
e.Use(authstarecho.Middleware(keys, "acme"))
e.GET("/me", func(c *echo.Context) error {
    claims, _ := authstarecho.ClaimsFrom(c)
    return c.JSON(http.StatusOK, map[string]any{"email": claims.Email(), "status": claims.EnrichmentStatus})
})
log.Fatal(e.Start(":8080"))
```

The Gin and Echo middleware also put the claims on the request's context, so
`authstarhttp.ClaimsFrom(r.Context())` works under them too. These examples are
`go/example_test.go`, so the tier compiles them. `go/conformance_test.go` passes every
vector in [`conformance/`](conformance/). Run the tests with `scripts/test.sh clients/go`,
which runs gofmt, `go vet`, and `go test -race` in a pinned Go image, so it needs Docker
and no Go on the host.

## Elixir

The Hex package `authstar_client`, at [`elixir/`](elixir/), verifies the internal JWT in an
Elixir upstream. It needs Elixir 1.15 or later on OTP 25 or later. Its core, `AuthstarClient`,
uses OTP's `:crypto` and `:public_key` for ES256 and `jason` for JSON. `AuthstarClient.Plug`
and `AuthstarClient.Phoenix` are compiled only when the application depends on `plug` or
`phoenix`. How an upstream adds it is in the
[application developers guide](../docs/developers/index.md#elixir-upstreams):

```elixir
def deps do
  [{:authstar_client, "~> 0.1"}]
end
```

It treats the token as the contract says:

- ES256 only, the key chosen by `kid`, `exp` enforced with 5 seconds of leeway, and the
  protected header's `tenant` checked against the tenant the upstream serves (ADR 0089).
  A refusal is `{:error, %AuthstarClient.Error{}}`, whose `reason` is the contract's reason
  code as an atom, such as `:signature_invalid`. `AuthstarClient.Error.code/1` gives the
  contract's spelling, `"signature-invalid"`, and `AuthstarClient.Error.http_status/1` the
  status, 401, or 503 for `:key_resolution_failed`.
- `%AuthstarClient.Claims{}` is a typed struct with every claim above, `tenant` included.
  `enrichment_status` is `:ok` or `:degraded`: a degraded token verifies and returns its
  claims for the caller to handle. `roles` and `permissions` are separate fields.
  `AuthstarClient.Claims.email/1` returns `sub`.

Key sources, each implementing `AuthstarClient.KeySource`:

- **`AuthstarClient.JwksKeys`**: one fixed JWKS URL,
  `https://<tenant-host>/.well-known/jwks.json`, for an upstream reached at a tenant's
  host. It refuses a URL that is not `https://` when it starts, caches the keys for up to
  10 minutes, and fetches once more on a `kid` it lacks, so a key rotation needs no restart;
  a 30-second cooldown stops forged `kid`s from fetching on every request. A failed fetch is
  `:key_resolution_failed`, never `:unknown_kid`.
- **`AuthstarClient.PerTenantKeys`**: for a service that serves every tenant at its own
  address, such as tower, keep, or herald. It checks the header's `tenant` as one DNS label,
  asks the caller's `:resolver` for the tenant's domain once, and fetches
  `https://authstar.<domain>/.well-known/jwks.json` with a cache per tenant under the same
  rules. Give the plug `any_tenant: true` with it: each token is then checked against its
  own tenant's keys, and `claims.tenant` names the tenant.
- **`AuthstarClient.StaticKeys`**: keys the caller supplies, from a JWKS document with
  `from_jwks/1`, for tests, or to pin keys.

The two fetching sources are processes the application puts under its own supervision
tree. Every caller reads one shared ETS cache without waiting on the process; only a miss
reaches it, and concurrent misses share one fetch. They fetch with OTP's `:httpc`, verifying
the peer against the system's CA certificates.

`AuthstarClient.verify_internal_jwt(token, keys, tenant, opts)` verifies a token directly;
`at:` verifies it at a given time, as the conformance vectors need.

**Plug**: `AuthstarClient.Plug` reads the `Authorization: Bearer` token and answers as the
Go middleware does: 401, with `WWW-Authenticate: Bearer`, when the token is missing or does
not verify, with `error="invalid_token"` on a refused token; 503 when the key source cannot
be read. The body is JSON naming the reason code, never more. It verifies a WebSocket
upgrade request as any other. A degraded token passes on, with its claims assigned to
`conn.assigns.authstar_claims` (`:assign` names another):

```elixir
# application.ex
children = [
  {AuthstarClient.JwksKeys,
   name: MyApp.AuthstarKeys, url: "https://acme.example.com/.well-known/jwks.json"},
  {Bandit, plug: MyApp.Router, port: 8080}
]

# router.ex
defmodule MyApp.Router do
  use Plug.Router

  plug AuthstarClient.Plug,
    keys: AuthstarClient.JwksKeys.source(MyApp.AuthstarKeys),
    tenant: "acme"

  plug :match
  plug :dispatch

  get "/me" do
    claims = conn.assigns.authstar_claims

    email = AuthstarClient.Claims.email(claims)

    if AuthstarClient.Claims.degraded?(claims) do
      send_resp(conn, 200, "#{email}: roles unavailable")
    else
      send_resp(conn, 200, "#{email} holds #{Enum.join(claims.roles, ", ")}")
    end
  end
end
```

`keys:` also takes `{module, function, args}`, called on each request, for a source read
from runtime configuration.

**Phoenix**: `AuthstarClient.Phoenix` reads the plug's options from the endpoint's config
under `:authstar`, and gives the router `authenticate/2`, which answers as the plug does, and
`require_role/2` and `require_permission/2`. Those two answer 403 when the claims lack the
role or permission, so a degraded token, whose lists are empty, is refused by them, and 401
when `authenticate/2` did not run before them:

```elixir
# config/config.exs
config :my_app, MyAppWeb.Endpoint,
  authstar: [keys: %AuthstarClient.JwksKeys{name: MyApp.AuthstarKeys}, tenant: "acme"]

# router.ex
import AuthstarClient.Phoenix

pipeline :authstar do
  plug :authenticate
end

pipeline :admin do
  plug :require_role, "admin"
end

scope "/admin", MyAppWeb do
  pipe_through [:authstar, :admin]
  get "/", AdminController, :index
end
```

A Channels or LiveView socket needs one more step. Phoenix gives a socket's `connect/3` no
`authorization` header, only `x-*`, `sec-websocket-*`, `user-agent`, and trace context
ones, and it dispatches a socket before any plug the endpoint declares. So
`AuthstarClient.Phoenix.SocketAuth` runs from the endpoint's own `call/2`, before the
dispatch: it verifies the upgrade request of the socket paths it names, refuses it as the
plug does, and hands the token on as the socket's `:auth_token` connect info.
`verify_socket/3` verifies it again in `connect/3` and assigns the claims on the socket:

```elixir
# endpoint.ex
socket "/socket", MyAppWeb.UserSocket, auth_token: true, websocket: true, longpoll: false

def call(conn, opts) do
  conn
  |> AuthstarClient.Phoenix.SocketAuth.call(
    AuthstarClient.Phoenix.SocketAuth.init(paths: ["/socket"])
  )
  |> case do
    %Plug.Conn{halted: true} = conn -> conn
    conn -> super(conn, opts)
  end
end

# user_socket.ex
def connect(_params, socket, connect_info) do
  AuthstarClient.Phoenix.verify_socket(socket, connect_info)
end
```

A LiveView socket is covered the same way, with `verify_connect_info/2` in `mount/3` once
connected; its first render over HTTP goes through the router's `authenticate/2`. What is
not covered:

- a socket without `SocketAuth` in front of it: its `connect/3` sees no token portcullis
  sent
- a change in Phoenix's internals: `SocketAuth` hands the token on through
  `conn.private[:phoenix_transport_auth_token]`, the key Phoenix reads `:auth_token` from,
  which is not public API (checked against Phoenix 1.8)

The module docs of `AuthstarClient.Phoenix` give the details.
`elixir/test/authstar_client/conformance_test.exs` passes every vector in [`conformance/`](conformance/). Run the tests with
`scripts/test.sh clients/elixir`, which runs `mix format --check-formatted`,
`mix compile --warnings-as-errors`, and `mix test` in a pinned Elixir image, so it needs
Docker and no Elixir on the host.

## Python

The PyPI package `authstar-client`, imported as `authstar_client`, at [`python/`](python/),
verifies the internal JWT in a Python upstream. It needs Python 3.11 or later. Its core needs
no web framework; each integration is an extra, so an upstream installs only the framework it
runs. How an upstream adds it is in the
[application developers guide](../docs/developers/index.md#python-upstreams):

```sh
pip install "authstar-client[fastapi]"   # or [starlette], [django], [flask]
```

It treats the token as the contract says:

- ES256 only, the key chosen by `kid`, `exp` enforced with 5 seconds of leeway, and the
  protected header's `tenant` checked against the tenant the upstream serves (ADR 0089).
  A refusal raises `AuthstarJwtError`, whose `reason` is a `Reason`, a string enum spelt as
  the contract spells it, such as `Reason.SIGNATURE_INVALID == "signature-invalid"`, and whose
  `status` is the HTTP status it answers, 401, or 503 for `key-resolution-failed`.
- `Claims` is a frozen dataclass with every claim above in snake case, `tenant` included, and
  the package ships `py.typed`. `enrichment_status` is `EnrichmentStatus.OK` or
  `EnrichmentStatus.DEGRADED`: a degraded token verifies and returns its claims for the
  caller to handle. `roles` and `permissions` are separate tuples. `email` returns `sub`.

Key sources, each a `KeySource` with a synchronous `get_key` and an asynchronous
`get_key_async`, so Django and Flask verify on the first and Starlette on the second without
blocking its event loop:

- **`JwksKeys(url)`**: one fixed JWKS URL, `https://<tenant-host>/.well-known/jwks.json`, for
  an upstream reached at a tenant's host. It refuses a URL that is not `https://` with a
  `ValueError` when it is made, caches the keys for up to 10 minutes, and fetches once more on
  a `kid` it lacks, so a key rotation needs no restart; a 30-second cooldown stops forged
  `kid`s from fetching on every request. A failed fetch is `key-resolution-failed`, never
  `unknown-kid`. It fetches with httpx; `ssl_context`, or the `client` and `async_client` it
  is given, set how it trusts the host, such as a private CA.
- **`PerTenantJwksKeys(resolver)`**: for a service that serves every tenant at its own
  address, such as tower, keep, or herald. It checks the header's `tenant` as one DNS label,
  asks `resolver` for the tenant's domain once, and fetches
  `https://authstar.<domain>/.well-known/jwks.json` through a `JwksKeys` of its own per
  tenant. A tenant the resolver answers `None` for is `key-resolution-failed`, and is asked
  about again next time. `async_resolver` serves the asynchronous path; without it the
  resolver runs in a worker thread there. Verify with it and `ANY_TENANT` as the expected
  tenant: each token is then checked against its own tenant's keys, and `claims.tenant` names
  the tenant.
- **`StaticKeys.from_jwks(document)`**: keys the caller supplies, for tests, or to pin keys.

`verify_internal_jwt(token, keys, expected_tenant)` verifies a token from synchronous code and
`verify_internal_jwt_async` from asynchronous code; `now=` verifies at a given time, as the
conformance vectors need:

```python
from authstar_client import ANY_TENANT, AuthstarJwtError, Claims, JwksKeys, PerTenantJwksKeys, verify_internal_jwt

keys = JwksKeys("https://acme.example.com/.well-known/jwks.json")


def claims_of(token: str) -> Claims | None:
    try:
        return verify_internal_jwt(token, keys, "acme")
    except AuthstarJwtError as err:
        print(f"refused: {err.reason}, answer {err.status}")
        return None


# A service shared by every tenant: look each tenant's domain up, in tower for instance.
DOMAINS = {"acme": "acme.example.com"}
tenant_keys = PerTenantJwksKeys(DOMAINS.get)


def any_tenant_claims_of(token: str) -> Claims:
    return verify_internal_jwt(token, tenant_keys, ANY_TENANT)
```

Each integration reads the `Authorization: Bearer` token and answers as
[the middleware's answers](conformance/README.md#the-middlewares-answers) say: 401, with
`WWW-Authenticate: Bearer` and the body `Unauthorized`, when the token is missing or refused;
503, with the body `Service Unavailable` and no challenge, when the keys cannot be read. The
body names no reason. A degraded token reaches the handler, which decides what it may do.
Each takes the key source, the tenant (or `ANY_TENANT`), and paths to leave unverified, such
as `/_health`.

| Extra | Integration | Claims |
|-------|-------------|--------|
| `starlette`, `fastapi` | `authstar_client.starlette.AuthstarMiddleware`, pure ASGI, for Starlette, FastAPI, and every Starlette-based framework | `request.state.authstar`, `websocket.state.authstar`, or the FastAPI dependency `authstar_claims` |
| `django` | `authstar_client.django.AuthstarMiddleware`, configured by the `AUTHSTAR` setting | `request.authstar`, or `authstar_client.django.authstar_claims(request)` |
| `flask` | `authstar_client.flask.Authstar`, an extension with `init_app`, and the `require_authstar` decorator | `flask.g.authstar`, or `authstar_client.flask.authstar_claims()` |

**FastAPI and Starlette**: the middleware verifies every HTTP request and WebSocket upgrade
with the asynchronous key path. A refused upgrade is answered 401 or 503 before it is
accepted where the server supports the WebSocket denial response, and otherwise closed with
1008, or 1013 when the keys cannot be read. `authstar_claims` reads what the middleware
verified and answers 401 on a route it did not cover:

```python
from fastapi import Depends, FastAPI

from authstar_client import Claims, EnrichmentStatus, JwksKeys
from authstar_client.starlette import AuthstarMiddleware, authstar_claims

app = FastAPI()
app.add_middleware(
    AuthstarMiddleware,
    keys=JwksKeys("https://acme.example.com/.well-known/jwks.json"),
    tenant="acme",
    exempt_paths=["/_health"],
)


@app.get("/me")
def me(claims: Claims = Depends(authstar_claims)) -> dict[str, object]:
    if claims.enrichment_status is EnrichmentStatus.DEGRADED:
        return {"email": claims.email, "roles": None}
    return {"email": claims.email, "roles": list(claims.roles)}


@app.get("/_health")
def health() -> dict[str, str]:
    return {"status": "ok"}
```

Starlette alone, with a WebSocket route:

```python
from starlette.applications import Starlette
from starlette.middleware import Middleware
from starlette.requests import Request
from starlette.responses import PlainTextResponse
from starlette.routing import Route, WebSocketRoute
from starlette.websockets import WebSocket

from authstar_client import JwksKeys
from authstar_client.starlette import AuthstarMiddleware


async def me(request: Request) -> PlainTextResponse:
    return PlainTextResponse(request.state.authstar.email)


async def feed(websocket: WebSocket) -> None:
    await websocket.accept()
    await websocket.send_text(f"hello {websocket.state.authstar.email}")
    await websocket.close()


keys = JwksKeys("https://acme.example.com/.well-known/jwks.json")
app = Starlette(
    routes=[Route("/me", me), WebSocketRoute("/feed", feed)],
    middleware=[Middleware(AuthstarMiddleware, keys=keys, tenant="acme")],
)
```

**Django**: the middleware reads `AUTHSTAR` once, when Django builds it, so the key source's
cache lasts across requests; `KEYS` also takes a key source's dotted path. It verifies with
the synchronous key path under WSGI and the asynchronous one under ASGI with async
middleware, so it serves sync and async views alike. Django serves no WebSocket of its own,
and Channels is not covered:

```python
# settings.py
from authstar_client import JwksKeys

MIDDLEWARE = [
    # ... your other middleware
    "authstar_client.django.AuthstarMiddleware",
]
AUTHSTAR = {
    "KEYS": JwksKeys("https://acme.example.com/.well-known/jwks.json"),
    "TENANT": "acme",
    "EXEMPT_PATHS": ["/_health"],
}

# views.py
from django.http import HttpRequest, JsonResponse

from authstar_client.django import authstar_claims


def me(request: HttpRequest) -> JsonResponse:
    claims = authstar_claims(request)
    return JsonResponse({"email": claims.email, "degraded": claims.degraded})
```

**Flask**: the extension verifies every request before its view with the synchronous key
path. With `protect_all=False` it verifies only the views decorated with `require_authstar`.
Async views run in a worker thread and need Flask's own `flask[async]`. Flask serves no
WebSocket of its own:

```python
from flask import Flask

from authstar_client import JwksKeys
from authstar_client.flask import Authstar, authstar_claims, require_authstar

authstar = Authstar(
    keys=JwksKeys("https://acme.example.com/.well-known/jwks.json"),
    tenant="acme",
    protect_all=False,
)


def create_app() -> Flask:
    app = Flask(__name__)
    authstar.init_app(app)

    @app.get("/me")
    @require_authstar
    def me() -> dict[str, object]:
        claims = authstar_claims()
        return {"email": claims.email, "roles": list(claims.roles)}

    @app.get("/")
    def index() -> str:
        return "open to anyone portcullis lets through"

    return app
```

`python/tests/test_examples.py` runs each example in this section against the package, so the
tier fails when one drifts. `python/tests/test_conformance.py` passes every vector in
[`conformance/`](conformance/), from synchronous and asynchronous code. Run the tests with
`scripts/test.sh clients/python`, which runs pytest, `mypy --strict`, and ruff in a pinned uv
and Python image, so it needs Docker and no Python on the host.

## Java

The Maven build at [`java/`](java/) verifies the internal JWT in a Java upstream. It needs
Java 17 or later. It is three artifacts under group `io.github.bytepunx`, released together at
one version:

- **`authstar-client`**, the core, package `io.github.bytepunx.authstar.client`: the verifier,
  the claims, and the key sources, with Nimbus JOSE + JWT for the ES256 check and its JSON and
  no framework.
- **`authstar-client-servlet`**, package `...client.servlet`: a Jakarta Servlet 6 filter, for
  Tomcat 10.1 and later, Jetty 12, Undertow, Jakarta EE 10, and Spring MVC.
- **`authstar-client-spring-boot-starter`**, package `...client.spring`: Spring Boot 4
  auto-configuration of a Spring Security filter chain.

How an upstream adds it is in the
[application developers guide](../docs/developers/index.md#java-upstreams):

```xml
<dependency>
  <groupId>io.github.bytepunx</groupId>
  <artifactId>authstar-client-spring-boot-starter</artifactId>
  <version>0.1.0</version>
</dependency>
```

It treats the token as the contract says:

- ES256 only, the key chosen by `kid`, `exp` enforced with 5 seconds of leeway, and the
  protected header's `tenant` checked against the tenant the upstream serves (ADR 0089).
  `InternalJwtVerifier.verify(token)` refuses with the checked `AuthstarJwtException`, whose
  `reason()` is an `ErrorReason`: `reason().code()` is the contract's spelling, such as
  `"signature-invalid"`, and `httpStatus()` is 401, or 503 for `KEY_RESOLUTION_FAILED`.
- `InternalClaims` is immutable, with every claim above, `tenant()` included.
  `enrichmentStatus()` is the enum `EnrichmentStatus.OK` or `DEGRADED`: a degraded token
  verifies and returns its claims for the caller to handle, and `isDegraded()` says so.
  `roles()` and `permissions()` are separate unmodifiable lists. `email()` returns `sub`.
  Optional claims, such as `accountId()`, are `Optional`s.

A verifier is built once and serves every request:

```java
InternalJwtVerifier verifier =
    InternalJwtVerifier.builder(keys)
        .expectedTenant("acme") // or .anyTenant(), with the per-tenant source
        .build();
```

`.clock(Clock)` verifies at another time, as the conformance vectors need.

Key sources, each implementing `KeySource` and safe to share between threads:

- **`JwksKeySource`**: one fixed JWKS URL,
  `https://<tenant-host>/.well-known/jwks.json`, for an upstream reached at a tenant's
  host: `JwksKeySource.of(url)`. It refuses a URL that is not `https://` when it is made,
  caches the keys for up to 10 minutes, and fetches once more on a `kid` it lacks, so a key
  rotation needs no restart; a 30-second cooldown stops forged `kid`s from fetching on every
  request. One fetch runs at a time. A failed fetch is `KEY_RESOLUTION_FAILED`, never
  `UNKNOWN_KID`. It fetches with the JDK's `HttpClient`, verifying the peer against the JDK's
  trusted certificates, with a 10-second timeout (`builder(url).timeout(...)`).
- **`PerTenantJwksKeySource`**: for a service that serves every tenant at its own address,
  such as tower, keep, or herald. It checks the header's `tenant` as one DNS label, asks the
  caller's `DomainResolver` for the tenant's domain once, and fetches
  `https://authstar.<domain>/.well-known/jwks.json` with a cache per tenant under the same
  rules. Build the verifier with `.anyTenant()` with it: each token is then checked against
  its own tenant's keys, and `claims.tenant()` names the tenant. The resolver answers null for
  a tenant the service does not serve, and must, since each tenant it answers keeps a source.
- **`StaticKeySource`**: keys the caller supplies, from a JWKS document with
  `StaticKeySource.fromJwks(json)`, for tests, or to pin keys.

**Servlet filter**: `AuthstarFilter` reads the `Authorization: Bearer` token and answers as
the Go middleware does: 401, with `WWW-Authenticate: Bearer`, when the token is missing or
does not verify, with `error="invalid_token"` on a refused token; 503 when the key source
cannot be read. The body is JSON naming the reason code, never more. It verifies a WebSocket
upgrade request as any other. A degraded token passes on, with its claims set as the request
attribute `AuthstarFilter.CLAIMS_ATTRIBUTE`, which `AuthstarFilter.claims(request)` reads. The
filter takes the verifier in its constructor, so it is registered in code, not with
`@WebFilter`:

```java
@WebListener
public class AuthstarSetup implements ServletContextListener {
  @Override
  public void contextInitialized(ServletContextEvent event) {
    InternalJwtVerifier verifier =
        InternalJwtVerifier.builder(
                JwksKeySource.of("https://acme.example.com/.well-known/jwks.json"))
            .expectedTenant("acme")
            .build();
    event.getServletContext()
        .addFilter("authstar", new AuthstarFilter(verifier))
        .addMappingForUrlPatterns(null, false, "/*");
  }
}

@WebServlet("/me")
public class MeServlet extends HttpServlet {
  @Override
  protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
    InternalClaims claims = AuthstarFilter.claims(req).orElseThrow();
    if (claims.isDegraded()) {
      resp.getWriter().print(claims.email() + ": roles unavailable");
    } else {
      resp.getWriter().print(claims.email() + " holds " + String.join(", ", claims.roles()));
    }
  }
}
```

**Spring Boot starter**: on the classpath of a servlet web application with Spring Security,
it configures from `authstar.*` properties a stateless `SecurityFilterChain` in which every
request must be authenticated. Its `AuthstarAuthenticationFilter` puts an
`AuthstarAuthenticationToken` in the security context, whose principal is the
`InternalClaims` and whose authorities are each role as `ROLE_<role>` and each permission as
`PERMISSION_<permission>`, so the two stay apart. A request with no token is answered 401 with
`WWW-Authenticate: Bearer`, a refused token and an unreadable key source as the servlet filter
answers them, and a WebSocket upgrade request is verified as any other. A degraded token is
authenticated with no authorities, so a route that needs a role or a permission refuses it
with 403:

```properties
authstar.tenant=acme
authstar.jwks-url=https://acme.example.com/.well-known/jwks.json
```

```java
@RestController
class MeController {
  @GetMapping("/me")
  String me(@AuthenticationPrincipal InternalClaims claims) {
    return claims.isDegraded() ? claims.email() + ": roles unavailable" : claims.email();
  }

  @GetMapping("/billing")
  @PreAuthorize("hasAuthority('PERMISSION_billing:manage')")
  String billing() {
    return "ok";
  }
}
```

`@PreAuthorize` needs `@EnableMethodSecurity`; `hasRole('editor')` checks a role.

| Property | Default | Meaning |
|----------|---------|---------|
| `authstar.tenant` | none | The tenant tokens must be for |
| `authstar.any-tenant` | `false` | Accept a token of any tenant whose keys verify it |
| `authstar.jwks-url` | none | The fixed JWKS URL, for `JwksKeySource` |
| `authstar.jwks` | none | A JWKS document, for `StaticKeySource` |
| `authstar.jwks-timeout` | `10s` | The timeout of one JWKS fetch |
| `authstar.role-prefix` | `ROLE_` | The prefix of each role's authority |
| `authstar.permission-prefix` | `PERMISSION_` | The prefix of each permission's authority |

The keys come from exactly one of `authstar.jwks-url`, `authstar.jwks`, and a
`PerTenantJwksKeySource.DomainResolver` bean, which selects the per-tenant source and accepts
any tenant unless `authstar.tenant` is set. The application fails to start, naming what to
set, when none of them or more than one is given, or when, without the per-tenant source,
neither or both of `authstar.tenant` and `authstar.any-tenant` are set. Each bean backs off for the application's own: a `KeySource` or an
`InternalJwtVerifier` replaces the starter's, and a `SecurityFilterChain` of its own replaces
the starter's chain, to which it adds the filter itself:

```java
http.addFilterBefore(
    new AuthstarAuthenticationFilter(verifier, "ROLE_", "PERMISSION_"),
    AnonymousAuthenticationFilter.class);
```

The starter also registers an `AuthenticationManager` that refuses everything, so Spring
Boot makes no in-memory user and logs no generated password; it backs off for the
application's own manager, provider, or `UserDetailsService`.

`java/core/src/test/java/io/github/bytepunx/authstar/client/ConformanceTest.java` passes every
vector in [`conformance/`](conformance/). Run the tests with `scripts/test.sh clients/java`,
which runs `mvn verify` in a pinned Maven image, so it needs Docker and no JDK on the host.

## .NET

Two NuGet packages, at [`dotnet/`](dotnet/), verify the internal JWT in a .NET upstream.
They are built from one solution and released together at one version, so the integration
always matches its core:

- `Authstar.Client`: verification, the claims, and the key sources. It uses the base class
  library alone, so it adds no dependency ([tech stack](../design/tech/tech-stack.md)).
- `Authstar.Client.AspNetCore`: an authentication scheme and authorization policy helpers
  for ASP.NET Core, which serves MVC, minimal APIs, SignalR, and gRPC alike.

Both target .NET 10 and .NET 11. How an upstream adds them is in the
[application developers guide](../docs/developers/index.md#net-upstreams):

```sh
dotnet add package Authstar.Client.AspNetCore   # or Authstar.Client, for the core alone
```

It treats the token as the contract says:

- ES256 only, the key chosen by `kid`, `exp` enforced with 5 seconds of leeway, and the
  protected header's `tenant` checked against the tenant the upstream serves (ADR 0089).
  A refusal throws `AuthstarJwtException`, whose `Reason` is an `ErrorReason`, whose `Code`
  is the contract's reason code, such as `signature-invalid`, and whose `HttpStatus` is the
  status it answers, 401, or 503 for `key-resolution-failed`.
- `InternalClaims` is an immutable record with every claim above, `Tenant` included.
  `EnrichmentStatus` is `EnrichmentStatus.Ok` or `EnrichmentStatus.Degraded`, and
  `IsDegraded` says which: a degraded token verifies and returns its claims for the caller
  to handle. `Roles` and `Permissions` are separate read-only lists. `Email` returns `Sub`.

Key sources, each an `IKeySource`, asynchronous and safe for concurrent use:

- **`JwksKeySource(url)`**: one fixed JWKS URL, `https://<tenant-host>/.well-known/jwks.json`,
  for an upstream reached at a tenant's host. It refuses a URL that is not `https://` with an
  `ArgumentException` when it is made, caches the keys for up to 10 minutes, and fetches once
  more on a `kid` it lacks, so a key rotation needs no restart; a 30-second cooldown stops
  forged `kid`s from fetching on every request. A failed fetch is `key-resolution-failed`,
  never `unknown-kid`. Without an `HttpClient` of the caller's it fetches with one shared
  client, with a 10-second timeout and no redirects; give it one from `IHttpClientFactory`
  to set how it trusts the host, such as a private CA.
- **`PerTenantJwksKeySource(resolveDomain)`**: for a service that serves every tenant at its
  own address, such as tower, keep, or herald. It checks the header's `tenant` as one DNS
  label, asks `resolveDomain` for the tenant's domain once, and fetches
  `https://authstar.<domain>/.well-known/jwks.json` through a `JwksKeySource` of its own per
  tenant. A tenant the resolver answers `null` for is `key-resolution-failed`. The resolver
  must refuse every tenant the service does not serve: each tenant it answers gets a cache
  entry and its own fetches for the life of the source. Verify with it and `AnyTenant` set:
  each token is then checked against its own tenant's keys, and `claims.Tenant` names the
  tenant.
- **`StaticKeySource.FromJwks(document)`**: keys the caller supplies, for tests, or to pin
  keys.

`InternalJwtVerifier` verifies a token directly; its options' `TimeProvider` verifies it at a
given time, as the conformance vectors need. Make one and keep it, so its key cache outlives
each request:

```csharp
var verifier = new InternalJwtVerifier(new InternalJwtVerifierOptions
{
    KeySource = new JwksKeySource("https://acme.example.com/.well-known/jwks.json"),
    ExpectedTenant = "acme",
});
try
{
    InternalClaims claims = await verifier.VerifyAsync(token);
}
catch (AuthstarJwtException e)
{
    Console.WriteLine($"refused: {e.Code}, answer {e.HttpStatus}");
}
```

**ASP.NET Core.** `AddAuthstarAuthentication` adds authentication with the authstar scheme
as its default, in one call; `AddAuthstar` adds the scheme to an `AuthenticationBuilder`
beside others. Its options take exactly one of:

- `JwksUrl`, with `ExpectedTenant`, for an upstream reached at a tenant's host;
- `ResolveTenantDomain`, the per-tenant mode, which accepts any tenant its resolver answers
  unless `ExpectedTenant` pins one;
- `KeySource`, any `IKeySource`, with `ExpectedTenant` or `AnyTenant`.

The scheme reads the `Authorization: Bearer` token and answers as the contract says: 401,
with `WWW-Authenticate: Bearer`, when the token is missing or does not verify, adding
`error="invalid_token"` on a refused token; 503 when the key source cannot be read. It
verifies a WebSocket upgrade request as any other, so SignalR and gRPC connections that carry
portcullis's token are covered too. A degraded token authenticates, with no role or
permission claims, and reaches the handler, which decides what it may do.

The verified user is a `ClaimsPrincipal` whose name is the email. Roles and permissions are
claims of two distinct types, `AuthstarClaimTypes.Role` (`authstar:role`) and
`AuthstarClaimTypes.Permission` (`authstar:permission`), so a role never satisfies a
permission check nor the reverse. The identity's role claim type is `authstar:role`, so
`User.IsInRole` and `[Authorize(Roles = ...)]` read authstar roles and never permissions.
`HttpContext.GetAuthstarClaims()` hands the handler the typed `InternalClaims`.

`RequireAuthstarRole` and `RequireAuthstarPermission` require any one of the values they
name, on an endpoint or on a policy; `AddAuthstarRolePolicy` and
`AddAuthstarPermissionPolicy` name a policy for `[Authorize(Policy = ...)]`. A user without
the role or permission, a degraded one included, is answered 403:

```csharp
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddAuthstarAuthentication(options =>
{
    options.JwksUrl = "https://acme.example.com/.well-known/jwks.json";
    options.ExpectedTenant = "acme";
});
builder.Services.AddAuthorizationBuilder()
    .AddAuthstarPermissionPolicy("billing", "billing:manage");
builder.Services.AddControllers();

var app = builder.Build();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/me", (HttpContext context) =>
{
    var claims = context.GetAuthstarClaims()!;
    return claims.IsDegraded
        ? Results.Ok(new { claims.Email, roles = "unavailable" })
        : Results.Ok(new { claims.Email, claims.Roles, claims.Permissions });
}).RequireAuthorization();

app.MapGet("/reports", () => "editors only").RequireAuthstarRole("editor");
app.MapPost("/plans", () => Results.NoContent()).RequireAuthstarPermission("billing:manage");
app.MapControllers();

app.Run();

[ApiController]
[Route("billing")]
[Authorize(Policy = "billing")]
public sealed class BillingController : ControllerBase
{
    [HttpGet]
    public string Get() => $"{User.Identity!.Name} may manage billing";
}
```

A service shared by every tenant gives the resolver instead, here one that looks each
tenant's domain up, in tower for instance:

```csharp
builder.Services.AddAuthstarAuthentication(options =>
{
    options.ResolveTenantDomain = (tenant, ct) => directory.DomainOfAsync(tenant, ct);
});
```

`dotnet/tests/Authstar.Client.Tests/ConformanceTests.cs` passes every vector in
[`conformance/`](conformance/). The scheme's tests cover a valid, a degraded, an expired, a
wrong-tenant, and a missing token, and a WebSocket upgrade, on a test server. Run the tests
with `scripts/test.sh clients/dotnet`, which runs `dotnet format --verify-no-changes` and
`dotnet test` in a pinned .NET SDK image, so it needs Docker and no .NET on the host.

## Ruby

The gem `authstar-client`, required as `authstar/client`, at [`ruby/`](ruby/), verifies the
internal JWT in a Ruby upstream. It needs Ruby 3.3 or later, and nothing but Ruby's standard
library at run time: ES256 is OpenSSL's ECDSA, JSON is `json`, and the JWKS fetch is
`net/http`. `Authstar::Client::Rack` serves any Rack application, Rails, Sinatra, Hanami, and
Roda among them; `Authstar::Client::Railtie` loads only when Rails is loaded first, as
`Bundler.require` does in a Rails application. How an upstream adds it is in the
[application developers guide](../docs/developers/index.md#ruby-upstreams):

```ruby
# Gemfile
gem "authstar-client"
```

It treats the token as the contract says:

- ES256 only, the key chosen by `kid`, `exp` enforced with 5 seconds of leeway, and the
  protected header's `tenant` checked against the tenant the upstream serves (ADR 0089).
  A refusal raises `Authstar::Client::Error`, whose `reason` is the contract's reason code, a
  string such as `"signature-invalid"`, named by the constants in `Authstar::Client::Reason`,
  such as `Reason::SIGNATURE_INVALID`, and whose `http_status` is 401, or 503 for
  `key-resolution-failed`.
- `Authstar::Client::Claims` is a frozen `Data` with every claim above in snake case,
  `tenant` included; its lists and `usage` are frozen too. `enrichment_status` is `:ok` or
  `:degraded`, with `ok?` and `degraded?`: a degraded token verifies and returns its claims for
  the caller to handle. `roles` and `permissions` are separate arrays. `email` returns `sub`.

Key sources, each answering `key_for(kid:, tenant:)`, and each safe to share between threads,
as under Puma:

- **`JwksKeys.new(url)`**: one fixed JWKS URL, `https://<tenant-host>/.well-known/jwks.json`,
  for an upstream reached at a tenant's host. It refuses a URL that is not `https://` with an
  `ArgumentError` when it is made, caches the keys for up to 10 minutes, and fetches once more
  on a `kid` it lacks, so a key rotation needs no restart; a 30-second cooldown stops forged
  `kid`s from fetching on every request. A failed fetch is `key-resolution-failed`, never
  `unknown-kid`. Threads that miss together share one fetch, and a cached key is answered while
  a fetch runs. `cert_store:`, an `OpenSSL::X509::Store`, sets how it trusts the host, such as
  a private CA; `timeout:` bounds the connect and the read, 5 seconds by default.
- **`PerTenantKeys.new(resolver)`**: for a service that serves every tenant at its own
  address, such as tower, keep, or herald. It checks the header's `tenant` as one DNS label,
  asks `resolver`, a callable from tenant to domain, for the tenant's domain, and fetches
  `https://authstar.<domain>/.well-known/jwks.json` through a `JwksKeys` of its own per tenant.
  A tenant the resolver answers `nil` for, or raises on, is `key-resolution-failed`, and is
  asked about again next time. The resolver must refuse every tenant the service does not
  serve: each tenant it answers gets a cache row and its own fetches for the life of the
  source. Verify with it and `Authstar::Client::ANY_TENANT` as the expected tenant: each token
  is then checked against its own tenant's keys, and `claims.tenant` names the tenant.
- **`StaticKeys.from_jwks(document)`**: keys the caller supplies, from a JWKS document as a
  JSON string or a Hash, for tests, or to pin keys.

`Authstar::Client.verify_internal_jwt(token, keys:, expected_tenant:)` verifies a token;
`now:`, a `Time` or seconds since the epoch, verifies it at a given time, as the conformance
vectors need:

```ruby
require "authstar/client"

KEYS = Authstar::Client::JwksKeys.new("https://acme.example.com/.well-known/jwks.json")

def claims_of(token)
  Authstar::Client.verify_internal_jwt(token, keys: KEYS, expected_tenant: "acme")
rescue Authstar::Client::Error => e
  warn "refused: #{e.reason}, answer #{e.http_status}"
  nil
end

# A service shared by every tenant: look each tenant's domain up, in tower for instance.
DOMAINS = { "acme" => "acme.example.com" }.freeze
TENANT_KEYS = Authstar::Client::PerTenantKeys.new(->(tenant) { DOMAINS[tenant] })

def any_tenant_claims_of(token)
  Authstar::Client.verify_internal_jwt(token, keys: TENANT_KEYS, expected_tenant: Authstar::Client::ANY_TENANT)
end
```

**Rack**: `use Authstar::Client::Rack, keys:, tenant:` reads the `Authorization: Bearer` token
and answers as the Go middleware does: 401, with `WWW-Authenticate: Bearer`, when the token is
missing or does not verify, with `error="invalid_token"` on a refused token; 503 when the key
source cannot be read. The body is JSON naming the reason code, never more. It verifies a
WebSocket upgrade request as any other. A degraded token passes on, with its claims in the
Rack env under `"authstar.claims"` (`env_key:` names another), read with
`Authstar::Client::Rack.claims(env)`; a refused token's `Error` is in `env["authstar.error"]`,
for an outer middleware to log. `tenant:` takes a String, `ANY_TENANT`, or a callable given
the env; `exempt_paths:` lists paths passed on unverified, such as `/_health`:

```ruby
# config.ru
require "json"
require "authstar/client"

keys = Authstar::Client::JwksKeys.new("https://acme.example.com/.well-known/jwks.json")
use Authstar::Client::Rack, keys: keys, tenant: "acme", exempt_paths: ["/_health"]

run lambda { |env|
  claims = Authstar::Client::Rack.claims(env)
  body =
    if claims.nil? then { status: "ok" } # an exempt path: nothing verified
    elsif claims.degraded? then { email: claims.email, roles: nil }
    else { email: claims.email, roles: claims.roles }
    end
  [200, { "content-type" => "application/json" }, [JSON.generate(body)]]
}
```

A Sinatra, Hanami, or Roda application takes the same `use` line.

**Rails**: the Railtie reads `config.authstar`, from `config/application.rb` or an
initializer, and puts `Authstar::Client::Rack` last in the application's middleware stack,
right before the routes, so every route is verified. It takes `jwks_url`, or `keys`, a key
source or a callable returning one, called once at boot; `tenant`; and `exempt_paths`,
`env_key`, and `enabled` (true by default). The application does not boot while `enabled` is
true and the keys or the tenant are not set, or both `keys` and `jwks_url` are; the error
names the setting. Every controller, `ActionController::Base` and `ActionController::API`
alike, gets `authstar_claims` and two filters, `require_authstar_role` and
`require_authstar_permission`, which take `before_action`'s options, such as `only:`. They
answer 403, with `{"error":"forbidden"}`, when the claims lack the role or permission, so a
degraded token, whose lists are empty, is refused by them, and 401, as the middleware does,
when the middleware verified nothing for the request, as on an exempt path:

```ruby
# config/application.rb, or config/initializers/authstar.rb
config.authstar.jwks_url = "https://acme.example.com/.well-known/jwks.json"
config.authstar.tenant = "acme"
config.authstar.exempt_paths = ["/up"]
# A service shared by every tenant instead:
# config.authstar.keys = -> { Authstar::Client::PerTenantKeys.new(->(tenant) { lookup_domain(tenant) }) }
# config.authstar.tenant = Authstar::Client::ANY_TENANT

# app/controllers/me_controller.rb
class MeController < ApplicationController
  def show
    claims = authstar_claims
    render json: { email: claims.email, degraded: claims.degraded? }
  end
end

# app/controllers/admin_controller.rb
class AdminController < ApplicationController
  require_authstar_role "admin"
  require_authstar_permission "billing:manage", only: :update
end
```

Action Cable is mounted through the routes, at `/cable` by default, so its upgrade request
passes the middleware as any route does, and a connection's `connect` can read the claims
from `request.env["authstar.claims"]`. The gem's tests do not cover Action Cable.

`ruby/test/conformance_test.rb` passes every vector in [`conformance/`](conformance/); the
Rack and Rails tests, `ruby/test/rack_test.rb` and `ruby/test/rails_test.rb`, drive a valid,
a degraded, an expired, a wrong-tenant, and a missing token, and a WebSocket upgrade request,
through each. Run the tests with `scripts/test.sh clients/ruby`, which runs minitest and
rubocop in a pinned Ruby image, so it needs Docker and no Ruby on the host.

## Adding a language

A new language's client is one story. It adds:

1. **Its directory**, `clients/<lang>/`, holding the core and each framework integration
   in the ecosystem's own way, as [Core, and how framework packages consume
   it](#core-and-how-framework-packages-consume-it) says, and a line in [Layout](#layout).
2. **Its sub-project and test tier.** Add the sub-project with `flai subproject`, which owns
   `system-flow.yaml`'s projects. Add a test tier whose command is
   `[scripts/test.sh, clients/<lang>]` and whose paths are `clients/<lang>/**`,
   `clients/conformance/**`, `scripts/test.sh`, `scripts/lib-projects.sh`, and
   `scripts/run-in-image.sh`. `scripts/test.sh` needs a branch for `clients/<lang>`, and
   the name in its `known` list. The host has no toolchain for most languages, so the
   branch runs it through [`scripts/run-in-image.sh`](../scripts/run-in-image.sh) in an
   image pinned by tag or digest (`latest` is refused):

   ```sh
   elif [ "$p" = clients/go ]; then
     sh scripts/run-in-image.sh -e GOPATH=/cache/go golang:1.26.10 clients/go \
       sh -c 'go vet ./... && go test -race ./...'
   ```

   The script mounts the repository at `/work`, runs the command in
   `/work/clients/<lang>` as the host's user, and keeps a cache volume per image at
   `/cache`, which is `HOME`. A toolchain whose cache is not under `HOME` is pointed at it
   with `-e`, such as `-e CARGO_HOME=/cache/cargo` or `-e GEM_HOME=/cache/gem`, so a second
   run downloads nothing.
3. **Its CI job** in [`.github/workflows/ci.yml`](../.github/workflows/ci.yml): on the
   language's declared minimum version and on the latest, as `rust-client` runs on stable
   and on its `rust-version`. Give it a change filter in the `changes` job's `clients`
   step, with `clients/<lang>/**` and `clients/conformance/**`, as `rust` has.
4. **The conformance vectors.** Its tests read `../conformance/jwks.json` as a static key
   source and `../conformance/vectors.json`, and pass every vector at the vector's time,
   as [Reading the vectors](conformance/README.md#reading-the-vectors) says. Its reason
   codes are the contract's, spelt as it spells them.
5. **Its release.** An entry per package in
   [`release-please-config.json`](release-please-config.json) and
   [`.release-please-manifest.json`](.release-please-manifest.json), and a publish workflow
   under `.github/workflows/` started by the package's release tag, as
   `publish-core.yml` and `publish-fastify.yml` publish the TypeScript packages on
   `core-v*` and `fastify-v*`. The registry's one-time setup, such as a trusted publisher
   or a token, is the operator's: list it in
   [`docs/operators/index.md`](../docs/operators/index.md).
6. **The documents.** This file's section for the language; its row in
   [`design/tech/tech-stack.md`](../design/tech/tech-stack.md), with its version and why;
   the clients row in [`design/system/overview.md`](../design/system/overview.md); and the
   [application developers guide](../docs/developers/index.md), on how an upstream depends
   on it.
