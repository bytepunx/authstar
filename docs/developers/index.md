---
title: Application developers guide
updated: 2026-12-22
status: draft
---

# authstar for application developers

This guide is for developers of an application that a tenant puts behind portcullis, authstar's reverse proxy. Portcullis signs users in, resolves their roles, and forwards each request to your upstream with a short-lived internal JWT. Your upstream verifies that token and decides what the user may do.

How to verify the internal JWT, which claims it carries, and which client library to use is in [`clients/README.md`](../../clients/README.md). This guide does not repeat it.

## Node upstreams

A Node upstream verifies the internal JWT with the package for its framework. Each needs Node 22 or later, verifies the `Authorization: Bearer` token on every request, a WebSocket handshake included, and lets a degraded token reach your handler.

| Framework | Install | Wire it |
|-----------|---------|---------|
| Fastify 5 | `npm install @bytepunx/authstar-fastify` | `app.register(authstarFastifyPlugin, options)` |
| Express 4 or 5 | `npm install @bytepunx/authstar-express` | `app.use(authstarExpress(options))` |
| Hono 4 or 5 | `npm install @bytepunx/authstar-hono` | `app.use(authstarHono(options))` |
| Koa 2 or 3 | `npm install @bytepunx/authstar-koa` | `app.use(authstarKoa(options))` |
| NestJS 11 or 12 | `npm install @bytepunx/authstar-nestjs` | import `AuthstarModule.forRoot(options)`, then `@UseGuards(AuthstarGuard)` |

Each package bundles the verification code it needs, so you install no other authstar package. Import the key providers, such as `jwksKeyProvider`, from the same package; a key provider that throws `@bytepunx/authstar-core`'s `AuthstarJwtError` is recognised too. The options, the claims each framework hands your handler, and an example for each are in [`clients/README.md` § Framework packages](../../clients/README.md#framework-packages).

The Express, Hono, Koa, and NestJS packages reach npm with their first release from this repository; until then they are not installable.

## Rust upstreams

A Rust upstream verifies the internal JWT with the crate `authstar-client`, at [`clients/rust/`](../../clients/rust/). Its `axum` feature gives a tower layer, and its `actix` feature an actix-web 4 middleware. Each verifies the `Authorization: Bearer` token on every request, a WebSocket handshake included, and gives an extractor that hands the claims to a handler. A service shared by every tenant verifies each token for its own tenant with `PerTenantJwksKeys`, which resolves the tenant's domain through a function you give and fetches that tenant's JWKS. The examples and the cases the crate handles are in [`clients/README.md` § Rust](../../clients/README.md#rust).

Depend on it from crates.io, with the features you use:

```toml
[dependencies]
authstar-client = { version = "0.1", features = ["actix"] }
```

Or by git, pinned to a tag or commit so an update is a choice you make:

```toml
[dependencies]
authstar-client = { git = "https://github.com/bytepunx/authstar", rev = "<commit>", features = ["axum"] }
```

Or, with the two repositories checked out side by side, by path:

```toml
[dependencies]
authstar-client = { path = "../authstar/clients/rust", features = ["axum"] }
```

It needs Rust 1.78 or later.

## Go upstreams

A Go upstream verifies the internal JWT with the module `github.com/bytepunx/authstar/clients/go`, at [`clients/go/`](../../clients/go/). It needs Go 1.26 or later:

```sh
go get github.com/bytepunx/authstar/clients/go@latest
```

Each framework has its own package, which verifies the `Authorization: Bearer` token on every request, a WebSocket handshake included, and lets a degraded token reach your handler.

| Framework | Import | Wire it |
|-----------|--------|---------|
| net/http, and any router built on `http.Handler`, such as chi | `github.com/bytepunx/authstar/clients/go/authstarhttp` | `authstarhttp.Middleware(keys, "acme")(mux)` |
| Gin | `github.com/bytepunx/authstar/clients/go/authstargin` | `r.Use(authstargin.Middleware(keys, "acme"))` |
| Echo v5 | `github.com/bytepunx/authstar/clients/go/authstarecho` | `e.Use(authstarecho.Middleware(keys, "acme"))` |

Your module downloads Gin or Echo only when it imports their package. The key sources, the claims each package hands your handler, and an example for each are in [`clients/README.md` § Go](../../clients/README.md#go). A release is a tag `clients/go/vX.Y.Z`; `@latest` takes the newest.

## Elixir upstreams

An Elixir upstream verifies the internal JWT with the Hex package `authstar_client`, at [`clients/elixir/`](../../clients/elixir/). It needs Elixir 1.15 or later on OTP 25 or later:

```elixir
def deps do
  [{:authstar_client, "~> 0.1"}]
end
```

Put a key source under your application's supervision tree: `AuthstarClient.JwksKeys` for an upstream reached at one tenant's host, or `AuthstarClient.PerTenantKeys` for a service shared by every tenant, which resolves each tenant's domain through a function you give.

```elixir
children = [
  {AuthstarClient.JwksKeys,
   name: MyApp.AuthstarKeys, url: "https://acme.example.com/.well-known/jwks.json"}
]
```

Then wire the integration for your framework. Each verifies the `Authorization: Bearer` token on every request, a WebSocket handshake included, and lets a degraded token reach your code with its claims in `conn.assigns.authstar_claims`.

| Framework | Wire it |
|-----------|---------|
| Plug | `plug AuthstarClient.Plug, keys: AuthstarClient.JwksKeys.source(MyApp.AuthstarKeys), tenant: "acme"` |
| Phoenix router | put the plug's options in the endpoint's config under `:authstar`, then `import AuthstarClient.Phoenix` and `plug :authenticate` in a pipeline; `plug :require_role, "admin"` and `plug :require_permission, "billing:manage"` answer 403 without them |
| Phoenix Channels and LiveView sockets | run `AuthstarClient.Phoenix.SocketAuth` from the endpoint's `call/2`, give the `socket` `auth_token: true`, and call `AuthstarClient.Phoenix.verify_socket/3` in `connect/3` |

Phoenix gives a socket's `connect/3` no `authorization` header, so a socket without `SocketAuth` in front of it sees no token from portcullis. `SocketAuth` relies on a key internal to Phoenix to hand the token on, checked against Phoenix 1.8. The key sources, the claims, and an example for each are in [`clients/README.md` § Elixir](../../clients/README.md#elixir).

The package reaches Hex with its first release from this repository; until then it is not installable from Hex. Depend on it by git, pinned to a commit, meanwhile:

```elixir
{:authstar_client, git: "https://github.com/bytepunx/authstar", sparse: "clients/elixir", ref: "<commit>"}
```

## Python upstreams

A Python upstream verifies the internal JWT with the PyPI package `authstar-client`, imported as `authstar_client`, at [`clients/python/`](../../clients/python/). It needs Python 3.11 or later. Install it with the extra for your framework:

```sh
pip install "authstar-client[fastapi]"     # FastAPI
pip install "authstar-client[starlette]"   # Starlette, and any framework built on it
pip install "authstar-client[django]"      # Django
pip install "authstar-client[flask]"       # Flask; add flask[async] for async views
```

Make one key source and share it: `JwksKeys("https://<tenant-host>/.well-known/jwks.json")` for an upstream reached at one tenant's host, or `PerTenantJwksKeys(resolver)` for a service shared by every tenant, with `ANY_TENANT` as the tenant, which resolves each tenant's domain through a function you give.

Then wire the integration for your framework. Each verifies the `Authorization: Bearer` token on every request, and answers 401 with `WWW-Authenticate: Bearer` when it is missing or refused, or 503 when the keys cannot be read. A degraded token reaches your code with its claims.

| Framework | Wire it | Claims |
|-----------|---------|--------|
| FastAPI, Starlette | `app.add_middleware(AuthstarMiddleware, keys=keys, tenant="acme")` from `authstar_client.starlette`; it verifies WebSocket handshakes too | `request.state.authstar`, or `Depends(authstar_claims)` |
| Django | `"authstar_client.django.AuthstarMiddleware"` in `MIDDLEWARE`, with `AUTHSTAR = {"KEYS": keys, "TENANT": "acme"}` in settings | `request.authstar`, or `authstar_claims(request)` |
| Flask | `Authstar(keys=keys, tenant="acme").init_app(app)` from `authstar_client.flask`; with `protect_all=False`, decorate the views to protect with `@require_authstar` | `flask.g.authstar`, or `authstar_claims()` |

Django and Flask serve no WebSocket of their own, so neither integration covers one. The key sources, the claims, and an example for each are in [`clients/README.md` § Python](../../clients/README.md#python).

The package reaches PyPI with its first release from this repository; until then it is not installable from PyPI. Install it from git, pinned to a commit, meanwhile:

```sh
pip install "authstar-client[fastapi] @ git+https://github.com/bytepunx/authstar@<commit>#subdirectory=clients/python"
```

## Java upstreams

A Java upstream verifies the internal JWT with the Maven artifacts under group `io.github.bytepunx`, built at [`clients/java/`](../../clients/java/). They need Java 17 or later, and are released together at one version. Depend on the one for your stack:

| Stack | Artifact | Wire it |
|-------|----------|---------|
| Spring Boot 4 with Spring Security | `authstar-client-spring-boot-starter` | set `authstar.tenant` and `authstar.jwks-url` in `application.properties`; the starter configures the filter chain |
| Any Jakarta Servlet 6 container: Tomcat 10.1 or later, Jetty 12, Undertow, Jakarta EE 10, Spring MVC without Spring Security | `authstar-client-servlet` | `servletContext.addFilter("authstar", new AuthstarFilter(verifier))` from a `ServletContextListener` |
| Anything else | `authstar-client` | `verifier.verify(token)` |

```xml
<dependency>
  <groupId>io.github.bytepunx</groupId>
  <artifactId>authstar-client-spring-boot-starter</artifactId>
  <version>0.1.0</version>
</dependency>
```

```properties
authstar.tenant=acme
authstar.jwks-url=https://acme.example.com/.well-known/jwks.json
```

A service shared by every tenant gives a `PerTenantJwksKeySource.DomainResolver` bean instead of `authstar.jwks-url`, which resolves each tenant's domain. Each integration verifies the `Authorization: Bearer` token on every request, a WebSocket handshake included, and lets a degraded token reach your code with its claims. Under the starter, a controller reads them with `@AuthenticationPrincipal InternalClaims claims`; roles are authorities `ROLE_<role>` and permissions `PERMISSION_<permission>`, and a degraded token has neither. Under the servlet filter, `AuthstarFilter.claims(request)` reads them. The key sources, the claims, every property, and an example for each are in [`clients/README.md` § Java](../../clients/README.md#java).

The artifacts reach Maven Central with their first release from this repository; until then they are not installable from it. Build them into your local repository meanwhile, with `mvn install` in `clients/java/` at a pinned commit.

## .NET upstreams

A .NET upstream verifies the internal JWT with the NuGet package `Authstar.Client.AspNetCore`, at [`clients/dotnet/`](../../clients/dotnet/), which brings the core, `Authstar.Client`, at the same version. Both target .NET 10 and .NET 11. A consumer that is not an ASP.NET Core application, such as a worker, adds `Authstar.Client` alone.

```sh
dotnet add package Authstar.Client.AspNetCore
```

Add the authentication scheme in one call, with the tenant's JWKS URL for an upstream reached at one tenant's host, or `ResolveTenantDomain`, a function that answers each tenant's domain, for a service shared by every tenant:

```csharp
builder.Services.AddAuthstarAuthentication(options =>
{
    options.JwksUrl = "https://acme.example.com/.well-known/jwks.json";
    options.ExpectedTenant = "acme";
});
```

The scheme verifies the `Authorization: Bearer` token on every request it guards, WebSocket upgrades included, so it covers MVC, minimal APIs, SignalR, and gRPC alike. It answers 401 with `WWW-Authenticate: Bearer` when the token is missing or refused, or 503 when the keys cannot be read. A degraded token authenticates with no roles or permissions and reaches your code. Require a role or a permission with `RequireAuthstarRole` and `RequireAuthstarPermission`, and read the typed claims with `HttpContext.GetAuthstarClaims()`. The key sources, the claim types, and a full example are in [`clients/README.md` § .NET](../../clients/README.md#net).

The packages reach NuGet with their first release from this repository; until then they are not installable from NuGet. Meanwhile, check the repository out pinned to a commit and reference `clients/dotnet/src/Authstar.Client.AspNetCore/Authstar.Client.AspNetCore.csproj` with a `ProjectReference`.

## Ruby upstreams

A Ruby upstream verifies the internal JWT with the gem `authstar-client`, required as `authstar/client`, at [`clients/ruby/`](../../clients/ruby/). It needs Ruby 3.3 or later and brings no other gem. Add it to your `Gemfile`:

```ruby
gem "authstar-client"
```

Make one key source and share it: `Authstar::Client::JwksKeys.new("https://<tenant-host>/.well-known/jwks.json")` for an upstream reached at one tenant's host, or `Authstar::Client::PerTenantKeys.new(resolver)` for a service shared by every tenant, with `Authstar::Client::ANY_TENANT` as the tenant, which resolves each tenant's domain through a callable you give.

Each integration verifies the `Authorization: Bearer` token on every request, a WebSocket upgrade included, and answers 401 with `WWW-Authenticate: Bearer` when it is missing or refused, or 503 when the keys cannot be read. A degraded token reaches your code with its claims.

| Framework | Wire it | Claims |
|-----------|---------|--------|
| Any Rack application: Sinatra, Hanami, Roda, a plain `config.ru` | `use Authstar::Client::Rack, keys: keys, tenant: "acme"` | `Authstar::Client::Rack.claims(env)`, or `env["authstar.claims"]` |
| Rails | `config.authstar.jwks_url` and `config.authstar.tenant` in `config/application.rb` or an initializer; the Railtie adds the middleware | `authstar_claims` in a controller; `require_authstar_role` and `require_authstar_permission` refuse with 403 |

A Rack application:

```ruby
# config.ru
require "json"
require "authstar/client"

keys = Authstar::Client::JwksKeys.new("https://acme.example.com/.well-known/jwks.json")
use Authstar::Client::Rack, keys: keys, tenant: "acme", exempt_paths: ["/_health"]

run lambda { |env|
  claims = Authstar::Client::Rack.claims(env)
  body = claims.nil? ? { status: "ok" } : { email: claims.email, degraded: claims.degraded? }
  [200, { "content-type" => "application/json" }, [JSON.generate(body)]]
}
```

A Rails application:

```ruby
# config/initializers/authstar.rb
Rails.application.config.authstar.jwks_url = "https://acme.example.com/.well-known/jwks.json"
Rails.application.config.authstar.tenant = "acme"

# app/controllers/admin_controller.rb
class AdminController < ApplicationController
  require_authstar_role "admin"

  def show
    render json: { email: authstar_claims.email }
  end
end
```

The key sources, the claims, every setting, and Action Cable are in [`clients/README.md` § Ruby](../../clients/README.md#ruby).

The gem reaches RubyGems with its first release from this repository; until then it is not installable from RubyGems. Depend on it by git, pinned to a commit, meanwhile:

```ruby
gem "authstar-client", git: "https://github.com/bytepunx/authstar", glob: "clients/ruby/*.gemspec", ref: "<commit>"
```

## WebSockets

Portcullis passes WebSocket connections through ([Story 011a](../../design/stories/proxy/011a-websocket-upgrade-and-passthrough.md)). It checks the handshake once, like any other request, and then copies bytes between the client and your upstream. It never reads a WebSocket frame.

### What your upstream receives

A handshake is a `GET` with `Connection: upgrade` and `Upgrade: websocket`. Any other method with those headers is forwarded as a plain request, without them. Portcullis routes the handshake by the application's upstream routes, as it routes any request (Story 012), and forwards it with these headers.

| Header | Value |
|--------|-------|
| `Connection` | `upgrade` |
| `Upgrade` | as the client sent it |
| `Sec-WebSocket-Key`, `Sec-WebSocket-Version`, `Sec-WebSocket-Protocol`, `Sec-WebSocket-Extensions`, `Origin`, `Cookie`, and every other request header | as the client sent it |
| `Authorization` | `Bearer <internal JWT>`, one token signed for this handshake. The client's own `Authorization` is never forwarded. |
| `Host` | your upstream's own host and port |
| `X-Forwarded-Host` | the host the client asked for |
| `X-Forwarded-Proto` | the value the edge in front of portcullis sent, else `https` |
| `X-Forwarded-For` | the client's address, appended to any value already present |

Portcullis drops the hop-by-hop headers `Keep-Alive`, `Transfer-Encoding`, `Proxy-Authorization`, `Proxy-Authenticate`, `TE`, and `Trailers`.

The internal JWT lives 60 seconds. Portcullis signs it once, for the handshake, and never sends another on the open connection. It is the same token a plain request carries, with the same claims, `enrichmentStatus: "degraded"` included when tower was unreachable.

An `Authorization` header is absent when the handshake's path is exempt (Story 003) and it carries no session or API key portcullis accepts. Treat such a handshake as anonymous.

When your upstream answers `101 Switching Protocols`, portcullis answers the client `101` with your handshake headers, and then relays raw bytes both ways. When your upstream answers anything else, portcullis forwards that response and its status to the client unchanged. When your upstream does not answer within the application's `upstream.timeout`, the client gets `504`; when it cannot be reached, `502`.

### What portcullis refuses before your upstream

Your upstream receives none of these handshakes.

| Handshake | Answer |
|-----------|--------|
| `Origin` not in the application's `cors.origin` and not the application's own origin (its `server.publicUrl`, or a host in its `hosts` on the request's scheme), `null` included | `403`, `{"error":"Forbidden"}` |
| No valid session and no API key on a protected path, from a client that accepts `text/html`, `*/*`, or sends no `Accept` | `302` to the application's login page |
| No valid session and no API key on a protected path, from any other client, such as one sending `Accept: application/json` | `401`, `{"error":"Unauthorized"}` |
| A malformed or refused API key on a protected path | `401` |
| An API key over its rate limit | `429` |
| Tower denies the user access to the application, on a protected path | the status tower decides, with a generic body |
| A host portcullis does not resolve to an application | `404` |

A handshake with no `Origin`, such as a non-browser client's, skips the origin check and goes to the gate. Browsers send cookies on a cross-site handshake and WebSockets have no preflight, so the origin check is what stops another site opening a connection with your user's session.

### What portcullis closes

Portcullis closes both sides when one of these happens.

| Event | What portcullis does |
|-------|----------------------|
| One side closes its connection | It ends the other side too, after giving that side 5 seconds to finish sending |
| A read or write fails on either side | It closes both at once |
| No byte crosses in either direction for the application's `websocket.idleTimeout` | It closes both. The default is 300 seconds ([Portcullis configuration](../operators/portcullis-configuration.md#websocketidletimeout)). |

Portcullis never writes a WebSocket frame of its own. When it closes, it drops the two TCP connections and sends no close frame. A browser client then sees an abnormal closure: `CloseEvent.code` 1006, `wasClean` false, and no reason. An upstream's WebSocket library reports a reset or an unexpected end of stream. So a 1006 after a quiet `websocket.idleTimeout` is the idle timeout doing its job, not a fault: have your client reconnect.

The one case that differs is a close frame one side sends itself. Portcullis relays it like any bytes, so the other side sees a normal close with the sender's code and reason, and its reply crosses back within the 5 seconds before portcullis ends both connections.

### What portcullis does not do

Portcullis keeps an open connection open after the handshake's internal JWT expires, after the session that authenticated it expires, and after the user logs out ([ADR 0115](../../design/adrs/0115-an-open-websocket-through-portcullis-outlives-its-session-and-its-upstream.md)). It does not see a role change on an open connection. It checks nothing after the `101`.

An upstream that does none of the work below serves a connection for as long as it carries traffic, whatever happens to the user's session.

### What your upstream must do

1. Verify the `Authorization: Bearer` token at the handshake, before you answer `101`, against the tenant's JWKS at `https://<tenant-host>/.well-known/jwks.json`. [`clients/README.md`](../../clients/README.md) says which key provider fits your service. The token expires 60 seconds after the handshake: verify it then, and do not verify it again later on the connection.
2. Check the token's `roles` (and `permissions` where they apply) for what the connection may do, and refuse the handshake when they do not allow it. Handle `enrichmentStatus: "degraded"` as the client libraries describe.
3. Check `Origin` yourself too, if your application needs a stricter rule than its `cors.origin`.
4. Keep the connection busy within `websocket.idleTimeout`: have the client or the upstream send a WebSocket ping, or any message, more often than that. Pings and pongs are bytes, so they count. A load balancer in front of portcullis often closes a silent connection sooner, after 60 to 100 seconds.
5. If a user who loses access must lose the connection, have your client renew over HTTP through portcullis at an interval you choose, such as a request to a protected route of your application. Each renewal passes portcullis's gate like any request: after logout or session expiry it is answered `401` or `302`, and when it succeeds your upstream receives a fresh internal JWT with the user's current roles. Close the WebSocket when a renewal fails or its roles no longer allow the connection. Your upstream ties a renewal to its connection itself, for example by the token's `sub` or a connection ID your client sends.
