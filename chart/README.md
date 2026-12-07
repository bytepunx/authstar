# authstar chart

A single Helm chart that deploys all eight authstar services --
`chronicle`, `herald`, `keep`, `lookout`, `portcullis`, `steward`, `tower`,
`web` -- and, via a `pre-install,pre-upgrade` hook Job, provisions each
service's plain config (merged in with `PutServiceConfig`) and secrets (`SyncBundle`) in
[signet](https://github.com/bytepunx/signet) before the services' own pods
start. The same hook makes the signet policy grants herald's and tower's
cross-service writes need (see [Signet policy grants](#signet-policy-grants)).

The chart lives in this repository under `chart/` and is named `authstar`
([ADR 0118](../design/adrs/0118-the-authstar-chart-lives-in-this-repository-under-chart-named-authstar-and.md)).
See [ADR 0104](../design/adrs/0104-helm-chart-and-provisioning-hook.md)
and [Story 001](../design/stories/chart/001-chart-layout-and-provisioning-hook.md)
for the design this chart implements.

To install authstar from an empty cluster, prerequisites and signet's
bootstrap included, follow the step-by-step guide,
[docs/operators/install.md](../docs/operators/install.md). This README is the
chart's reference.

## What this chart does NOT do

- It does not install or manage signet, and declares no dependency on it.
  Signet is a prerequisite: install it first, from signet's own chart, and
  give its coordinates once under `global` in `values.yaml` (ADR 0118). One
  signet per cluster serves several projects, each in its own signet
  namespace.
- It does not template a `Namespace` -- the target namespace must already
  exist (created by the operator, or by whatever addon/GitOps tooling wires
  this chart in, e.g. a kluster addon).
- It does not template any of the three Secrets it depends on
  (`imagePullSecretName`, `hook.adminTokenSecretRef`,
  `databases.adminSecretRef`) -- you create those once, out of band, before
  installing or upgrading.
- It does not install Postgres or ClickHouse. It makes, or checks, only the
  services' databases on servers you run. See
  [Database Job](#database-job-pre-install--pre-upgrade).
- It does not provide a kluster addon entry. Moving kluster's own `authstar`
  profile onto the published chart is kluster's change, outside this
  repository. See [kluster addon](#kluster-addon).
- It does not provision a RabbitMQ vhost or users. They are a prerequisite
  you make before installing, which the hook checks
  ([ADR-0119](../design/adrs/0119-the-chart-provisions-no-rabbitmq-vhost-or-users-they-are-an-install.md),
  amending [ADR-0012](../design/adrs/0012-rabbitmq-user-provisioning-job.md)).
  See [RabbitMQ prerequisite](#rabbitmq-prerequisite).

## Prerequisites

Before installing:

1. **signet**, running and reachable from the target namespace, with the
   SPIFFE trust domain, signet namespace, and workload and admin addresses
   you set under `global` (see the schema below). The chart never installs it.

In the target namespace:

1. **An image pull secret** for docker.io, named to match
   `values.imagePullSecretName` (default `dockerhub-credentials`):

   ```sh
   kubectl create secret docker-registry dockerhub-credentials \
     --docker-server=docker.io \
     --docker-username=<user> \
     --docker-password=<token> \
     -n <namespace>
   ```

1. **A signet operator bearer token Secret**, referenced by
   `values.hook.adminTokenSecretRef.{name,key}`:

   ```sh
   kubectl create secret generic signet-admin-token \
     --from-literal=token=<the operator token> \
     -n <namespace>
   ```

   This token is read only by the provisioning hook Job at install/upgrade
   time. It is never mounted into any of the eight services' own pods --
   those continue to use their existing SPIFFE-scoped runtime access to
   signet (ADR 0103), unaffected by this chart. It must be allowed to list
   and create signet policies as well as write the bundles: see
   [Signet policy grants](#signet-policy-grants).

1. **A database admin Secret**, named to match
   `values.databases.adminSecretRef.name` (default
   `authstar-database-admin`), holding the Postgres and ClickHouse admin
   credentials the [Database Job](#database-job-pre-install--pre-upgrade)
   connects with, under the keys `databases.adminSecretRef.*Key` name:

   ```sh
   kubectl create secret generic authstar-database-admin \
     --from-literal=POSTGRES_USER=<postgres admin user> \
     --from-literal=POSTGRES_PASSWORD=<postgres admin password> \
     --from-literal=CLICKHOUSE_USER=<clickhouse admin user> \
     --from-literal=CLICKHOUSE_PASSWORD=<clickhouse admin password> \
     -n <namespace>
   ```

   Only the Database Job reads it, at install and upgrade time. The
   credentials never pass through `values.yaml`.

1. **A RabbitMQ vhost and one user per service that uses it**, each user's
   URL in that service's `secrets.rabbitmqUrl`. See below.

### RabbitMQ prerequisite

Five services connect to RabbitMQ: chronicle, herald, keep, lookout, and
tower. The chart makes no vhost or user for them
([ADR-0119](../design/adrs/0119-the-chart-provisions-no-rabbitmq-vhost-or-users-they-are-an-install.md)).
Before installing, make:

- one vhost, shared by the five services, since they share the `authstar`
  and `analytics` exchanges
- one user per service, with these permissions on that vhost

| User | Configure | Write | Read |
| --- | --- | --- | --- |
| tower | `^(authstar\|tower\..*)$` | `^(authstar\|tower\..*)$` | `^(authstar\|tower\..*)$` |
| keep | `^(authstar\|keep\..*)$` | `^(authstar\|keep\..*)$` | `^(authstar\|keep\..*)$` |
| herald | `^(authstar\|herald\..*)$` | `^(authstar\|herald\..*)$` | `^(authstar\|herald\..*)$` |
| lookout | `^analytics$` | `^analytics$` | `^$` |
| chronicle | `^(analytics\|chronicle\..*)$` | `^chronicle\..*$` | `^(analytics\|chronicle\..*)$` |

Each service declares its own exchange and queues at startup, so each user
needs configure on them. ADR-0119 lists what each service declares,
publishes to, and consumes from.

With `rabbitmqctl`, for keep on a vhost named `authstar`:

```sh
rabbitmqctl add_vhost authstar
rabbitmqctl add_user keep '<password>'
rabbitmqctl set_permissions -p authstar keep \
  '^(authstar|keep\..*)$' '^(authstar|keep\..*)$' '^(authstar|keep\..*)$'
```

Put each user's URL in that service's secrets in your values, in the form
`amqp://<user>:<password>@<host>:<port>/<vhost>`:

```yaml
keep:
  secrets:
    rabbitmqUrl: amqp://keep:<password>@rabbitmq.rabbitmq.svc.cluster.local:5672/authstar
```

**The hook checks it.** With `hook.checks.rabbitmq` true, the default, the
hook opens an AMQP connection with each of the five services'
`rabbitmqUrl` before it writes any bundle. On the first that is missing or
refused, it fails the Job, and so the install, naming the service, the
host, the vhost, and the broker's reason. It never logs the password. No
bundle is written and no service starts. The check proves that each user
can log in to its vhost, not that it has the permissions above.

Set `hook.checks.rabbitmq: false` to skip the check, for example when the
hook's pod cannot reach the broker though the services can.

### Signet policy grants

herald and tower write into other services' signet bundles, which their
own SPIFFE identity does not cover. Each such write needs a `put` policy
grant in signet
([ADR-0103](../design/adrs/0103-spiffe-scoped-signet-writes-retire-admin-tokens.md)).
The hook makes them. After the RabbitMQ check and before it writes any
bundle, it lists signet's policies and creates whichever of these four is
missing:

| SPIFFE ID | `put` on | Why |
| --- | --- | --- |
| `spiffe://<global.trustDomain>/ns/<release namespace>/sa/herald` | `<global.signet.namespace>/tower/*` | herald pushes its new payload public key into tower's bundle ([ADR-0081](../design/adrs/0081-herald-key-rotation.md)) |
| `spiffe://<global.trustDomain>/ns/<release namespace>/sa/herald` | `<global.signet.namespace>/keep/*` | the same, into keep's bundle |
| `spiffe://<global.trustDomain>/ns/<release namespace>/sa/herald` | `<global.signet.namespace>/portcullis/*` | the same, into portcullis's bundle |
| `spiffe://<global.trustDomain>/ns/<release namespace>/sa/tower` | `<global.signet.namespace>/portcullis/*` | tower authors portcullis's bundle ([ADR-0011](../design/adrs/0011-minimizing-towers-signet-footprint.md)) |

The release namespace is the one you install into (`helm -n`).

- **Present grants are left alone.** A grant counts as present when a
  listed policy has its SPIFFE ID, its pattern, and `put` or `*` among its
  permissions. signet does not deduplicate policies, so the hook never
  creates one twice: a second install or an upgrade creates nothing.
- **A refused create fails the install.** The Job stops, naming the grant
  and signet's error, before any bundle is written.
- **The token needs the rights.** The operator token in
  `hook.adminTokenSecretRef` must be allowed to call `AdminService`'s
  `ListPolicies` and `CreatePolicy`, as well as the `GitOpsService` calls
  the bundles need.

Set `hook.policies.create: false` to skip the step, for an operator who
manages policies apart. Then create the four grants yourself before
herald or tower first writes across bundles, one call each, for example:

```sh
signet policy create \
  --spiffe-id spiffe://<trust domain>/ns/<release namespace>/sa/herald \
  --namespace <signet namespace> \
  --service tower \
  --permission put
```

## Installing

### Installing a released version

Each chart release is a versioned OCI artifact on Docker Hub. Install a
pinned version:

```sh
helm install authstar oci://registry-1.docker.io/bytepunx/authstar \
  --version X.Y.Z \
  -n <namespace> \
  --set global.trustDomain=bytepunx.com \
  --set global.signet.namespace=authstar-platform \
  --set global.signet.addr=signet.signet.svc.cluster.local:8443 \
  --set global.signet.adminAddr=signet.signet.svc.cluster.local:8444 \
  --set hook.adminTokenSecretRef.name=signet-admin-token \
  --set hook.adminTokenSecretRef.key=token \
  -f values-secrets.yaml
```

Each service's image, and the hook's, defaults to its released tag: its
entry in `imageTags`, stamped when the chart version was packaged. Set a
service's `image.tag` to override it. Every `pullPolicy` is `IfNotPresent`,
and no default is `latest`.
[design/system/release.md](../design/system/release.md#chart) says how the
chart's version and each default image tag are chosen.

### Plain `helm install` from the checkout

```sh
helm install authstar chart/ \
  -n authstar-platform \
  --set global.trustDomain=bytepunx.com \
  --set global.signet.namespace=authstar-platform \
  --set global.signet.addr=signet.signet.svc.cluster.local:8443 \
  --set global.signet.adminAddr=signet.signet.svc.cluster.local:8444 \
  --set hook.adminTokenSecretRef.name=signet-admin-token \
  --set hook.adminTokenSecretRef.key=token \
  -f values-secrets.yaml   # your own file, holding each service's `secrets:` maps -- not committed to git
```

`helm upgrade` re-runs the same provisioning hook every time (see "Hook
semantics" below), so ordinary config changes are just a `values.yaml`
edit + `helm upgrade`, not a separate manual signet step.

### kluster addon

The published chart is installable the same way kluster installs
its other addons (postgres, clickhouse, traefik, signet-admin) -- see
kluster's own addon docs for the exact wiring. kluster's `authstar` profile
does not install it: moving that profile onto the published chart is
kluster's change, outside this repository. This repository's own kluster
deploy (`scripts/kluster-deploy.sh`) installs from this chart (S-0071). It is
the one way this repository stands the stack up: S-0072 deleted the static
harness's per-service manifests and deploy scripts.

### ArgoCD

Point an ArgoCD `Application` at `https://github.com/bytepunx/authstar`,
path `chart/`, with your own
`values.yaml` overlay (holding non-secret values) and a separately-managed
`Secret`/values reference for `hook.adminTokenSecretRef` and each service's
`secrets:` maps -- ArgoCD's own secret-management convention (e.g.
sealed-secrets, external-secrets, or an ApplicationSet parameter source) is
out of scope for this chart to prescribe; plug in whatever your ArgoCD
install already uses.

## `values.yaml` schema

### Chart-wide

| Key | Type | Description |
| --- | --- | --- |
| `imagePullSecretName` | string | Name of an already-existing image pull Secret, referenced by every service's Deployment, the CronJobs, and the hook. Empty renders no `imagePullSecrets`, for a cluster whose nodes hold the images already. |
| `imageTags.<name>` | string | The release tag each image defaults to (`<name>` a service or `hook`), stamped at package time with the newest `<name>/vX.Y.Z` tag. Used when that image's `.tag` is empty. |

### `global.*` -- signet's coordinates, set once

Every service and the hook take these, unless they override them (below). A
render with an empty `global.trustDomain` or `global.signet.addr`, and no
override, fails and names the key.

| Key | Type | Description |
| --- | --- | --- |
| `global.trustDomain` | string, required | SPIFFE trust domain, rendered as `SIGNET_TRUST_DOMAIN` in every service's Deployment. |
| `global.signet.namespace` | string, required | The signet-side namespace the services' config/secrets live under -- also what the hook's `PutServiceConfig`/`SyncBundle` calls target. Rendered as `SIGNET_NAMESPACE`. |
| `global.signet.addr` | string, required | signet's workload gRPC address, rendered as `SIGNET_ADDR` in every service's Deployment, activating its Signet-Configured Mode (ADR 0102). |
| `global.signet.adminAddr` | string, required where read | signet's admin gRPC address (`GitOpsService`/`AdminService`), rendered as `SIGNET_ADMIN_ADDR` for the services whose own code calls `GitOpsService` (herald, keep, tower), and dialled by the hook. |

### `hook.*` -- the provisioning Job

| Key | Type | Description |
| --- | --- | --- |
| `hook.image.repository` / `.tag` / `.pullPolicy` | string | Hook container image, built from `chart/hook/` in this repository. An empty `.tag` (the default) takes `imageTags.hook`; `.pullPolicy` defaults to `IfNotPresent`. |
| `hook.signetAdminAddr` | string, optional | Overrides `global.signet.adminAddr` for the hook alone. Empty (the default) takes the global value. |
| `hook.adminTokenSecretRef.name` / `.key` | string, required | Name/key of the operator-created Secret holding the signet operator bearer token (see Prerequisites). Not templated by this chart. |
| `hook.checks.rabbitmq` | bool, default `true` | Before writing any bundle, connect with chronicle's, herald's, keep's, lookout's, and tower's `secrets.rabbitmqUrl`, and fail the install on the first missing or refused. `false` skips it. See [RabbitMQ prerequisite](#rabbitmq-prerequisite). |
| `hook.policies.create` | bool, default `true` | Before writing any bundle, list signet's policies and create whichever of ADR-0103's four grants (herald `put` on tower, keep, and portcullis; tower `put` on portcullis) is missing. `false` skips it. See [Signet policy grants](#signet-policy-grants). |
| `hook.resources` | object | Requests/limits for the hook Job's single container. |

### `databases.*` -- the database Job

See [Database Job](#database-job-pre-install--pre-upgrade) for what it does.

| Key | Type | Description |
| --- | --- | --- |
| `databases.create` | bool, default `true` | `true` creates each listed database that is missing. `false` only checks that each exists and fails the install naming every one missing. |
| `databases.adminSecretRef.name` | string, required, default `authstar-database-admin` | Name of the operator-created Secret holding the admin credentials (see Prerequisites). Not templated by this chart. |
| `databases.adminSecretRef.postgresUserKey` / `.postgresPasswordKey` | string, default `POSTGRES_USER` / `POSTGRES_PASSWORD` | Keys of that Secret holding the Postgres admin user and password. |
| `databases.adminSecretRef.clickhouseUserKey` / `.clickhousePasswordKey` | string, default `CLICKHOUSE_USER` / `CLICKHOUSE_PASSWORD` | Keys of that Secret holding the ClickHouse admin user and password. |
| `databases.postgres.host` / `.port` | string / int, default `postgresql.postgres.svc.cluster.local` / `5432` | Postgres server the Job connects to. |
| `databases.postgres.image` | string, default `postgres:16-alpine` | Image providing `psql`. |
| `databases.postgres.databases` | list, default `[tower, keep, herald]` | Databases the services' `dbConnectionString` values name. Each is a plain identifier (lower-case letters, digits, underscores); any other name fails the render. |
| `databases.clickhouse.host` / `.port` | string / int, default `clickhouse.clickhouse.svc.cluster.local` / `8123` | ClickHouse server and HTTP port the Job connects to. |
| `databases.clickhouse.image` | string, default `curlimages/curl:8.11.1` | Image providing `curl`. |
| `databases.clickhouse.databases` | list, default `[chronicle]` | Databases chronicle's `CHRONICLE_CLICKHOUSE_DATABASE` names; plain identifiers as above. |
| `databases.resources` | object | Requests/limits for each of the Job's two containers. |

### `<service>.*` -- one subtree per service (`chronicle`, `herald`, `keep`, `lookout`, `portcullis`, `steward`, `tower`, `web`)

| Key | Type | Description |
| --- | --- | --- |
| `<service>.signet.trustDomain` / `.namespace` / `.addr` / `.adminAddr` | string, optional | Overrides the `global` key of the same name for this service alone, in its Deployment and, for `namespace`, in the hook's calls for it. Empty or unset (the default, `signet: {}`) takes the global value. |
| `<service>.image.repository` / `.tag` / `.pullPolicy` | string | Container image. An empty `.tag` (the default) takes `imageTags.<service>`; `.pullPolicy` defaults to `IfNotPresent`. |
| `<service>.replicas` | int | Deployment replica count. |
| `<service>.port` | int | Container port; also used for the Service and TCP liveness/readiness probes. |
| `<service>.resources` | object | Requests/limits. |
| `<service>.spiffe.socketValue` | string | Rendered as the SPIFFE Workload API socket env var, and mounts the `csi.spiffe.io` volume every service needs to dial signet's workload port. The env var name differs by service: `SPIFFE_SOCKET` (bare path) for portcullis, `SPIFFE_ENDPOINT_SOCKET` (`unix://`-prefixed URI) for the seven Node services -- see each `templates/<service>/deployment.yaml`. |
| `<service>.extraEnv` | list of `{name, value}` / `{name, valueFrom}` | Passthrough, merged verbatim into the container's `env`. This is where each service's inter-service URLs (`TOWER_URL`, `HERALD_URL`, `KEEP_BASE_URL`, ...) and chronicle/lookout's ClickHouse/RabbitMQ `secretKeyRef`-sourced credentials live -- kept as the Env-Only Mode fallback (ADR 0102: signet unconditionally overrides env once Signet-Configured Mode is active, so these become inert rather than conflicting once the hook has provisioned a real bundle). Defaults reproduce each service's currently-live env exactly -- override only what you need to change. |
| `<service>.hostAliases` / `.podSecurityContext` | list / object | Empty by default. Rendered into the service's pod as `hostAliases` and `securityContext`, for a sidecar such as the integration harness's TLS front (`integration/values/kluster.yaml`). |
| `<service>.extraContainers` / `.extraVolumes` / `.extraVolumeMounts` | list | Empty by default. Rendered verbatim after the service's own container, after the SPIFFE volume, and after the SPIFFE mount of the service's own container. The CronJobs take none of them. |
| `<service>.config` | map | This service's plain config, pushed via the hook's `PutServiceConfig` call. Mirrors what this service's own signet bundle should contain per its own stories. |
| `<service>.secrets` | map | Same, for secret fields, pushed via the hook's `SyncBundle` call. |
| `tower.config.provisioning.adminUpstreamBase` | string, optional | The upstream tower writes for each tenant's `_admin` application, the admin console web serves. Empty or unset, the hook's config fills it with the chart's web Service in the release namespace, `http://web.<release namespace>.svc.cluster.local:<web.port>`, leaving `.Values` as given. Set it when web is served from elsewhere. |

### `keep.pricingSync.*` and `herald.retentionPurge.*` -- the scheduled jobs

See [Scheduled jobs](#scheduled-jobs) for what they run.

| Key | Type | Description |
| --- | --- | --- |
| `keep.pricingSync.enabled` | bool, default `true` | Renders the `keep-pricing-sync` CronJob. `false` renders none. |
| `keep.pricingSync.schedule` | string, required, default `"0 4 * * *"` | Its cron schedule. |
| `keep.pricingSync.timeZone` | string, default `America/New_York` | Time zone of the schedule. Empty leaves it out, so the cluster's zone applies. |
| `herald.retentionPurge.enabled` | bool, default `true` | Renders the `herald-retention-purge` CronJob. `false` renders none. |
| `herald.retentionPurge.schedule` | string, required, default `"0 5 * * *"` | Its cron schedule. |
| `herald.retentionPurge.timeZone` | string, default `America/New_York` | As for keep's. |

**All eight services get `SIGNET_*` env + the SPIFFE CSI volume mount** in
their Deployment, per ADR 0104's decision to activate every service's
Signet-Configured Mode through this chart. `bytepunx/deploy`'s currently-live
manifests only wire four of the eight (herald, keep, portcullis, tower) --
the other four (chronicle, lookout, steward, web) already shipped
Signet-Configured Mode support in their own repos (ADR 0102/Stories 002, 003,
006, 012, all merged) but `deploy` was never updated to turn it on. This
chart intentionally does not perpetuate that staleness: until you've
populated real config/secrets in signet for chronicle/lookout/steward/web
(via `<service>.config`/`.secrets` here, or independently), their pods will
fail loud on startup per ADR 0102's "missing bundle field = fail loud, not
fall back" rule -- populate their bundle content before installing this
chart against a namespace that runs them. (The Deployment templates render
`SIGNET_ADDR` unconditionally; there is currently no chart-level toggle back
to Env-Only Mode for these four -- that would need each template's
`SIGNET_*` block wrapped in an `if`, not implemented here since ADR 0104
doesn't call for it.)

### Secrets in `values.yaml`

Passing secret values through Helm `values` (even from a separate
`values-secrets.yaml` you don't commit) is a known weak point: plaintext
secret material transits `helm install`/`upgrade`'s process memory and,
depending on your Helm version/backend, may land in the stored release
object. This chart accepts that tradeoff for now, matching how kluster's
other addons take credentials today, rather than introducing a second
secret-reference mechanism (sealed-secrets, external-secrets, ...) -- treat
`values-secrets.yaml` (or however you supply `<service>.secrets` and
`hook.adminTokenSecretRef`'s backing token) the same way you'd treat any
other plaintext secret material, and revisit this as a follow-up ADR if it
becomes a real operational concern for your deployment.

## Hook semantics (pre-install / pre-upgrade)

The `templates/hook-job.yaml` Job is annotated
`helm.sh/hook: pre-install,pre-upgrade` and runs before Helm applies any of
the eight services' own `Deployment`/`Service`/`ServiceAccount` resources.
The ConfigMap and Secret it reads (`templates/hook-configmap.yaml`,
`templates/hook-secret.yaml`) are hooks of the same events with weight
`-10`, so they exist, with this release's values, before the database Job
(`-5`) and this Job (`0`) start. Their delete policy,
`before-hook-creation,hook-succeeded`, replaces them on each event and
removes them once every hook of the event has succeeded, so the services'
secrets do not stay in the namespace after a good install.
`helm.sh/hook-failure-policy` is left unset (Helm's default): a failed hook
fails the whole release with no custom recovery path.

**RabbitMQ check first:** with `hook.checks.rabbitmq` on, the hook first
connects with each RabbitMQ-using service's `rabbitmqUrl`, and stops on the
first missing or refused before it calls signet at all. See
[RabbitMQ prerequisite](#rabbitmq-prerequisite).

**Policy grants next:** with `hook.policies.create` on, the hook then lists
signet's policies and creates whichever of ADR-0103's four grants is
missing, and stops on the first refused create before it writes any bundle.
See [Signet policy grants](#signet-policy-grants).

Then for each service, **in a fixed order** (chronicle, herald, keep, lookout,
portcullis, steward, tower, web), the hook:

1. Calls `GetServiceConfig` to read the service's config document and its
   version (an empty document at version `0` if none exists yet), merges the
   values' `config` into it, and calls `PutServiceConfig` with the merged
   document at the version it read -- create-or-merge. When the put fails
   `ABORTED` or `ALREADY_EXISTS`, the document changed since the read, so it
   reads and merges again, at most 5 attempts in all.
2. If that service has any `secrets:` entries, calls `GetSOPSPublicKey`,
   SOPS-encrypts each secret value client-side, and calls `SyncBundle` to
   push them. `SyncBundle` adds or updates those secrets and deletes none, so
   the secrets tower writes into portcullis's bundle stay.

**The merge rule** ([ADR-0120](../design/adrs/0120-the-chart-s-hook-merges-each-service-s-values-into-the-config-signet-holds.md)):

- Objects merge key by key. A key only signet holds is kept; a key only the
  values hold is added.
- Where both set a key, the values win. Arrays and scalars are replaced whole.
- The exception: each tenant's `sessionKeyGenerations`,
  `internalKeyGenerations`, and `identityHashKeyGenerations` keep what signet
  holds once signet holds them. tower rotates and prunes them.
- An upgrade deletes no key. Removing a tenant, an application, or any other
  key from the values leaves it in signet. Deleting a tenant is tower's job.

So an upgrade keeps the tenants, `_admin` applications, and key generations
tower wrote into portcullis's config, and still applies every value you
change.

**Idempotent and safe to retry:** both calls are independently
idempotent per service, so re-running the whole hook (a retried
`helm upgrade`, or a fresh `helm upgrade` after fixing a config error) is
always safe and re-applies every key the values set. Already-succeeded
services from a prior failed run are not rolled back.

**Fail-fast:** on the first failing call for any service, the hook logs
which service and which call failed, stops immediately (does not attempt
remaining services), and exits non-zero -- which Helm surfaces as a failed
release.

**Inputs:** the hook reads two mounted JSON documents templated by this
chart from `values.<service>.config` / `values.<service>.secrets` --
`templates/hook-configmap.yaml`'s `config.json` (plain config; a
ConfigMap) and `templates/hook-secret.yaml`'s `secrets.json` (secret
values; a Secret, not a ConfigMap, so at-rest it's at least base64-encoded
rather than plaintext in a ConfigMap -- see "Secrets in `values.yaml`"
above for the caveat that doesn't fully resolve).

**Auth:** the hook authenticates to signet as an operator, via
`dialAdmin`/`gitOpsClient({ address: <hook.signetAdminAddr, else global.signet.adminAddr>, token,
plaintext: true })` -- `plaintext: true` because signet's in-cluster admin
listener is plaintext-behind-bearer-token today, not TLS-terminated (see
`@bytepunx/signet-client`'s README). The token comes from the Secret
referenced by `values.hook.adminTokenSecretRef`.

## Database Job (pre-install / pre-upgrade)

`templates/db-init-job.yaml` makes sure each database the services' config
names exists: tower's, keep's, and herald's on Postgres, and chronicle's on
ClickHouse. Chronicle creates its own tables (`CREATE TABLE IF NOT EXISTS`)
at startup, so the Job makes only its database.

**When it runs:** it is annotated `helm.sh/hook: pre-install,pre-upgrade`
with `helm.sh/hook-weight: "-5"`, below the provisioning hook's `"0"`, so
Helm runs it before the provisioning hook and before any service starts,
on every install and upgrade. A failed run fails the release. The next
`helm upgrade` runs it again in full.

**Two containers:** one runs `psql` against `databases.postgres.host`/`.port`
for each of `databases.postgres.databases`. The other runs `curl` against
ClickHouse's HTTP interface at `databases.clickhouse.host`/`.port` for each
of `databases.clickhouse.databases`. Each takes its admin user and password
from the Secret `databases.adminSecretRef.name` names, through
`secretKeyRef`, so no credential is in the values, the rendered manifests,
or the release. The ClickHouse credentials reach `curl` in a header file,
never on a command line.

**`databases.create: true` (the default):** each container creates every
listed database that is missing and leaves the rest alone. Every statement
is idempotent.

**`databases.create: false`:** for databases someone else makes. The Job
creates nothing. Each container checks every listed database, prints one
line for each one missing, then exits non-zero, failing the install before
any service starts:

```text
database keep is missing on postgresql.postgres.svc.cluster.local:5432 (checked with the credentials in Secret authstar-database-admin); create it, or install with databases.create true
missing Postgres databases: keep
```

## Scheduled jobs

Two CronJobs run a second entry point of a service's own image. Each uses
that service's service account, signet identity, and `SIGNET_*` env, from
the `global` values or the service's `signet` overrides. Neither needs a
second image or identity.

| CronJob | Runs | Switch | Default schedule |
| --- | --- | --- | --- |
| `keep-pricing-sync` | `node dist/sync-pricing.js` on keep's image, as keep | `keep.pricingSync.enabled` | `0 4 * * *`, `America/New_York` |
| `herald-retention-purge` | `node dist/purge-retention.js` on herald's image, as herald | `herald.retentionPurge.enabled` | `0 5 * * *`, `America/New_York` |

Both use `restartPolicy: OnFailure`, not `Never`. SPIRE registers a pod's
SPIFFE identity a few seconds after the pod starts. A new pod on each retry
would hit that delay again. `OnFailure` restarts the container inside the
pod that is already registered.

## Development

### Chart

```sh
helm lint chart
helm template authstar chart \
  --set hook.adminTokenSecretRef.name=signet-admin-token \
  --set hook.adminTokenSecretRef.key=token
```

`chart/tests/render.test.sh`, run by the `chart` test tier (`flai test
chart/values.yaml`), renders the chart against `chart/tests/baseline.yaml`
and checks the `global` values, their overrides, and the empty-key failures.
It also checks the database Job in both `databases.create` modes, that no
credential appears in the render, and the two CronJobs and their switches.
Re-record the baseline with `chart/tests/render.test.sh --record` when a
render change is intended.

### Hook (`chart/hook/`)

```sh
cd chart/hook
npm install
npm run build       # tsc
npm run typecheck   # tsc --noEmit
npm test            # vitest run -- 19 unit tests, hand-written fakes, no real network
```

## `manifest.json` -- what each service needs, before you fill in `values.yaml`

Per [ADR 0105](../design/adrs/0105-signet-manifest-and-aggregated-onboarding-spec.md),
services opt in to shipping a `signet-manifest.json` in their own repo, embedded at
`/signet-manifest.json` in their published image -- a schema (field names, `config` vs `secret`,
required, derivable) of what that service needs in signet, never actual values.
`tools/aggregate-manifest.mjs` extracts every onboarded service's manifest straight from the
exact image `values.yaml` references (no local Docker daemon, no source checkout needed) and
merges them into the committed `manifest.json` at this chart's root. A service that hasn't
adopted the manifest yet is skipped with a warning, not a hard failure -- rollout across the 8
services is incremental (lookout is the pilot; see [Story 003](../design/stories/lookout/003-signet-manifest-pilot.md)).

**Prerequisites:** [`crane`](https://github.com/google/go-containerregistry/tree/main/cmd/crane)
and [`yq`](https://github.com/mikefarah/yq) on your `PATH`, plus registry credentials for any
private image (`docker login`/`crane auth login` -- `crane` reads the same `~/.docker/config.json`
credential store `docker` does).

```sh
node tools/aggregate-manifest.mjs           # regenerate manifest.json
node tools/aggregate-manifest.mjs --check   # exit 1 if manifest.json is stale (CI)
node tools/aggregate-manifest.mjs --require-images             # first read every default image anonymously
node tools/aggregate-manifest.mjs --require-images --wait 1200 # ... retrying an unreadable one for up to 1200 s
```

`--require-images` is the guard `scripts/chart-package.sh` runs before a chart release. Before
anything else it reads each of the nine images the chart deploys by default, the eight services'
and the hook's, with no registry credentials, as an operator with no Docker Hub login pulls them.
It exits 1 naming every image it cannot read, so a private repository fails it as an unpublished
tag does. A service with no `signet.namespace` is still checked, though `manifest.json` leaves it
out. `--wait <seconds>` retries the unreadable images every 15 s until that many seconds have
passed, for images a release is still building; the default is no wait.

CI re-runs the `--check` form on every push and fails if `manifest.json` doesn't match what the
images `values.yaml` currently references actually declare -- bumping any service's `image.tag`
or `imageTags` entry that changed its manifest requires regenerating and committing `manifest.json` in the same PR.
There's no wizard yet that reads this file to walk an operator through populating
`values.<service>.config`/`.secrets` -- that's tracked as separate follow-on work in the `signet`
project itself (ADR 0105), not this chart. For now, `manifest.json` is a single, trustworthy,
CI-verified place to look up what a service needs, in place of reading its source.
