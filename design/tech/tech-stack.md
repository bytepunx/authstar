---
title: Tech Stack Reference
updated: 2026-12-22
status: active
topics: [all]
---
# Tech Stack Reference

Concrete library/framework choices for implementing authstar's services, one level more
specific than `claude.md`'s high-level "fastify + consequent" summary. Stories describe
behavior and contracts, not library names — this doc is where the actual package choices live,
so stories can reference it instead of repeating "using library X" in every one of them.

Grounded against the real, currently-maintained libraries this depends on (checked directly,
not assumed): `consequent` v2, `consequent-postgres` v2, `fount`, `node-flakes` (all
`github.com/arobson/*`), and `@bytepunx/signet-client` (Rust and TypeScript, both real,
published, and already implement everything ADR 0004/0011/0021/0045 assume signet access looks
like).

## Cross-cutting

- **Secrets/config**: every service reaches signet via `@bytepunx/signet-client` — Rust
  (`signet-client` crate) for portcullis, TypeScript (`@bytepunx/signet-client` npm package)
  for every Node service. Both expose `dialAdmin`/`dial_admin` (bearer-token operator access)
  and `dialWorkload`/`dial_workload` (SPIFFE mTLS workload access) — the exact two access
  patterns ADR 0021/0030 already established as tower's/keep's/herald's two auth models. No
  service hand-rolls its own signet or SPIFFE integration.
- **Calls to tower over TLS** (chronicle, herald, keep, steward, web; ADR 0113): each service's
  `tower-tls.ts` reads the SPIRE trust bundle from the Workload API with `spiffe` 0.5.1, the
  package `@bytepunx/signet-client` already depends on, now declared directly by each of the
  five, and calls tower through `node:https` with that bundle as its CA. Its specs generate
  their CA and SVIDs with `@peculiar/x509` 1.14.3, a dev dependency, as tower's own
  `spiffe-mtls.spec.ts` does. Alternative considered: an `undici` `Agent` as global `fetch`'s
  `dispatcher`, rejected because its major must track the one Node bundles and `node:https`
  needs no new package.
- **RabbitMQ**: Node services use `amqplib` (the standard AMQP 0-9-1 client) wrapped in
  `amqp-connection-manager` for automatic reconnect — consistent with how much of this design
  already treats connection resilience as a first-class concern (retry logic, idempotency keys
  throughout). Portcullis uses `lapin`, the standard async, tokio-native AMQP client for Rust.
  The chart's hook (`chart/hook`) uses `amqplib` alone, at the services' `^0.10.8`, with no
  connection manager: it opens and closes one connection per service to check the RabbitMQ
  prerequisite before an install ([ADR-0119](../adrs/0119-the-chart-provisions-no-rabbitmq-vhost-or-users-they-are-an-install.md)),
  and a reconnect would hide the refusal it reports.
- **Consequent has no message-bus adapter in v2** (confirmed directly — its `CLAUDE.md`'s
  initialization example lists only `actorStore`/`eventStore`/`actorCache`/`eventCache`/
  `searchAdapter`, no `messageBus`). Publishing to RabbitMQ is **application code, not
  consequent's job**: a service calls `system.handle(...)`, gets back the array of events that
  actually occurred, and *then* — outside consequent, after the command durably succeeded —
  decides which of those events to also publish. This is a deliberate two-step "store, then
  publish" shape, not an oversight; it's also exactly consistent with consequent's own stated
  constraint that event handlers must be pure with no side effects, so publishing could never
  have lived inside the event-handler layer to begin with. No outbox-pattern is designed here —
  best-effort publish-after-store is judged sufficient given every consumer downstream is
  already built for eventual consistency and idempotent redelivery (erasure fan-out,
  entitlement events' current-value-replace shape, `Idempotency-Key` throughout).

## portcullis (Rust)

Per `claude.md`, follows the Rust reference implementation (`ref-proxy`) — its actual
`Cargo.toml` choices carry forward as settled, not re-litigated:

- **Runtime**: tokio (`full` features)
- **HTTP framework**: axum 0.7, `axum-extra` (cookies), `tower`/`tower-http`
- **JWT**: `jsonwebtoken` 9 — already supports the ES256 + `kid`-selection model this design
  depends on throughout (ADR 0028/0080/0081)
- **HTTP client**: `reqwest`
- **Logging/tracing**: `tracing` + `tracing-subscriber`
- **WebSocket passthrough** (Story 011a, S-0055): `hyper` 1.11 for `hyper::upgrade::on`, which
  takes the client's connection once portcullis has answered `101`, and `hyper-util` 0.1.20
  (`tokio` feature) for `TokioIo`, which gives that connection tokio's `AsyncRead`/`AsyncWrite`.
  Both were already in the lock under axum. The upstream leg is `reqwest`'s own
  `Response::upgrade` on `proxy_http_client`, so every proxied request keeps one client with its
  TLS and no-redirect policy. Alternatives considered: axum's `ws` extractor, rejected because it
  terminates the WebSocket protocol and portcullis relays bytes; a separate hyper client for the
  upstream, rejected because reqwest already upgrades.
- **Test-only** (`authstar-proxy` dev-dependencies, S-0055): `tokio-tungstenite` 0.24, the
  WebSocket client and echo upstream in `tests/websocket_tests.rs`; `jsonwebtoken` 9.3, `p256`
  0.13.2 (`pkcs8`), `rand` 0.8.7, and `base64` 0.22.1, to generate a tenant's ES256 keys and to
  verify the forwarded internal JWT as an upstream would. All were already in the lock, at the
  versions `authstar-middleware`'s tests use. tokio's `test-util` feature (S-0057) gives the
  relay's unit tests in `src/proxy/websocket.rs` a paused clock, so the idle-timeout tests over
  in-memory pipes wait no real time. It adds no package.
- **Restart supervisor** (`crates/authstar-supervisor`, S-0084,
  [ADR-0121](../adrs/0121-chronicle-and-portcullis-run-a-restart-supervisor-as-pid-1-too-so-neither.md)):
  its `portcullis-supervisor` binary is the image's PID 1 and runs `/portcullis` as a child,
  starting it again when it exits 75 for a signet restart. It uses tokio's `process`, `signal`,
  and `sync`, `tracing`, `tracing-subscriber`, and `libc` 0.2 for `kill(2)`, since tokio's
  `Child` sends no signal but SIGKILL; all were already in the lock, so it adds no package.
  Alternatives considered: `nix`, a new package for one call; tini, which never starts a child
  again.

What `ref-proxy` doesn't have, that real portcullis needs (the genuine gap this doc closes):

- **Signet/config**: `signet-client` crate 0.7.6 or later, `spiffe-workload` feature enabled
  (0.6.0's `acquire_lock` deadlocked against signet, so portcullis never took the restart lock:
  I-0061, I-0078; 0.7.6 adds the bundle revision portcullis's watch catches up by, and ends a
  workload connection before either end's certificate expires: S-0118) — gives
  `dial_admin` and `dial_workload` directly; no custom gRPC/mTLS code needed. Replaces
  `ref-proxy`'s plain `serde_yaml`+`dotenvy` config loading entirely — the bundle comes from
  signet, not a local file, per every ADR since 0004.
- **SPIFFE mTLS** (portcullis→tower/keep/lookout/web calls): comes bundled with
  `signet-client`'s `spiffe-workload` feature (`spiffe`/`spiffe-rustls` crates) — no separate
  SPIFFE dependency to add.
- **RabbitMQ** (portcullis→lookout analytics dispatch): `lapin`.
- No database driver needed — portcullis is stateless by design (ADR 0002), the signet bundle
  lives in memory only.

## authstar-client (Rust client crate)

`clients/rust` (S-0054): the crate a Rust upstream verifies the internal JWT with. Edition
2021, `rust-version = "1.78"`, published to crates.io by `publish-rust.yml` on each
`rust-v*` release tag (S-0131). Versions are those
`clients/rust/Cargo.lock` resolved.

- **JWT**: `jsonwebtoken` 9.3.1, as portcullis signs with it, so the crate verifies ES256 with
  the same library that mints the token. The protected header's `tenant` is read from the
  token's first segment with `base64` 0.22.1 and `serde_json`, since `jsonwebtoken::Header`
  does not hold it. Alternative considered: `josekit` and other JOSE crates, rejected because
  they add a second JWT implementation beside portcullis's for no case the crate needs.
- **Serialization**: `serde` 1.0.229 and `serde_json` 1.0.154, for the claims and the JWKS
  document.
- **JWKS fetch** (the default `jwks` feature): `reqwest` 0.12.28 with default features off and
  `rustls-tls` on, so the crate brings no OpenSSL; `tokio` 1.53.3 with only `sync`, for the
  cache's lock. The caller's runtime drives the fetch; the crate picks none. Alternative
  considered: `reqwest`'s default `native-tls`, rejected for its system OpenSSL.
- **axum layer** (the `axum` feature, off by default): `axum` 0.8.8, `tower` 0.5.3, and `http`
  1.5.0, each with default features off. The layer is plain tower and http; only the extractor
  needs axum. The crate targets axum 0.8, which spotter uses, though portcullis is on 0.7; a
  0.7 server can still use the tower layer through `http` 1.
- **actix-web middleware** (the `actix` feature, off by default, S-0131): `actix-web` 4.12.1
  with default features off, so it brings no TLS or compression of its own. actix-web is
  the other most used Rust web framework, beside axum. It uses `http` 0.2, so the module
  keeps its own `Rejection` and Bearer parsing rather than sharing the axum layer's.
  Alternatives considered: leaving actix-web applications to wire `verify_internal_jwt` by
  hand, rejected because every one would repeat the 401 and 503 answers; and a separate
  `authstar-actix` crate, rejected because the crate keeps each framework a feature.
- **Test-only**: `ring` 0.17.14, to generate ES256 keys in the unit tests; `wiremock` 0.6.4, a
  local JWKS server for the fetcher's tests; tokio with `io-util`, `macros`, `net`, and `rt`;
  tower's `util` for `oneshot`; `rcgen` 0.13.2, a test CA and leaf certificate, and
  `tokio-rustls` 0.26.6 on the `ring` provider, the local HTTPS server
  `tests/per_tenant.rs` fetches each tenant's JWKS from; actix-web with `macros`, for
  `tests/actix_layer.rs` and the actix module's doctest; and `authstar-middleware` by path,
  so the drift tests verify tokens portcullis's own `sign_internal` mints. Cargo drops a
  path-only dev-dependency when it packages a crate.
- **Held for the 1.78 floor**: `time` 0.3.36 and `simple_asn1` 0.6.3, under `jsonwebtoken`
  (later `time` releases need Rust 1.88), and `wiremock` 0.6.4 (0.6.5 is edition 2024, which
  Rust 1.78 cannot parse), and `actix-router` 0.5.4 under actix-web (0.5.5 to 0.5.9 carry a
  `[lints.cargo]` table cargo 1.78 cannot parse; their `rust-version` allows 1.78, so the
  fallback resolver does not hold them back, and a plain `cargo update` raises it and breaks
  the 1.78 check: keep it with `cargo update -p actix-router --precise 0.5.4`). The
  environment variable
  `CARGO_RESOLVER_INCOMPATIBLE_RUST_VERSIONS=fallback` asks cargo for MSRV-aware resolution.
  `scripts/test.sh`, `scripts/install.sh`, and CI's `rust-client` job set it; set it too when
  you run `cargo update` in `clients/rust` by hand. It lives there rather than in a
  `.cargo/config.toml`, which an agent cannot write or remove (I-0063, S-0094).
  `resolver = "3"` in `Cargo.toml` would need neither, but Rust 1.78 cannot parse it. CI's
  `rust-client` job checks the library on 1.78 with `--locked`.

## authstar Go client module

`clients/go` (S-0132): the module a Go upstream verifies the internal JWT with,
`github.com/bytepunx/authstar/clients/go`, one module whose framework integrations are
subpackages. Versions are those `clients/go/go.mod` requires.

- **Go floor**: `go 1.26` in `go.mod`, the oldest release the Go team still supported on
  2026-12-17, with no `toolchain` line. The test tier runs in `golang:1.26.10`, so it proves
  the floor; CI's `go-client` job runs 1.26 and the latest stable Go.
- **JWT**: the standard library alone, `crypto/ecdsa`, `crypto/sha256`, `encoding/base64`,
  and `encoding/json`, for the core and its key sources, `net/http` with a 10-second timeout
  included. The contract allows one algorithm, ES256, and each of its reason codes maps onto
  one check the package makes itself; the module brings nothing a core-only upstream must
  vet. Alternatives considered: `github.com/golang-jwt/jwt/v5` and
  `github.com/go-jose/go-jose/v4`, rejected because their errors do not map one to one onto
  the contract's reason codes and they add a dependency for one algorithm.
- **Gin** (package `authstargin`): `github.com/gin-gonic/gin` v1.12.0, which needs Go 1.25.
  Its indirect dependencies, such as `bytedance/sonic`, are downloaded only by an upstream
  that imports `authstargin`.
- **Echo** (package `authstarecho`): `github.com/labstack/echo/v5` v5.5.0, which needs Go
  1.25. Alternative considered: Echo v4 (v4.16.6), still maintained, rejected because v5 has
  been Echo's stable major since 2026-01-18 and new code targets it; an app on v4 cannot use
  the package.
- **net/http** (package `authstarhttp`): the standard library alone.
- **Release**: no registry. A release is a git tag `clients/go/vX.Y.Z`, the form the Go
  toolchain needs for a module in that subdirectory, and the Go module proxy lists it once
  asked for it.

## authstar Elixir client library

`clients/elixir` (S-0137): the Hex package `authstar_client`, modules under
`AuthstarClient`, that an Elixir upstream verifies the internal JWT with. One package; the
Plug and Phoenix integrations are compiled only when the application depends on `plug` or
`phoenix`. Versions are those `clients/elixir/mix.exs` requires and `mix.lock` pins.

- **Elixir floor**: `elixir: "~> 1.15"` on OTP 25, which Phoenix 1.8 needs too. The test
  tier runs in `elixir:1.15.8-otp-25-alpine`, so it proves the floor; CI's `elixir-client`
  job runs `elixir:1.15.8-otp-25` and the latest, `elixir:1.20.5-otp-29`.
- **JWT**: OTP's own `:crypto` and `:public_key`, for ES256 signatures, the JWKS points, and
  the P-256 curve check. The contract allows one algorithm and forbids choosing it from the
  token, and each of its reason codes maps onto one check the library makes itself.
  Alternative considered: `jose`, rejected because its algorithm negotiation is what the
  contract would have to switch off, and it adds a dependency for one algorithm.
- **JSON**: `jason` `~> 1.4`, locked at 1.4.5, the library's one runtime dependency.
  Elixir 1.15 has no JSON module. Alternative considered: Elixir 1.18's own `JSON`, rejected
  because it would raise the floor to 1.18.
- **JWKS fetches**: OTP's `:httpc` and `:ssl`, with `verify: :verify_peer`, the system's CA
  certificates from `:public_key.cacerts_get/0` (OTP 25 or later), a host-name check, a
  10-second timeout, no redirects, and a 1 MiB body limit. The fetcher is an
  `AuthstarClient.JwksFetcher` behaviour, so tests need no network. Alternatives considered:
  `req` and `finch`, rejected because one GET of a small document every few minutes needs no
  connection pool and they would add a dependency to every consumer.
- **Plug** (`AuthstarClient.Plug`): `plug` `~> 1.14`, optional, locked at 1.20.6, with its
  dependencies `mime` 2.0.7, `plug_crypto` 2.2.1, and `telemetry` 1.4.3.
- **Phoenix** (`AuthstarClient.Phoenix`): `phoenix` `~> 1.7`, optional, locked at 1.8.19,
  with its dependencies `phoenix_pubsub` 2.4.1, `phoenix_template` 1.1.0, `websock` 0.5.4,
  and `websock_adapter` 0.7.2. `AuthstarClient.Phoenix.SocketAuth` hands the token to a
  socket through `conn.private[:phoenix_transport_auth_token]`, a key internal to Phoenix,
  since Phoenix gives `connect/3` no `authorization` header. The socket tests run a real
  upgrade through a test endpoint, so a Phoenix upgrade that moves the key fails them.
- **Docs**: `ex_doc` `~> 0.40`, dev only, locked at 0.40.5, builds the docs the publish
  workflow sends to HexDocs. No consumer downloads it.
- **Lint**: no `credo`. The tier runs `mix format --check-formatted` and
  `mix compile --warnings-as-errors`, which the story allows, and keeps the dev dependencies
  to `ex_doc`.
- **Release**: Hex, published by `.github/workflows/publish-elixir.yml` on the library's
  release tag with an API key the operator makes, since Hex has no trusted publishing
  (`docs/operators/index.md`).

## authstar Python client package

`clients/python` (S-0133): the PyPI package `authstar-client`, imported as `authstar_client`,
that a Python upstream verifies the internal JWT with. One package; each framework
integration is an optional extra and a module of its own, so importing `authstar_client`
loads no framework. Floors are those `clients/python/pyproject.toml` declares; versions are
those `clients/python/uv.lock` pins.

- **Python floor**: `requires-python = ">=3.11"`, the oldest release the Python team still
  supported on 2026-12-22, since 3.10 reached its end of life in October 2026. The test tier
  runs in `ghcr.io/astral-sh/uv:0.14.0-python3.11-trixie-slim`, so it proves the floor; CI's
  `python-client` job runs 3.11 and the latest, 3.15.
- **Project tool**: uv 0.14.0, the tier image's and CI's, with a committed `uv.lock` that pins
  every dependency for every Python from 3.11 up; `uv sync --locked` refuses a lock that
  `pyproject.toml` has outgrown. The build backend is hatchling. Alternatives considered:
  pip with a requirements file, rejected because it locks no extras or dependency groups
  across Python versions, and Poetry, rejected because uv reads the standard
  `[dependency-groups]` table and is faster in a cold container.
- **JWT**: `pyjwt[crypto]` `>=2.10,<3`, locked at 2.15.1, over `cryptography`, locked at
  51.0.1. The package uses only PyJWT's JWK point reader and its ES256 signature check in
  JOSE's raw `r || s` form, and parses the token itself, so each refusal carries the
  contract's reason code and verifies at a given time, which `jwt.decode` allows neither of.
  Alternatives considered: `joserfc` and `authlib`, rejected because their errors map onto the
  reason codes no better and PyJWT is the most used; `python-jose`, rejected as barely
  maintained.
- **JWKS fetches**: `httpx` `>=0.28,<1`, locked at 0.29.0, which gives a synchronous and an
  asynchronous client with the same TLS options, so Django and Flask fetch on the first and
  Starlette on the second without blocking its event loop. Alternative considered: `requests`
  for the synchronous path and `aiohttp` for the asynchronous one, rejected as two clients
  with two TLS configurations for one GET every few minutes.
- **Starlette** (extra `starlette`, module `authstar_client.starlette`): `starlette>=0.40`,
  locked at 1.11.2. The middleware is pure ASGI, not `BaseHTTPMiddleware`, so it covers
  WebSocket upgrades and every Starlette-based framework.
- **FastAPI** (extra `fastapi`, the same module): `fastapi>=0.115`, locked at 0.168.4, which
  brings Starlette. The dependency `authstar_claims` imports nothing from FastAPI.
- **Django** (extra `django`, module `authstar_client.django`): `django>=5.2`, the oldest
  line Django still supports, locked at 5.2.20 for Python 3.11 and 6.1.4 for 3.12 and up, with
  `asgiref` 3.14.0, whose `markcoroutinefunction` makes the middleware serve async views.
- **Flask** (extra `flask`, module `authstar_client.flask`): `flask>=3.1`, locked at 3.1.3,
  with `werkzeug` 3.1.9. Async views need Flask's own `async` extra, `asgiref`, which the
  `flask` extra does not add.
- **Tests and lint** (the `dev` dependency group, which no consumer installs): `pytest` 9.2.0
  and `pytest-asyncio` 1.5.0; `mypy` 2.5.0 in strict mode, with `django-stubs` 6.1.3; `ruff`
  0.17.8 for lint and format; and `httpx2` 2.18.1, which Starlette 1.11's test client uses in
  place of httpx. The JWKS tests make a test CA and certificate with `cryptography` at test
  time, so no key is committed.
- **Release**: PyPI, published by `.github/workflows/publish-python.yml` on the package's
  release tag through PyPI Trusted Publishing, with no token (`docs/operators/index.md`).

## authstar Java client libraries

`clients/java` (S-0134): one Maven build of three artifacts under group
`io.github.bytepunx`, that a Java upstream verifies the internal JWT with:
`authstar-client`, the core; `authstar-client-servlet`, a Jakarta Servlet filter; and
`authstar-client-spring-boot-starter`, Spring Boot auto-configuration. One parent POM,
`authstar-client-parent`, gives them one version and pins every dependency and plugin
version as a property, so a framework artifact always depends on the core of its own
release. Versions are those `clients/java/pom.xml` and each module's `pom.xml` name.

- **Java floor**: `maven.compiler.release` 17, the oldest LTS that Spring Boot 4 supports.
  The test tier runs `mvn verify` in `maven:3.9.16-eclipse-temurin-17`, so it proves the
  floor; CI's `java-client` job runs `maven:3.9.16-eclipse-temurin-17` and the latest LTS,
  `maven:3.9.16-eclipse-temurin-25`. The compiler runs with `-Xlint:all,-processing -Werror`.
- **JWT** (core): `com.nimbusds:nimbus-jose-jwt` 10.11.1, the core's one runtime dependency,
  with no transitive ones (its JSON parser is shaded). The core uses it for three things:
  parsing a JWKS's EC keys, parsing the token's JSON, and the ES256 check through
  `ECDSAVerifier`, which refuses the malformed ECDSA signatures (CVE-2022-21449) some JDKs
  accepted. The contract's checks are the core's own, in the contract's order, so each
  refusal carries the contract's reason; Nimbus's own JWT processor is not used, since its
  errors do not map one to one onto the reason codes. Alternatives considered: `jose4j` and
  `com.auth0:java-jwt`, rejected because Nimbus is the most used maintained JOSE library on
  the JVM and is the one Spring Security itself builds on; the JDK's `Signature` alone,
  rejected because a JWKS's points and the JWS signature format would be hand-written.
- **JWKS fetches** (core): the JDK's `java.net.http.HttpClient`, with the JDK's trusted
  certificates, a 10-second timeout, and a 1 MiB body limit; no added dependency.
- **Servlet** (`authstar-client-servlet`): `jakarta.servlet:jakarta.servlet-api` 6.0.0,
  `provided`, the Jakarta EE 10 API that Tomcat 10.1, Jetty 12 (ee10), Undertow, and
  Spring Boot 3 and 4 implement. Its tests drive the filter with hand-written proxies of
  `HttpServletRequest` and `HttpServletResponse`: the filter reads headers and writes a
  status, headers, and a body, which they cover with no embedded container. Alternative
  considered: an embedded Jetty or Tomcat, rejected as a large test dependency for that
  surface.
- **Spring Boot starter** (`authstar-client-spring-boot-starter`): Spring Boot 4.2.1, the
  latest on 2026-12-22, imported as `spring-boot-dependencies` in the starter's own
  `dependencyManagement` only, so the core and the servlet module are untouched by it.
  It depends on `spring-boot-autoconfigure` and `spring-boot-starter-security` 4.2.1,
  which bring Spring Security 7.2.1 and Spring Framework 7.1.1, and compiles against
  `jakarta.servlet-api` 6.1.0, `provided`, Spring Boot 4's servlet baseline. Its tests use
  `spring-boot-starter-test` 4.2.1 and `spring-webmvc` 7.1.1, test scope, with
  `WebApplicationContextRunner` and MockMvc through Spring Boot's real security
  auto-configuration rather than `@SpringBootTest`. Alternative considered: a Spring Boot 3
  starter, rejected because Spring Boot 3's open-source support ended in 2026 and new
  applications start on 4.
- **Tests**: JUnit Jupiter from `org.junit:junit-bom` 6.1.3, test scope, in every module.
- **Build plugins**: `maven-clean-plugin` 3.5.0, `maven-resources-plugin` 3.5.0,
  `maven-compiler-plugin` 3.16.0, `maven-surefire-plugin` 3.7.0, `maven-jar-plugin` 3.5.1,
  `maven-install-plugin` 3.2.0, `maven-deploy-plugin` 3.2.0, and `maven-site-plugin` 3.22.0,
  pinned in the parent's `pluginManagement` so a Maven upgrade changes no build.
- **Release**: Maven Central, through the Central Portal. The parent's `release` profile
  attaches sources and javadoc (`maven-source-plugin`, `maven-javadoc-plugin`), signs every
  artifact (`maven-gpg-plugin`), and uploads with Sonatype's
  `central-publishing-maven-plugin`; their versions are pinned in that profile in
  `clients/java/pom.xml`. `.github/workflows/publish-java.yml` runs it on the build's release
  tag with the operator's signing key and portal token (`docs/operators/index.md`).

## authstar .NET client packages

`clients/dotnet` (S-0135): the NuGet packages `Authstar.Client`, the core, and
`Authstar.Client.AspNetCore`, the ASP.NET Core integration, that a .NET upstream verifies the
internal JWT with. One solution, two packages released together at one version, set once in
`clients/dotnet/Directory.Build.props`; the integration depends on the core at that version.
NuGet has no optional extras, so the integration is a package of its own rather than forcing
ASP.NET Core on a non-web consumer.

- **Target frameworks**: `net10.0` and `net11.0`, the .NET versions Microsoft supported on
  2026-12-22, since .NET 8 and .NET 9 reached their end of support in November 2026. The test
  tier runs in `mcr.microsoft.com/dotnet/sdk:11.0.101`, which builds both frameworks and runs
  the `net10.0` tests on its runtime by rolling forward (`DOTNET_ROLL_FORWARD=Major`). CI's
  `dotnet-client` job builds and tests each framework on its own SDK and runtime,
  `sdk:10.0.405` and `sdk:11.0.101`.
- **JWT**: the base class library alone, `System.Security.Cryptography.ECDsa` on P-256 for
  ES256 signatures in JOSE's raw `r || s` form and `System.Text.Json` for the token and the
  JWKS. The contract allows one algorithm, and each of its reason codes maps onto one check
  the package makes itself, so the core adds no dependency. Alternatives considered:
  `Microsoft.IdentityModel.JsonWebTokens` and `jose-jwt`, rejected because their errors do not
  map one to one onto the contract's reason codes and they add a dependency for one
  algorithm.
- **JWKS fetches**: `HttpClient`. Without a client of the caller's, one shared client on a
  `SocketsHttpHandler` with a 10-second timeout and no redirects; a document over 1 MiB is
  refused. A caller gives its own, such as one from `IHttpClientFactory`, to set TLS trust.
- **ASP.NET Core** (`Authstar.Client.AspNetCore`): the `Microsoft.AspNetCore.App` shared
  framework, through a `FrameworkReference`, so the package brings no NuGet dependency but
  the core.
- **Tests** (no consumer installs them): `xunit.v3` 4.0.4 on Microsoft.Testing.Platform, which
  `clients/dotnet/global.json` turns on for `dotnet test`, since xunit.v3 4 no longer runs
  under VSTest on SDK 10 and later; `Microsoft.AspNetCore.TestHost` 10.0.16 for `net10.0` and
  11.0.1 for `net11.0`, for the scheme's tests on a test server. `dotnet format` checks the
  style `clients/dotnet/.editorconfig` sets.
- **Release**: NuGet, both packages packed and pushed by `.github/workflows/publish-dotnet.yml`
  on the release-please tag (`docs/operators/index.md`).

## authstar Ruby client gem

`clients/ruby` (S-0136): the gem `authstar-client`, required as `authstar/client`, that a Ruby
upstream verifies the internal JWT with. One gem: the core, `Authstar::Client::Rack`, which
serves any Rack application, and `Authstar::Client::Railtie`, which loads only when Rails is
loaded. The floor is the one `clients/ruby/authstar-client.gemspec` declares; versions are those
`clients/ruby/Gemfile.lock` pins.

- **Ruby floor**: `required_ruby_version >= 3.3`, the oldest Ruby branch still maintained
  upstream on 2026-12-22, since 3.2 reached its end of life in March 2026. The test tier runs
  in `ruby:3.3.14`, so it proves the floor; CI's `ruby-client` job runs 3.3 and the latest,
  4.0. The tier uses the full image, not `-slim`, because rubocop's dependencies build native
  extensions.
- **Runtime dependencies**: none. ES256 is the standard library's `openssl`: the JOSE
  signature's raw `r || s` is read into DER for `OpenSSL::PKey::EC#verify`, and a JWKS entry's
  key is built from its `x` and `y` through a SubjectPublicKeyInfo. JSON is `json`, the JWKS
  fetch `net/http` with peer verification, and base64url `pack`/`unpack1`, so the gem needs
  no `base64` gem on Ruby 3.4 and later. The token is parsed by the gem itself, so each
  refusal carries the contract's reason code and verifies at a given time. Alternatives
  considered: `jwt` (ruby-jwt), with its JWK support, rejected because its errors map onto the
  reason codes no better than the gem's own checks and it would be the gem's one dependency
  for one ECDSA call; `json-jwt`, rejected for the same reason and its heavier dependency tree.
  `code-quality.md` prefers the standard library, as the Go and Elixir clients do.
- **Rack**: the middleware reads the Rack env and returns the Rack triple, with lower-case
  header names as Rack 3 requires, so it needs no `rack` gem at run time.
- **Rails**: the Railtie and the controller concern use only `railties`, `actionpack`, and
  `activesupport`, which a Rails application already has; the gem does not depend on them.
- **Tests and lint** (the `Gemfile`'s development group, which no consumer installs):
  `minitest` 6.1.0 and `rake` 13.4.2; `rubocop` 1.93.0, configured by `clients/ruby/.rubocop.yml`
  for Ruby 3.3; `rack` 3.2.9 for `Rack::MockRequest` and `Rack::Lint`; and `actionpack` and
  `railties` 8.1.4.1, with which the Rails tests boot a minimal Rails application. The lock is
  written by Bundler 2.5.22 for every platform, and the tier and CI run with `BUNDLE_FROZEN`,
  so a lock the `Gemfile` has outgrown fails the run.
- **Release**: RubyGems, published by `.github/workflows/publish-ruby.yml` on the gem's release
  tag through RubyGems Trusted Publishing, with no API key (`docs/operators/index.md`).

## authstar TypeScript clients (npm workspace)

`clients/typescript`: one npm workspace, `core` beside one package per framework. Each
framework package bundles core's compiled output with `tsup` and depends at runtime on `jose`
alone; its framework is a peer dependency. Versions are those `clients/typescript/package-lock.json`
resolved.

- **Framework packages** (S-0130): each names its framework as a peer, over the majors in use,
  and tests on each of them. Where two majors are tested, the newer is installed by its name and
  the older under an npm alias, since one workspace cannot install a package twice by one name.
  - `@bytepunx/authstar-express`: peer `express` `^4.17.0 || ^5.0.0`. Tested on `express` 5.3.0
    and `express4` (`npm:express`) 4.22.3, typed by `@types/express` 5.0.6, which both majors'
    request types build on.
  - `@bytepunx/authstar-hono`: peer `hono` `^4.0.0 || ^5.0.0`. Tested on `hono` 5.0.3 and `hono4`
    (`npm:hono`) 4.13.27, on Node through `@hono/node-server` 2.1.13, a dev dependency only. Hono
    ships its own types. Alternative considered: `app.request()` with no server, rejected because
    it does not run a WebSocket upgrade through Node's HTTP server.
  - `@bytepunx/authstar-koa`: peer `koa` `^2.13.0 || ^3.0.0`. Tested on `koa` 3.3.0 and `koa2`
    (`npm:koa`) 2.16.4, typed by `@types/koa` 3.0.6.
  - `@bytepunx/authstar-nestjs`: peers `@nestjs/common` and `@nestjs/core` `^11.0.0 || ^12.0.0`.
    Tested on 12.7.1 of `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, and
    `@nestjs/platform-fastify`, with `reflect-metadata` 0.2.2 and `rxjs` 7.8.2, which Nest needs.
    Nest 11 cannot be installed beside 12, since its packages require `@nestjs/common` by name;
    the built package was checked once by hand on 11.2.14. The guard names its options' injection
    token with `@Inject`, because esbuild, under `tsup`, emits no decorator metadata.
- **Hoisted fastify**: `@nestjs/platform-fastify` pins `fastify` 5.12.8, so the workspace's
  hoisted `fastify`, the Fastify package's test dependency, moved from 5.11.3 to 5.12.8, inside
  its `^5.6.1`.

## tower, keep, herald (Node — event-sourced services)

- **Language**: TypeScript, ESM. Node `>=22` (matches `consequent`'s own engine requirement,
  the stricter of `consequent`'s and `consequent-postgres`'s).
- **HTTP framework**: fastify, per ADR 0030/0034/0041 — schema-first routes, `@fastify/swagger`
  (or equivalent) generating the OpenAPI document `web` consumes, request validation free from
  the same JSON schemas (fastify's built-in `ajv`, no separate validation library needed).
- **Domain model / persistence**: `consequent` (actor/event-sourcing core) +
  `consequent-postgres` (storage adapters — actor snapshots, event log, JSONB search index,
  auto-created per-type tables) + `fount` (DI, consequent's own dependency injection) +
  `node-flakes` (flake-based ID generation — this is what "business key: a generated id
  (flake-based)" throughout the ADRs, e.g. ADR 0067, has actually meant all along).
  herald, keep, and tower ask for `node-flakes` `^2.1.1`, and so does lookout, which makes event
  ids with it directly. 2.1.0 threw `NTP clock skew detected` when the wall clock stepped back, and
  consequent calls it on every dispatch, so every command failed until the clock caught up
  (I-0033). 2.1.1 holds its last time and keeps counting instead, so ids stay unique and
  k-ordered. consequent's own `^2.1.0` range resolves the same 2.1.1, so no lockfile may keep a
  nested 2.1.0.
  herald, keep, and tower ask for `haberdasher` `^2.0.1` too, the consistent-hash queue that runs
  each consequent command in order per actor. 2.0.0 caught a task's rejection without settling its
  caller, so a command whose fetch, persist, or event apply failed left `consequent.handle()`
  pending for good, with nothing logged (I-0059). 2.0.1 rejects the caller with the task's error
  and runs the next task. consequent's own `^2.0.0` range resolves the same 2.0.1, so no lockfile
  may keep a nested 2.0.0. Each service's `spec/behavior/haberdasher-queue.spec.ts` fails on 2.0.0.
  keep still bounds each consequent call on its webhook path (`keep/src/lib/bounded-handle.ts`),
  as a defence against any other call that never settles.
  **No separate ORM or query builder** — `consequent-postgres` owns all Postgres access for
  every event-sourced actor in this design; nothing here needs raw SQL.
  tower asks for `consequent-postgres` `^2.1.1` and opens one `pg` pool, built by `createPgPool`
  (`tower/src/lib/pg-pool.ts`). The contact store uses it, and `initialize({ pool })` hands it to
  consequent-postgres. The pool and each of its clients have an `'error'` listener that logs a
  dropped connection at `warn`. Before this, tower had no listener and exited on an unhandled
  `'error'` event when the shared Postgres dropped a connection (I-0046). 2.0.x built its own
  pool, which tower could not reach.
  herald, keep, and tower all ask for 2.1.1. 2.1.0 put a client back in the pool with no error
  after its query failed, so the pool could hand out a connection Postgres had already dropped
  (I-0089). 2.1.1 releases that client with its error, from `onClient` and from a failed
  event-stream read, and pg-pool destroys it. The case in
  `keep/spec/integration/boot-warm-pg-loss.integration.spec.ts` that ends its own backend fails on
  2.1.0 and passes on 2.1.1.
  The pool also sets `keepAlive`, a 2 s connect timeout, and a 4 s query timeout, both under
  portcullis's 15 s identity-resolution budget (`RESOLVE_TIMEOUT`,
  `portcullis/crates/authstar-middleware/src/identities.rs`), so a query on a dead connection
  fails in tower first. The budget was 5 s until a shared-Postgres stall made tower's resolve
  finish after portcullis had answered the login 500 (I-0084); portcullis does not retry the
  resolve, because a new identity's resolve is a find, then a create. A pg-cursor, which consequent-postgres's `getEventStreamFor` opens for each event
  stream, gets its own 25 s bound instead, `PG_STREAM_TIMEOUT_MS` (I-0064, chosen on TH-0147).
  The pool's `Client` is `StreamBoundClient`. Its `query()` sets that bound on a submittable
  that has no `query_timeout` of its own, and pg reads it there before the pool's default.
  The reason: pg starts the query timer when a cursor is submitted, and pg-cursor never
  clears it. With 4 s alone, a stream still open at 4 s ended early, with no error, so the
  activity feed (`tower/src/lib/activity-feed.ts`) would list too few events.
  `tower/spec/integration/event-stream-timeout.integration.spec.ts` reproduces it. Streams
  can take the longer bound because no stream is on the identity-resolution path, where
  consequent's actor fetch uses plain queries. 25 s is
  under portcullis's 30 s default upstream timeout, so a cursor on a dead connection still
  fails in tower first. Four options were rejected. A second pool with no timeout fails
  twice: consequent-postgres takes one pool, and an unbounded cursor hangs on a dead
  connection. A per-query timeout in consequent-postgres needs an upstream release. A
  server-side `statement_timeout` goes unanswered on a dead connection. A bound set on
  `Cursor.prototype` mutates the module for the whole process.
  herald asks for `consequent-postgres` `^2.1.1` and `pg` too, and opens one pool built by its
  own `createPgPool` (`herald/src/lib/pg-pool.ts`), a copy of tower's with the same listeners
  and bounds; `server.ts` and the retention purge hand it to consequent-postgres. Herald has no
  portcullis resolve path, so the bounds are kept equal to tower's: they fail a dead connection
  in seconds, well inside golden-path step 5's 120 s restart wait.
  keep asks for `consequent-postgres` `^2.1.1` and `pg` too (I-0079), and opens one pool built by
  its own `createPgPool` (`keep/src/lib/pg-pool.ts`), a copy of tower's with the same listeners
  and bounds; `server.ts` and the two one-shot jobs, `sync-pricing.ts` and
  `report-tenant-scope.ts`, hand it to consequent-postgres and end it once. Before its port opens,
  keep's server creates every actor type's search, actor, and event stores
  (`keep/src/lib/boot-consequent.ts`), as tower warms its identity store, and on a failure builds
  a fresh consequent and tries again within herald's bound. consequent caches a store that failed
  to initialize, so without the warm-up a store's DDL timing out on the first request after a
  signet restart left keep unable to handle that type (golden-path step 4c). The one-shot jobs
  have no retry: a failed run exits non-zero for its CronJob to run again.
  consequent (2.0.1 in herald, unchanged through 2.0.8) creates a type's store on its first use
  and caches that adapter promise per type. When the store fails to initialize, as when
  Postgres drops the connection then, it logs the failure, resolves no instance, and keeps the
  failed adapter for the life of that consequent. Seeding the built-in templates is
  `template`'s first use, so herald crashed at boot reading `actor` of null (I-0057). So
  `seedBuiltInTemplates` throws `TemplateStoreUnavailableError` when it gets no instance, and
  `bootConsequent` (`herald/src/lib/boot-consequent.ts`) builds fresh adapters and a fresh
  consequent and seeds again, with waits of 1, 2, 4, then 8 s, until a 90 s boot deadline,
  before herald exits non-zero; the chart's startup probe gives herald 2 minutes to open its
  port. The deadline was 5 attempts over 15 s until a shared-Postgres stall of about a minute
  outlasted it (I-0084). A retry inside one consequent cannot get past the cached adapter. The fix that
  belongs upstream, in consequent, is to reject rather than resolve no instance, and not to
  cache a failed adapter.
- **JWT** (internal-JWT verification where a Node service independently re-verifies the
  portcullis-forwarded token, per ADR 0030's "defense in depth" pattern): `jose` — modern,
  ESM-native, strong native `kid`/JWKS-set support, a better fit than `jsonwebtoken` for a
  design that verifies against a resolved key selected by `kid` everywhere.
- **Templating** (herald only, ADR 0078): `mustache.js` — the reference Mustache
  implementation, logic-less by construction, the direct library-level match for "logic-less
  mustache-style substitution, no embedded logic" as designed.
- **Testing**: [vitest](vitest.md), with [testcontainers](testcontainers.md) for the
  integration tier.

## lookout (Node — stateless ingestion)

- TypeScript, ESM, fastify (lightweight — no consequent, no database, per `claude.md`).
- `amqplib`/`amqp-connection-manager` for publishing onto RabbitMQ — its only real job.
- [vitest](vitest.md), with [testcontainers](testcontainers.md) for the integration tier.

## chronicle (Node — analytics storage/reporting)

- TypeScript, ESM. No consequent (per `claude.md` — analytics data isn't event-sourced business
  state, it's a stream written straight through).
- **ClickHouse client**: `@clickhouse/client` — the official Node.js client.
- `amqplib`/`amqp-connection-manager` for consuming off RabbitMQ.
- Whatever HTTP framework serves its reporting API (ADR 0036) — fastify, for consistency with
  every other Node HTTP service in this design, even though chronicle itself isn't
  consequent-backed.
- **Internal-JWT verification**: `@bytepunx/authstar-fastify` `^1.0.0` (resolved 1.0.0), the
  same pin as herald. Its `authstarFastifyPlugin` with `perTenantJwksKeyProvider` verifies the
  ES256 token portcullis forwards against `https://authstar.<tenant domain>/.well-known/jwks.json`,
  the domain resolved through tower's `GET /tenants/:slug` (ADR 0086, ADR 0089, ADR 0091).
  It replaces chronicle's former HS256 shared-secret check. Alternative considered: calling
  `verifyInternalJwt` from `@bytepunx/authstar-core` in chronicle's own preHandler; rejected
  because the plugin is that same verification already wired for Fastify, as herald uses it.
- [vitest](vitest.md), with [testcontainers](testcontainers.md) for the integration tier.

## web, steward (SvelteKit)

SvelteKit 3 on Svelte 5 and TypeScript, tested with vitest and Playwright, styled with
Tailwind, with the Web Component widget package as a separate build target: see
[sveltekit.md](sveltekit.md).

**Charts** (web's Analytics section and Overview tile, ADR 0059, ADR 0061): no charting
library. `ActiveUsersChart.svelte` and `AuthFunnelChart.svelte` under
`web/src/lib/components/` draw plain SVG from plain props. Two simple charts, a line with
its sparkline and grouped bars, need no dependency; SVG renders server-side, the component
tests render it in jsdom with no canvas, the widget bundle (`vite.widgets.config.ts`) gains
nothing, and npm 12's `allowScripts` needs no new approval. Alternatives considered:
LayerChart, rejected because it pulls in d3 modules for two charts; Chart.js, rejected
because it draws on a canvas and renders nothing server-side.

## Installing

Every Node project installs with npm 12, which runs only the install scripts a project's
`allowScripts` approves: see [npm.md](npm.md).

## Not decided here

- CI/deployment tooling, Dockerfile conventions, and per-repo GitHub Actions setup — a separate
  concern from library/framework choices, not covered by this doc.
- `docs/provider-examples.md`, referenced by Story 004 as "carried over from `ref-design`," has
  never actually been created in this repo — a small, separate gap, not a tech-stack question.
