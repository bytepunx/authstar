---
title: System overview
updated: 2026-12-16
status: active
topics: [all]
---

# System overview

authstar is a multi-tenant authentication, authorization, and billing platform. A tenant brings its own domain, identity providers, and Stripe account; authstar fronts the tenant's applications with a reverse proxy that authenticates users, enriches their session with roles, and forwards billing and analytics events to the services that own them.

The decisions behind every part are in [`../adrs/`](../adrs/README.md). The behaviour each component was built against is in [`../stories/`](../stories/), one folder per component. This page is the map; follow the links before changing a component.

## Parts

```mermaid
flowchart LR
    U[End user] --> P[portcullis]
    O[Operator] --> S[steward]
    A[Tenant admin] --> P
    P --> T[tower]
    P --> W[web]
    P -->|Stripe webhooks| K[keep]
    P -->|auth.* analytics events| L[lookout]
    W --> T
    W --> K
    S --> T
    K -->|entitlement.*| MQ[(RabbitMQ)]
    MQ --> T
    T -->|comms.*| MQ
    MQ --> H[herald]
    L -->|analytics.*| MQ
    MQ --> C[chronicle]
    T --> PG[(Postgres)]
    K --> PG
    H --> PG
    C --> CH[(ClickHouse)]
    SG[signet] -.->|config and secrets| P & T & K & H & L & C & S & W
```

| Component | Path | What it does | Built with | Governing ADRs | Stories |
|-----------|------|--------------|------------|----------------|---------|
| portcullis | `portcullis/` | Reverse proxy and OIDC gate in front of every tenant application. Resolves the tenant from the host, runs the login flow, mints the ES256 internal JWT after tower enriches it, proxies branded pages to web, forwards Stripe webhooks to keep, and posts the auth-funnel events to lookout, fire and forget. | Rust, axum | [ADR-0001](../adrs/0001-claims-enrichment-via-tower.md) [ADR-0002](../adrs/0002-multi-tenant-architecture-and-key-management.md) [ADR-0066](../adrs/0066-portcullis-proxies-branded-pages-to-web.md) [ADR-0086](../adrs/0086-jwks-endpoint-for-internal-jwt-verification.md) [ADR-0091](../adrs/0091-tenant-owned-domains-and-the-authstar-admin-surface.md) [ADR-0095](../adrs/0095-portcullis-forwards-stripe-webhooks-to-keep.md) [ADR-0058](../adrs/0058-analytics-event-shape-corrections.md) | [proxy](../stories/proxy/) |
| tower | `tower/` | Identity and access: tenants, accounts, organizations, applications, role definitions, invites, API keys. Enriches sessions with roles and consumes keep's entitlement events. | Node, Fastify, consequent event sourcing on Postgres | [ADR-0003](../adrs/0003-enrichment-outcome-response-contract.md) [ADR-0018](../adrs/0018-trial-roles-and-keep-boundary.md) [ADR-0090](../adrs/0090-organizations-shared-billing-administration-and-succession.md) [ADR-0098](../adrs/0098-organization-permission-lifecycle.md) [ADR-0100](../adrs/0100-organization-membership-and-open-role-catalog.md) [ADR-0101](../adrs/0101-api-keys.md) [ADR-0103](../adrs/0103-spiffe-scoped-signet-writes-retire-admin-tokens.md) [ADR-0108](../adrs/0108-plan-mappings-grant-roles-granted-roles-is-tower-s-set-in-effect.md) [ADR-0109](../adrs/0109-entitlement-scopes-are-accounts-and-organizations-the-tenant-scope-is-retired.md) | [tower](../stories/tower/) |
| keep | `keep/` | Billing: per-tenant Stripe configuration, checkout and portal sessions, plan mappings from Stripe prices to roles, trials, coupons, usage credentials, webhook handling, and entitlement events to tower. | Node, Fastify, consequent on Postgres, Stripe SDK | [ADR-0041](../adrs/0041-keep-api-surface.md) [ADR-0046](../adrs/0046-tenant-owned-stripe-configuration.md) [ADR-0065](../adrs/0065-portal-upgrade-flow.md) [ADR-0095](../adrs/0095-portcullis-forwards-stripe-webhooks-to-keep.md) [ADR-0110](../adrs/0110-keep-lists-a-tenant-s-active-stripe-prices-at-get-tenants-tenantslug-stripe.md) | [keep](../stories/keep/) |
| herald | `herald/` | Communications: consumes `comms.*` events, decrypts payloads with its rotated keys, sends email, keeps retention. | Node, Fastify, consequent on Postgres | [ADR-0052](../adrs/0052-keep-herald-own-signet-access.md) [ADR-0084](../adrs/0084-herald-actor-boundary-corrections.md) | [herald](../stories/herald/) |
| lookout | `lookout/` | Stateless analytics ingestion: accepts client events and portcullis's server-side `auth.*` events over HTTP, holds the `auth.*` events to ADR-0058, and publishes them to RabbitMQ. | Node, Fastify | [ADR-0058](../adrs/0058-analytics-event-shape-corrections.md) [ADR-0059](../adrs/0059-web-analytics-screens.md) | [lookout](../stories/lookout/) |
| chronicle | `chronicle/` | Analytics storage and reporting: consumes `analytics.*` into ClickHouse and serves auth-funnel, active-user, query, and export reports. | Node, Fastify, ClickHouse | [ADR-0058](../adrs/0058-analytics-event-shape-corrections.md) [ADR-0059](../adrs/0059-web-analytics-screens.md) [ADR-0060](../adrs/0060-activity-feed-and-revenue-summary.md) | [chronicle](../stories/chronicle/) |
| steward | `steward/` | Operator console: tenant search and creation, admin access, applications, role definitions, key rotation. Port-forward only, operator bearer token. | SvelteKit, client rendered | [ADR-0045](../adrs/0045-steward-operator-console.md) [ADR-0062](../adrs/0062-tenant-status-enforcement-and-reactivation.md) | [steward](../stories/steward/) |
| web | `web/` | Tenant admin app behind portcullis, hosted pages (OAuth provider select, signup, the upgrade page), and embeddable Web Components for end users. | SvelteKit, Tailwind | [ADR-0049](../adrs/0049-web-admin-information-architecture.md) [ADR-0065](../adrs/0065-portal-upgrade-flow.md) [ADR-0061](../adrs/0061-web-overview-screen.md) [ADR-0066](../adrs/0066-portcullis-proxies-branded-pages-to-web.md) [ADR-0071](../adrs/0071-self-service-widget-data-access.md) [ADR-0099](../adrs/0099-hosted-tenant-brandable-ui-surfaces.md) | [web](../stories/web/) |
| clients | `clients/` | Client SDKs for applications that verify the internal JWT: the published `@bytepunx/authstar-core` and Fastify plugin, which also call tower, the Express, Hono, Koa, and NestJS packages (`@bytepunx/authstar-express`, `-hono`, `-koa`, `-nestjs`), not yet published, and the Rust crate `authstar-client`, with an axum layer, not yet published. | TypeScript, npm workspaces; Rust, cargo | [ADR-0101](../adrs/0101-api-keys.md) | none |
| chart | `chart/` | Helm chart `authstar` for the whole platform, kept in this repository, and the signet-provisioning hook that bootstraps every service's config and secrets and makes the signet policy grants herald's and tower's cross-service writes need; aggregates per-service signet manifests. Signet is a prerequisite it never installs; its coordinates are set once under `global`. | Helm, Node hook | [ADR-0103](../adrs/0103-spiffe-scoped-signet-writes-retire-admin-tokens.md) [ADR-0104](../adrs/0104-helm-chart-and-provisioning-hook.md) [ADR-0120](../adrs/0120-the-chart-s-hook-merges-each-service-s-values-into-the-config-signet-holds.md) [ADR-0105](../adrs/0105-signet-manifest-and-aggregated-onboarding-spec.md) [ADR-0118](../adrs/0118-the-authstar-chart-lives-in-this-repository-under-chart-named-authstar-and.md) | [chart](../stories/chart/) |
| integration | `integration/` | Disposable k3d cluster bring-up, placeholder secrets and config pushed to signet from the checkout, Kubernetes manifests, and the scripted golden-path scenario across all eight services. | Shell, kluster, signet, Node | [ADR-0005](../adrs/0005-kluster-for-local-development-and-testing.md) [ADR-0097](../adrs/0097-cloudflared-tunnel-credentials-via-signet.md) | none |

## Cross-cutting

| Concern | How | ADRs |
|---------|-----|------|
| Configuration and secrets | Every service bootstraps from signet with a SPIFFE workload identity; tenant data lives in tenant namespaces, service data in service scopes. A bundle change restarts the service into a fresh fetch under signet's restart lock; in tower, herald, keep, chronicle, and portcullis a restart supervisor, the container's PID 1, starts the server again in the same container. | [ADR-0004](../adrs/0004-signet-for-configuration-and-secrets.md) [ADR-0117](../adrs/0117-tower-herald-and-keep-run-a-restart-supervisor-as-pid-1-that-starts-the-server.md) [ADR-0121](../adrs/0121-chronicle-and-portcullis-run-a-restart-supervisor-as-pid-1-too-so-neither.md) [ADR-0007](../adrs/0007-signet-tenant-namespace-mapping.md) [ADR-0009](../adrs/0009-tenant-data-via-syncbundle-no-github.md) [ADR-0102](../adrs/0102-signet-precedence-and-fallback-scope.md) [ADR-0103](../adrs/0103-spiffe-scoped-signet-writes-retire-admin-tokens.md) |
| Service identity | SPIRE issues X.509 SVIDs; portcullis calls tower over mTLS. Chronicle, herald, keep, steward, and web verify tower's SVID against the SPIRE trust bundle and the trust domain, for tower's origin alone; every other call keeps Node's default verification. Herald, keep, and tower dial their signet GitOps writes with `dialWorkloadGitOps` once per write and close the connection after it, because the SVID a dial fetches is never renewed: a connection held from startup outlives its SVID (I-0077). For the same reason chronicle, herald, keep, and tower dial signet afresh for each watch and lock stream of their restart wait (`src/lib/signet-restart-client.ts`), and close the startup dial after the bundle fetch: signet-client's own `waitForRestart` re-opens its watch on the startup client, which presents the expired SVID (S-0099; each service's `TESTING.md`: [chronicle](../../chronicle/TESTING.md), [herald](../../herald/TESTING.md), [keep](../../keep/TESTING.md), [tower](../../tower/TESTING.md)). Portcullis needs neither: the Rust `signet-client` 0.7.2's `dial_workload` backs its channel with a `spiffe::X509Source`, which renews the SVID. Web, steward, and lookout close their dial after the startup fetch and hold no signet channel. | [ADR-0008](../adrs/0008-rabbitmq-identity-without-native-spiffe.md) [ADR-0113](../adrs/0113-node-services-verify-tower-s-certificate-against-the-spire-trust-bundle-and-its.md) |
| Messaging | One RabbitMQ topic exchange per domain: `authstar` for entitlements and comms, `analytics` for events, on one vhost. The chart makes no vhost or users: the operator makes one user per service that connects (chronicle, herald, keep, lookout, tower), and the chart's hook connects with each service's URL before it writes any bundle, failing the install on the first refused. | [ADR-0006](../adrs/0006-rabbitmq-as-message-broker.md) [ADR-0012](../adrs/0012-rabbitmq-user-provisioning-job.md) [ADR-0119](../adrs/0119-the-chart-provisions-no-rabbitmq-vhost-or-users-they-are-an-install.md) |
| Databases | Tower, keep, and herald each have their own Postgres database. Chronicle has a ClickHouse database and creates its own tables. The chart's database Job runs before the signet hook on every install and upgrade. It creates any database that is missing, or with `databases.create: false` it only checks for them, using admin credentials from a Secret the operator creates ([chart README](../../chart/README.md#database-job-pre-install--pre-upgrade)). The chart also schedules keep's pricing sync and herald's retention purge as CronJobs. Each runs on its own service's image and identity. | [ADR-0029](../adrs/0029-herald-payload-retention.md) |
| Internal JWT | Portcullis mints an ES256 token per request, keyed per tenant, published at the tenant's JWKS URL; web and the SDKs verify it. | [ADR-0086](../adrs/0086-jwks-endpoint-for-internal-jwt-verification.md) [ADR-0091](../adrs/0091-tenant-owned-domains-and-the-authstar-admin-surface.md) |
| Local environment | One k3d cluster via kluster, from `integration/kluster.yaml`, whose shared signet, RabbitMQ, Postgres, ClickHouse, and Dex every namespace uses. flai deploys each story in review into its own namespace, with its own vhost, prefixed databases, and signet bundles, and promotes main into `authstar`, through the `kluster:` block's scripts ([integration/README.md](../../integration/README.md)). That deploy installs the chart with `integration/values/kluster.yaml`, and is the one way this repository stands the stack up. `scripts/kluster-signet-push.mjs` builds each namespace's bundles from the checkout as the chart's values, and the chart's hook writes them through `SyncBundle`; no git repository is registered with signet, so a branch's change to `integration/config/authstar/*.yaml` reaches the cluster on its next deploy. | [ADR-0005](../adrs/0005-kluster-for-local-development-and-testing.md) |
| Release artifacts | A component tag `<name>/vX.Y.Z` publishes that service's image as `docker.io/bytepunx/authstar-<name>:vX.Y.Z`, and `hook/vX.Y.Z` the chart's hook image as `docker.io/bytepunx/authstar-chart-hook:vX.Y.Z`, through `release-images.yml`; `ci.yml`'s `:latest` push on main stays for the harnesses ([release.md](release.md)). | |

## State on 2026-10-21

The components were imported into this repository on 2026-09-23. What is known to be missing or wrong, and the epics that carry it:

- The repository move was unfinished: no remote, uncommitted scaffolding, per-component CI orphaned. Epic [E-0001](../../wip/kanban/epics/E-0001-complete-the-monorepo-move.md).
- Billing has no full front door. The hosted upgrade page at `/_authstar/upgrade` now exists: portcullis proxies it to web behind the auth gate, web lists the tenant's active plan mappings and creates a Stripe Checkout session through keep, and any signed-in account of the tenant may list those mappings ([ADR-0112](../adrs/0112-any-signed-in-caller-of-a-tenant-may-list-its-active-plan-mappings-every-other.md)). The integration harness's golden path drives it through a Stripe test-mode checkout, `checkout.session.completed`, and tower's grant of the plan's role (step 4c, `integration/README.md`), after setting keep's Stripe test key through web's billing settings form, which keep writes to its own signet bundle at `secrets/<namespace>/<service>/` (S-0052). Nothing calls portal sessions. Epic [E-0002](../../wip/kanban/epics/E-0002-billing-end-to-end-with-loci-as-the-first-paying-tenant.md); the semantics are decided in ADR-0107 to ADR-0109.
- The analytics pipeline carries portcullis's auth-funnel events: login succeeded, login failed with ADR-0058's reason, signup completed, and logout reach lookout and chronicle (S-0010). The golden path counts its own Dex login in the report it reads through portcullis. Chronicle now verifies the ES256 internal JWT portcullis mints, per tenant against the tenant's JWKS with the domain resolved through tower, as web and the SDKs do; its shared secret is gone (S-0009). Epic [E-0003](../../wip/kanban/epics/E-0003-analytics-pipeline-carries-real-events.md).
- Web's navigation names eight sections and four have routes: Overview, Applications, Billing, and Analytics. The Overview shows three tiles, each only with its permission: Active Users from chronicle, Revenue Summary from keep, and Recent Activity from tower's feed alone, since keep and herald serve no activity route. Each tile shows unavailable on its own when its source fails. Analytics charts chronicle's auth funnel and active users; Explore, CSV export, and "data as of" are not built (S-0012). Steward has no dashboard or chart. Epic [E-0004](../../wip/kanban/epics/E-0004-dashboards-in-web-and-steward-show-what-the-platform-is-doing.md).

## Principles

- Tenants own their domains, providers, and Stripe credentials; authstar never holds platform-wide Stripe keys.
- Keep is the source of truth for subscription state; tower materializes roles from keep's events; portcullis reads tower, never keep.
- A customer is an account or an organization, never the tenant itself ([ADR-0109](../adrs/0109-entitlement-scopes-are-accounts-and-organizations-the-tenant-scope-is-retired.md)). Seat limits live on organizations.
- A plan mapping's `roles` are what a Stripe price grants; tower's `grantedRoles` is the set in effect from any source. Degrade removes the plan's roles and nothing else ([ADR-0108](../adrs/0108-plan-mappings-grant-roles-granted-roles-is-tower-s-set-in-effect.md)).
- Keep's subscription status mirrors Stripe's. Plan roles are revoked only when Stripe's retry window ends or the tenant's attempt threshold is reached, and restored when payment succeeds ([ADR-0107](../adrs/0107-keep-mirrors-stripe-s-subscription-status-and-degrades-plan-roles-after-a-grace.md)).
- Every secret reaches a service through signet, never through an image or a manifest.
- Files are the database for design and work: this folder and `wip/` are kept true as the system changes.
