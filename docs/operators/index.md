---
title: Operators guide
updated: 2026-12-22
status: draft
---

# authstar for operators

## Install

[Install authstar beside signet](install.md) takes a new installation from an empty cluster to a user signing in through portcullis to a registered application: the prerequisites, signet's bootstrap for the project, the chart's install from its registry, and the first tenant. The chart's own reference is [`chart/README.md`](../../chart/README.md).

## Configuration

One page per service lists every setting it reads, where it comes from, and its default.

- [Chronicle configuration](chronicle-configuration.md)
- [Portcullis configuration](portcullis-configuration.md)

### Settings by kind

| Kind | Service | Settings | Details |
|------|---------|----------|---------|
| Argument | chronicle | none | |
| Environment variable | chronicle | `SIGNET_ADDR`, `SIGNET_NAMESPACE`, `SIGNET_TRUST_DOMAIN`, `SIGNET_SERVICE`, `SIGNET_ADMIN_ADDR`, `SPIFFE_ENDPOINT_SOCKET`, `PORT`, `LOG_LEVEL`; with no `SIGNET_ADDR`, every `CHRONICLE_*` setting | [Process and bootstrap variables](chronicle-configuration.md#process-and-bootstrap-variables), [Settings](chronicle-configuration.md#settings) |
| Stored configuration (signet) | chronicle | `clickhouseUrl`, `clickhouseUsername`, `clickhouseDatabase`, `towerBaseUrl`, `retentionMonths`, `maxDateRangeDays`, `queryTimeoutMs`, `rateLimitMax`, `rateLimitWindowMs` | [Settings](chronicle-configuration.md#settings) |
| Stored secret (signet) | chronicle | `clickhousePassword`, `rabbitmqUrl` | [Settings](chronicle-configuration.md#settings) |
| Stored configuration (signet) | portcullis | `webUpstream`, `towerUpstream`, `keepUpstream`, `lookoutUpstream` | [Upstreams](portcullis-configuration.md#upstreams) |
| Stored configuration (signet), per application | portcullis | `websocket.idleTimeout` | [`websocket.idleTimeout`](portcullis-configuration.md#websocketidletimeout) |
| Environment variable | web | `SIGNET_ADDR`, `SIGNET_NAMESPACE`, `SIGNET_TRUST_DOMAIN`, `SIGNET_SERVICE`; with no `SIGNET_ADDR`, `TOWER_BASE_URL`, `KEEP_BASE_URL`, `CHRONICLE_BASE_URL`, `INTERNAL_JWT_JWKS_URL` | [Web's backend URLs](#webs-backend-urls) |
| Stored configuration (signet) | web | `towerBaseUrl`, `keepBaseUrl`, `chronicleBaseUrl`, `internalJwtJwksUrl` | [Web's backend URLs](#webs-backend-urls) |
| Tenant setting (keep API) | keep | `paymentFailureAttempts` | [Keep's tenant billing settings](#keeps-tenant-billing-settings) |
| Chart value (Helm) | all, and the chart's hook and Database Job | `global.*`, `hook.*`, `databases.*`, `imageTags`, and each service's `<service>.*`, its `secrets` included | [Install authstar beside signet](install.md), [`chart/README.md`](../../chart/README.md), [`chart/values.yaml`](../../chart/values.yaml) |
| Kubernetes Secret, made by the operator | the chart's hook and Database Job, and image pulls | `signet-admin-token` (`hook.adminTokenSecretRef`), `authstar-database-admin` (`databases.adminSecretRef`), `dockerhub-credentials` (`imagePullSecretName`) | [Install authstar beside signet](install.md), [`chart/README.md`](../../chart/README.md) |
| Repository secret (GitHub Actions) | `publish-java.yml`, the Java client's publish | `MAVEN_CENTRAL_USERNAME`, `MAVEN_CENTRAL_PASSWORD`, `MAVEN_GPG_PRIVATE_KEY`, `MAVEN_GPG_PASSPHRASE` | [Publishing the Java libraries to Maven Central](#publishing-the-java-libraries-to-maven-central) |

### Web's backend URLs

Web reads each URL from plain environment variables while `SIGNET_ADDR` is unset, and only from its signet bundle (`<SIGNET_NAMESPACE>/<SIGNET_SERVICE>`, service `web` by default) once it is set ([ADR 0102](../../design/adrs/0102-signet-precedence-and-fallback-scope.md)). With `SIGNET_ADDR` set, a bundle missing any of these keys stops web at startup, naming the key; web never falls back to the environment variable.

| Bundle key | Environment variable | Default without signet | What web calls there |
|------------|----------------------|------------------------|----------------------|
| `towerBaseUrl` | `TOWER_BASE_URL` | `http://tower.internal:3000` | Tower's API |
| `keepBaseUrl` | `KEEP_BASE_URL` | `http://keep.internal:3000` | Keep's billing API |
| `chronicleBaseUrl` | `CHRONICLE_BASE_URL` | `http://chronicle.internal:3000` | Chronicle's reporting API, for the Overview's Active Users tile and the Analytics section, with the request's internal JWT |
| `internalJwtJwksUrl` | `INTERNAL_JWT_JWKS_URL` | none: each tenant's own JWKS | One fixed JWKS for verifying the internal JWT |

### Keep's tenant billing settings

Each tenant sets these through keep's `stripe-config` API, beside its Stripe keys. Keep stores them in its own signet bundle, so they survive a restart.

| Setting | Type | Default | Effect |
|---------|------|---------|--------|
| `paymentFailureAttempts` | integer, 1 or more | `3` | The failed attempts on one invoice at which keep removes the plan's roles ([ADR 0107](../../design/adrs/0107-keep-mirrors-stripe-s-subscription-status-and-degrades-plan-roles-after-a-grace.md)). Below it, Stripe keeps retrying and users keep their access. Keep removes the roles sooner when Stripe marks the subscription `unpaid` or `canceled`. It grants them again on a paid invoice once the subscription is `active` or `trialing`; a `canceled` subscription stays without them. |

A caller with `billing:manage` sets it, alone or beside the two Stripe secrets:

```http
PATCH /tenants/{tenantSlug}/stripe-config
Content-Type: application/json

{"paymentFailureAttempts": 1}
```

`GET /tenants/{tenantSlug}/stripe-config` returns `configured` and the value in effect, `3` for a tenant that never set it, and 404 for a tenant that has set neither its Stripe keys nor the threshold. A value of `0` or a fraction is refused with 400.

#### Setting the Stripe keys

A `PATCH` that carries `secretKey` and `webhookSecret` checks the secret key with one cheap Stripe call before keep stores either. Keep answers one of three ways, and stores nothing unless the check passes:

| Stripe's answer to the check | Keep answers | Body | Web's billing settings form shows |
|------------------------------|--------------|------|-----------------------------------|
| Accepted the key | 200 | `configured` and `paymentFailureAttempts` | the saved settings |
| Refused the key: an authentication error, HTTP 401 | 400 | `{"error":"stripe secret key failed validation"}` | `keep rejected this key -- check it against the tenant's actual Stripe account and try again` |
| No answer, or any other error: timeout, connection or TLS failure, rate limit, 5xx | 502 | `{"error":"could not reach stripe to check the secret key; nothing was stored, try again"}` | `keep could not reach Stripe to check this key -- nothing was saved, try again in a moment` |

For a 400 or a 502, keep logs one warn line with the message `stripe secret key check did not pass`. Its fields say which it was and what Stripe said; the key is never logged:

| Field | Value |
|-------|-------|
| `tenantSlug` | the tenant |
| `outcome` | `rejected` for the 400, `failed` for the 502 |
| `stripeErrorType` | the Stripe SDK's error class, such as `StripeAuthenticationError` or `StripeConnectionError` |
| `stripeErrorCode` | Stripe's error `code`, when it gave one |
| `stripeStatusCode` | Stripe's HTTP status, absent when Stripe never answered |

A 502 means the key was not checked: retry it once Stripe is reachable from keep's pod. A 400 means Stripe refused the key: check it against the tenant's Stripe account.

### Report records with the retired tenant scope

Keep no longer accepts or publishes the `{tenant}` scope ([ADR 0109](../../design/adrs/0109-entitlement-scopes-are-accounts-and-organizations-the-tenant-scope-is-retired.md)). Records written before that keep it. To list them, run this in keep's image with its normal signet environment:

```sh
npm run report:tenant-scope
```

It prints one JSON line per customer, subscription, trial, dispute, or refund that still has `{tenant}` scope, and changes none of them. It finds tenants from keep's bundle. Name more tenant slugs after `--`, as in `npm run report:tenant-scope -- acme`.

Start here.

## Publishing the client packages to npm

Each TypeScript client package under `clients/typescript` is published to npm by its own workflow, started by the release tag release-please makes for it. The workflow authenticates with npm Trusted Publishing: npm trusts the workflow's GitHub OIDC token, so the repository stores no npm token. npm accepts that token only from the repository and workflow file registered as the package's trusted publisher on npmjs.com. Registering it is the operator's step, once per package, by an owner of the `@bytepunx` scope ([D-0006](../../design/digest/D-0006-archiving-the-old-per-component-authstar-repositories-and-re-registering-npm.md)).

| Package | Release tag | Workflow file | State on npm |
|---------|-------------|---------------|--------------|
| `@bytepunx/authstar-core` | `core-v*` | `publish-core.yml` | Published; its publisher names `bytepunx/authstar-clients` and must be registered again |
| `@bytepunx/authstar-fastify` | `fastify-v*` | `publish-fastify.yml` | Published; its publisher names `bytepunx/authstar-clients` and must be registered again |
| `@bytepunx/authstar-express` | `express-v*` | `publish-express.yml` | Not yet published |
| `@bytepunx/authstar-hono` | `hono-v*` | `publish-hono.yml` | Not yet published |
| `@bytepunx/authstar-koa` | `koa-v*` | `publish-koa.yml` | Not yet published |
| `@bytepunx/authstar-nestjs` | `nestjs-v*` | `publish-nestjs.yml` | Not yet published |

For each package, on npmjs.com, open the package's settings, add a trusted publisher of type GitHub Actions, and give it:

- Organization or user: `bytepunx`
- Repository: `authstar`
- Workflow filename: the package's workflow file from the table, such as `publish-express.yml`
- Environment: none

npm offers the trusted-publisher setting only on a package that exists already. A package not yet published needs its first version published once by an owner from their own machine, with their own npm login:

1. Check out the package's release tag, such as `express-v0.1.0`.
2. In `clients/typescript`, run `npm ci`, then `npm run build -w core`.
3. In the package's folder, run `npm run build`, `npm test`, and `npm publish --access public`.
4. Register the trusted publisher as above.

Every later release publishes from its workflow. A workflow run that failed for want of the publisher can be run again for its tag: dispatch the workflow with `--ref <tag>`, as `gh workflow run publish-express.yml --ref express-v0.1.0`.

## Publishing the Rust client crate to crates.io

The Rust client crate, `authstar-client` in `clients/rust`, is published to crates.io by `publish-rust.yml`, started by its release tag `rust-v*`, which release-please makes for its `rust` component. The workflow tests the crate, then runs `cargo publish`. It authenticates with crates.io Trusted Publishing, as the npm workflows do, unless the repository secret `CARGO_REGISTRY_TOKEN` is set, which it then publishes with.

crates.io offers a trusted publisher only on a crate that exists already, and the crate has never been published. The operator's steps, once:

1. Sign in to crates.io with the GitHub account that is to own the crate. Its first publisher becomes its owner; add other owners afterwards with `cargo owner --add`.
2. Under Account Settings, API Tokens, make a token with the `publish-new` and `publish-update` scopes, limited to the crate `authstar-client`, with a short expiry.
3. Publish the first version, either way:
   - set the token as the repository secret `CARGO_REGISTRY_TOKEN` and let the workflow publish on the first `rust-v*` tag, or dispatch it for that tag with `gh workflow run publish-rust.yml --ref <tag>`
   - or, from your own machine, check out the tag and run `cargo publish --locked` in `clients/rust` with the token in `CARGO_REGISTRY_TOKEN`
4. On the crate's page on crates.io, under Settings, Trusted Publishing, add a GitHub publisher with:
   - Repository owner: `bytepunx`
   - Repository name: `authstar`
   - Workflow filename: `publish-rust.yml`
   - Environment: none
5. Delete the repository secret `CARGO_REGISTRY_TOKEN` and revoke the token on crates.io. Every later release publishes through the trusted publisher.

## Publishing the Go module

The Go module `github.com/bytepunx/authstar/clients/go` needs no registry account, no secret, and no setup. A Go module is published by its tag in this repository: release-please tags each release `clients/go/vX.Y.Z`, the form the Go toolchain needs for a module in the `clients/go` directory, and the first release is `clients/go/v0.1.0`. The tag starts `publish-go.yml`, which tests the module at the tag and asks the Go module proxy, `proxy.golang.org`, for that version, so the proxy lists it at once rather than on its first user's request; pkg.go.dev reads it from the proxy. A run that failed can be run again for its tag: `gh workflow run publish-go.yml --ref clients/go/v0.1.0`.

## Publishing the Elixir library to Hex

The Elixir library, `authstar_client` in `clients/elixir`, is published to Hex by `publish-elixir.yml`, started by its release tag `elixir-v*`, which release-please makes for its `elixir` component. The workflow checks that the tag matches `mix.exs`'s version, tests the library, then runs `mix hex.publish --yes`, which publishes the package and its docs to HexDocs. Hex has no trusted publishing, so it authenticates with the repository secret `HEX_API_KEY`. The name `authstar_client` was free on Hex on 2026-12-18.

The operator's steps, once:

1. Check that the name is still free: `https://hex.pm/api/packages/authstar_client` answers 404 while it is.
2. Sign in to hex.pm with the account that is to own the package, or make one with `mix hex.user register`. The first publisher becomes the owner; add other owners afterwards with `mix hex.owner add authstar_client <email>`. To have an organization own it instead, transfer it after the first publish with `mix hex.owner transfer`.
3. Under Dashboard, Keys, make a key with the `api:write` permission, named for this repository.
4. Store it as the repository secret `HEX_API_KEY`: `gh secret set HEX_API_KEY --repo bytepunx/authstar`.
5. The first `elixir-v*` tag publishes the first version. A run that failed for want of the secret can be run again for its tag: `gh workflow run publish-elixir.yml --ref elixir-v0.1.0`.

The key stays in the secret for every later release. Revoke it on hex.pm and set a new one to rotate it.

## Publishing the Python package to PyPI

The Python package, `authstar-client` in `clients/python`, is published to PyPI by `publish-python.yml`, started by its release tag `python-v*`, which release-please makes for its `python` component. The workflow checks that the tag matches `pyproject.toml`'s version, tests the package, builds its sdist and wheel, then publishes them from a job in the GitHub environment `pypi`. It authenticates with PyPI Trusted Publishing, so the repository stores no PyPI token. The package is not yet published; the name `authstar-client` was free on PyPI on 2026-12-22.

PyPI takes a pending publisher for a project that does not exist yet, so the first version publishes from the workflow too. The operator's steps, once:

1. Check that the name is still free: `https://pypi.org/pypi/authstar-client/json` answers 404 while it is.
2. Sign in to pypi.org with the account that is to own the project. The account that registers the pending publisher owns the project once it is published; add other owners afterwards under the project's Collaborators.
3. Under Your account, Publishing, add a pending publisher of type GitHub with:
   - PyPI project name: `authstar-client`
   - Owner: `bytepunx`
   - Repository name: `authstar`
   - Workflow name: `publish-python.yml`
   - Environment name: `pypi`
4. In the repository's settings, under Environments, create the environment `pypi`: `gh api -X PUT repos/bytepunx/authstar/environments/pypi`. Add required reviewers or a tag rule there if publishes should wait for approval.
5. The first `python-v*` tag publishes the first version. A run that failed for want of the publisher can be run again for its tag: `gh workflow run publish-python.yml --ref python-v0.1.0`.

Once the project exists, the pending publisher becomes its trusted publisher, and every later release publishes through it.

## Publishing the Java libraries to Maven Central

The Java libraries in `clients/java` are published to Maven Central by `publish-java.yml`, started by their release tag `java-v*`, which release-please makes for its `java` component and which sets the version in every `pom.xml`. One release publishes four artifacts at one version under the group `io.github.bytepunx`: `authstar-client`, `authstar-client-servlet`, `authstar-client-spring-boot-starter`, and their parent POM, `authstar-client-parent`, which each of the three names. The workflow checks that the tag matches the parent `pom.xml`'s version, runs `mvn verify`, then runs `mvn -Prelease deploy`: the `release` profile adds a sources and a javadoc jar to each artifact, signs every file with GPG, and uploads the bundle through the Central Portal, which publishes it once it validates. The step waits until Central has published it, so a release that does not reach Central fails the run.

Maven Central has no trusted publishing. The workflow authenticates with a Central Portal user token and signs with a GPG key, held in four repository secrets:

| Secret | Holds |
|--------|-------|
| `MAVEN_CENTRAL_USERNAME` | The user token's username |
| `MAVEN_CENTRAL_PASSWORD` | The user token's password |
| `MAVEN_GPG_PRIVATE_KEY` | The signing key's private key, ASCII-armored |
| `MAVEN_GPG_PASSPHRASE` | The signing key's passphrase |

What Central publishes is permanent: a published version can never be removed or replaced, and the coordinates stay the project's. The operator's steps, once:

1. Make an account on the Central Portal, `https://central.sonatype.com`.
2. Verify the namespace `io.github.bytepunx`. Under Namespaces, add it; the portal answers a verification key. Make a public repository named after that key under the GitHub organization `bytepunx`, then press Verify. Once the namespace shows verified, delete the repository.
3. Make the signing key, with a passphrase: `gpg --full-generate-key`, choosing an RSA key of 4096 bits or an ed25519 key. Publish its public key to a keyserver Central reads, `gpg --keyserver keyserver.ubuntu.com --send-keys <key id>`, or upload it to `keys.openpgp.org` and confirm its address there.
4. Under the account's settings on the Central Portal, generate a user token. It answers a username and a password, shown once.
5. Store the four secrets, from the shell that holds the key:

   ```sh
   gh secret set MAVEN_CENTRAL_USERNAME --repo bytepunx/authstar
   gh secret set MAVEN_CENTRAL_PASSWORD --repo bytepunx/authstar
   gpg --armor --export-secret-keys <key id> | gh secret set MAVEN_GPG_PRIVATE_KEY --repo bytepunx/authstar
   gh secret set MAVEN_GPG_PASSPHRASE --repo bytepunx/authstar
   ```

6. The first `java-v*` tag publishes the first version. A run that failed for want of a secret, or of the namespace, can be run again for its tag: `gh workflow run publish-java.yml --ref java-v0.1.0`. The deployment and its validation are listed under Deployments on the Central Portal.

The secrets stay for every later release. To rotate the token, revoke it on the Central Portal and set the two token secrets again. To rotate the key, publish the new public key and set the two key secrets again; signatures already published stay valid.

## Publishing the .NET packages to NuGet

The .NET packages, `Authstar.Client` and `Authstar.Client.AspNetCore` in `clients/dotnet`, are published to NuGet by `publish-dotnet.yml`, started by their release tag `dotnet-v*`, which release-please makes for its `dotnet` component; the two always release together at the one version in `clients/dotnet/Directory.Build.props`. The workflow checks that the tag matches that version, tests both packages, packs them with their symbol packages, then pushes them from a job in the GitHub environment `nuget`. It authenticates with NuGet Trusted Publishing: `NuGet/login` exchanges the job's GitHub OIDC token for a short-lived API key, so the repository stores no NuGet key. Both IDs were free on NuGet on 2026-12-22.

The operator's steps, once:

1. Check that the IDs are still free: `https://api.nuget.org/v3-flatcontainer/authstar.client/index.json` and `https://api.nuget.org/v3-flatcontainer/authstar.client.aspnetcore/index.json` answer 404 while they are.
2. Sign in to nuget.org with the account, or the organization, that is to own both packages. The account the trusted publishing policy belongs to owns what it pushes; add other owners afterwards under each package's Manage Owners.
3. Optionally, reserve the ID prefix `Authstar.` for that account, so no one else can publish an ID starting with it: NuGet grants a prefix reservation on request, as its documentation on ID prefix reservation says.
4. Under the account's Trusted Publishing, add a policy of type GitHub Actions with:
   - Repository owner: `bytepunx`
   - Repository: `authstar`
   - Workflow file: `publish-dotnet.yml`
   - Environment: `nuget`
5. Store the nuget.org user name that owns the policy, not its email, as the repository variable `NUGET_USER`: `gh variable set NUGET_USER --repo bytepunx/authstar --body <user>`.
6. In the repository's settings, under Environments, create the environment `nuget`: `gh api -X PUT repos/bytepunx/authstar/environments/nuget`. Add required reviewers or a tag rule there if publishes should wait for approval.
7. The first `dotnet-v*` tag publishes the first version. A run that failed for want of the policy can be run again for its tag: `gh workflow run publish-dotnet.yml --ref dotnet-v0.1.0`.

Where the account cannot use trusted publishing, make an API key on nuget.org scoped to Push for the two IDs, or the `Authstar.*` glob, store it as the repository secret `NUGET_API_KEY`, and replace the workflow's `NuGet/login` step with that secret.

## Publishing the Ruby gem to RubyGems

The Ruby gem, `authstar-client` in `clients/ruby`, is published to RubyGems.org by `publish-ruby.yml`, started by its release tag `ruby-v*`, which release-please makes for its `ruby` component and which sets `VERSION` in `lib/authstar/client/version.rb`. The workflow checks that the tag matches that version, runs the gem's tests and rubocop on its minimum Ruby, 3.3, builds the gem, then pushes it from a job in the GitHub environment `rubygems`. It authenticates with RubyGems Trusted Publishing, so the repository stores no RubyGems API key. The gem is not yet published, and no story has checked that the name is free.

RubyGems.org takes a pending trusted publisher for a gem that does not exist yet, so the first version publishes from the workflow too. The operator's steps, once:

1. Check that the name is still free: `https://rubygems.org/api/v1/gems/authstar-client.json` answers 404 while it is.
2. Sign in to rubygems.org with the account that is to own the gem, with multi-factor authentication on: the gemspec sets `rubygems_mfa_required`. The account that registers the pending publisher owns the gem once it is published; add other owners afterwards with `gem owner authstar-client --add <email>`.
3. Under Settings, Trusted Publishers, add a pending trusted publisher of type GitHub Actions with:
   - Gem name: `authstar-client`
   - Repository owner: `bytepunx`
   - Repository name: `authstar`
   - Workflow filename: `publish-ruby.yml`
   - Environment: `rubygems`
4. In the repository's settings, under Environments, create the environment `rubygems`: `gh api -X PUT repos/bytepunx/authstar/environments/rubygems`. Add required reviewers or a tag rule there if publishes should wait for approval.
5. The first `ruby-v*` tag publishes the first version. A run that failed for want of the publisher can be run again for its tag: `gh workflow run publish-ruby.yml --ref ruby-v0.1.0`.

Once the gem exists, the pending publisher becomes its trusted publisher, and every later release publishes through it. What RubyGems.org publishes stays: a version can be yanked, but its number is never used again.

## The dashboard

`flai dashboard` runs the system-flow dashboard for this project, and `flai serve` on the host connects it to the project. A release of flai with the published dashboard image runs as it is: flai checks that the image is on a signed digest list, and flai and the dashboard check each other's release stamp when they connect.

### Unsigned builds

A flai built from source carries no release stamp, and a dashboard image built locally is on no signed list. Both are refused by default. Allow them on purpose, for development builds only:

| Where | How | What it covers |
|-------|-----|----------------|
| The host's flai configuration | `flai config set dashboard.allow_unsigned true` | Every project that flai serves |
| `system-flow.yaml` | `dashboard.allow_unsigned: true`, or `false` | This project, over the host's setting |
| One start of the dashboard | `flai dashboard --allow-unsigned` | That start only; writes nothing |

With it, `flai serve` dials a dashboard image on no signed list and accepts a dashboard with no stamp. `flai dashboard` starts the container with `FLAIOVER_ALLOW_UNSIGNED=1`, so the dashboard accepts a flai with no stamp. A restart keeps it. A stamp that does not verify, or names another component, is still refused, and both sides still prove the agent credential.

It is shown, never silent:

- A banner on every dashboard page, headed `unsigned allowed: flai`, `unsigned allowed: dashboard`, or `unsigned allowed: flai and dashboard`, the sides with no release stamp.
- `unsigned allowed: <sides>` in `flai serve status`, `flai host status`, and `flai dashboard status`.
- One `warn` per connection in flai serve's log, `connection allowed unsigned`.

A release of flai with the published dashboard image needs no allowance and shows none of these.
