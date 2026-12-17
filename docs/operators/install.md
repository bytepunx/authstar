---
title: Install authstar beside signet
updated: 2026-12-17
status: active
---

# Install authstar beside signet

This guide is for an operator installing authstar for the first time. It starts from a Kubernetes cluster with nothing of authstar's on it. It ends with a user signing in through portcullis to an application you registered. Everything it installs is a released, pinned artifact: signet's chart and authstar's chart from their OCI registries, and the images the authstar chart names.

The chart's own reference is [`chart/README.md`](../../chart/README.md). This guide gives the order, the commands, and what each failure means; it links the reference for the detail.

## How to read the commands

Commands use placeholders in angle brackets, such as `<release-namespace>`. Each command block is marked:

- **Run on kluster (2026-12-03)**: the command, or its in-cluster equivalent, was run against a kluster cluster's story namespace on that date, with what it answered.
- **Not run here: reason**: the command was not run, and the reason says why.

The kluster runs used a namespace-scoped account. It could create pods in its own namespace but could not read or change other namespaces, such as `signet` or `spire-system`. Checks a cluster administrator runs in those namespaces are marked not run for that reason; where possible, a check from a throwaway pod in the release namespace was run instead.

## Prerequisites

authstar needs each of these before you install it. The chart installs none of them ([`chart/README.md` § What this chart does NOT do](../../chart/README.md#what-this-chart-does-not-do)).

| Component | Proven with | Where it was proven | Ready when |
| --- | --- | --- | --- |
| Kubernetes | 1.32 (k3s v1.32.5+k3s1) | kluster, 2026-12-03 | `kubectl get --raw /readyz` answers `ok` |
| `kubectl` | v1.36.1 | operator's host | `kubectl version --client` |
| Helm | v3.20.0; signet's chart needs 3.12 or later | operator's host and CI ([`design/tech/helm.md`](../../design/tech/helm.md)) | `helm version --short` |
| SPIRE, with the SPIFFE CSI driver (`csi.spiffe.io`) | chart `spire` 0.13.0 (SPIRE 1.7.2) from `https://spiffe.github.io/helm-charts` | kluster, 2026-12-03 | a pod mounting `csi.spiffe.io` sees `spire-agent.sock` |
| signet | chart 0.11.3 (app v0.11.3) from `oci://ghcr.io/bytepunx/charts/signet` | `helm show chart`, 2026-12-03 | `signet status` reports unsealed; ports 8443 and 8444 answer in-cluster |
| Postgres | chart `postgresql` 18.8.13 (Postgres 18.6.0) from `https://charts.bitnami.com/bitnami`; the Database Job's client is `postgres:16-alpine` | kluster, 2026-12-03 | `pg_isready` answers `accepting connections` |
| RabbitMQ | chart `rabbitmq` 16.0.14 (RabbitMQ 4.1.3) from `https://charts.bitnami.com/bitnami` | kluster, 2026-12-03 | port 5672 answers; the vhost and five users exist |
| ClickHouse | chart `clickhouse` 9.4.4 (ClickHouse 25.7.5) from `https://charts.bitnami.com/bitnami` | kluster, 2026-12-03 | `GET /ping` answers `Ok.` |
| An OpenID Connect identity provider | Dex: chart `dex` 0.24.1 (Dex v2.44.0) from `https://charts.dexidp.io` | kluster, 2026-12-03 | its discovery document answers |

kluster installs these five at the chart versions its pin file names (`~/.config/kluster/chart-versions.yaml` on the kluster host, written 2026-08-31, before the cluster was made); each app version is the chart's `appVersion` as `helm show chart` gave it on 2026-12-03. The cluster confirmed two of them: RabbitMQ announced 4.1.3 and ClickHouse reported 25.7.5.34. The namespace-scoped kluster account could not read SPIRE's, Dex's, or Postgres's own version.

Run the in-cluster checks from the namespace you will install authstar into, so they prove the same network path the services use. The hosts below are the chart's defaults; use yours.

### Kubernetes, kubectl, and Helm

```sh
kubectl get --raw /readyz
kubectl version
helm version --short
```

**Run on kluster (2026-12-03)**: server `v1.32.5+k3s1`, client `v1.36.1`, Helm `v3.20.0`. `kubectl` warns when the client is more than one minor version from the server; use a client within one.

### SPIRE

signet and every authstar service authenticate with SPIFFE identities that SPIRE issues. SPIRE's server, its agent on every node, and the SPIFFE CSI driver must be running. Its trust domain is the one you give signet (`signet.trustDomain`) and authstar (`global.trustDomain`). Each service's identity is `spiffe://<trust-domain>/ns/<release-namespace>/sa/<service>`, which SPIRE's controller manager derives from the pod's namespace and ServiceAccount.

Install SPIRE as its own documentation says; signet's chart README, which `helm show readme` prints (see [signet](#signet)), gives one way. The workload names below are those of SPIRE's charts; use your install's.

```sh
kubectl -n <spire-namespace> rollout status statefulset/spire-server
kubectl -n <spire-namespace> rollout status daemonset/spire-agent
```

**Not run here**: the kluster account cannot read SPIRE's namespace. kluster's `authstar` profile installs SPIRE.

Check from the release namespace that a pod gets the agent's socket through the CSI driver:

```sh
kubectl -n <release-namespace> apply -f - <<'EOF'
apiVersion: v1
kind: Pod
metadata:
  name: spire-ready
spec:
  restartPolicy: Never
  containers:
    - name: check
      image: busybox:1.36
      command: ["ls", "-l", "/run/spire/sockets"]
      volumeMounts:
        - name: spiffe
          mountPath: /run/spire/sockets
          readOnly: true
  volumes:
    - name: spiffe
      csi:
        driver: csi.spiffe.io
        readOnly: true
EOF
kubectl -n <release-namespace> logs spire-ready
kubectl -n <release-namespace> delete pod spire-ready
```

**Run on kluster (2026-12-03)**: the log listed `spire-agent.sock`.

### signet

authstar keeps every service's configuration and secrets in signet. Install signet from its released chart at a pinned version. Read the chart's own instructions for that version:

```sh
helm show chart oci://ghcr.io/bytepunx/charts/signet --version 0.11.3
helm show readme oci://ghcr.io/bytepunx/charts/signet --version 0.11.3
```

**Run on kluster's host (2026-12-03)**: chart `signet` version `0.11.3`, app version `v0.11.3`.

[Bootstrap signet for the project](#bootstrap-signet-for-the-project) says which of signet's values authstar needs and how to unseal it. Once it is installed and unsealed, check it:

```sh
kubectl -n signet create token signet-admin --audience signet --duration=10m > signet-admin.token
kubectl -n signet port-forward deploy/signet 8444:8444 &
signet --server localhost:8444 --token-file signet-admin.token status
```

**Not run here**: the kluster account cannot create a token in the `signet` namespace. kluster's `authstar` profile installs and unseals signet.

From the release namespace, check that signet's workload port (8443) and admin port (8444) answer:

```sh
kubectl -n <release-namespace> run signet-ready --rm -i --restart=Never --image=busybox:1.36 -- \
  sh -c 'nc -z -w 5 signet.signet.svc.cluster.local 8443 && nc -z -w 5 signet.signet.svc.cluster.local 8444 && echo open'
```

**Run on kluster (2026-12-03)**: both ports open.

### Postgres

tower, keep, and herald each keep their data in a Postgres database of their own: `tower`, `keep`, and `herald`. The chart's Database Job creates them, or checks they exist, with admin credentials you give it ([`chart/README.md` § Database Job](../../chart/README.md#database-job-pre-install--pre-upgrade)). The chart's default host is `postgresql.postgres.svc.cluster.local:5432` (`databases.postgres`).

```sh
kubectl -n <release-namespace> run pg-ready --rm -i --restart=Never --image=postgres:16-alpine -- \
  pg_isready -h postgresql.postgres.svc.cluster.local -p 5432
```

**Run on kluster (2026-12-03)**: `postgresql.postgres.svc.cluster.local:5432 - accepting connections`.

### RabbitMQ

chronicle, herald, keep, lookout, and tower connect to RabbitMQ. The chart makes no vhost or user ([ADR-0119](../../design/adrs/0119-the-chart-provisions-no-rabbitmq-vhost-or-users-they-are-an-install.md)). Before you install, make one vhost the five share and one user per service, with the permissions [`chart/README.md` § RabbitMQ prerequisite](../../chart/README.md#rabbitmq-prerequisite) lists. Each user's URL goes in that service's `secrets.rabbitmqUrl` in your values file.

```sh
kubectl -n <release-namespace> run rmq-ready --rm -i --restart=Never --image=busybox:1.36 -- \
  nc -z -w 5 rabbitmq.rabbitmq.svc.cluster.local 5672
```

**Run on kluster (2026-12-03)**: port 5672 open; the broker announced version 4.1.3.

On the broker, list the vhosts and users:

```sh
kubectl -n <rabbitmq-namespace> exec <rabbitmq-pod> -- rabbitmqctl -q list_vhosts
kubectl -n <rabbitmq-namespace> exec <rabbitmq-pod> -- rabbitmqctl -q list_users
```

**Not run here**: the kluster account cannot exec into RabbitMQ's namespace. The kluster deploy makes the vhost and users with the same `rabbitmqctl` commands (`scripts/kluster-deploy.sh`).

You need not prove each login by hand: the chart's hook connects with each service's URL before it writes anything, and fails the install naming the first that is refused (`hook.checks.rabbitmq`, on by default).

### ClickHouse

chronicle keeps its analytics in a ClickHouse database, `chronicle`, which the Database Job creates or checks. The chart's default host is `clickhouse.clickhouse.svc.cluster.local:8123` (`databases.clickhouse`).

```sh
kubectl -n <release-namespace> run ch-ready --rm -i --restart=Never --image=curlimages/curl:8.11.1 -- \
  curl -sS http://clickhouse.clickhouse.svc.cluster.local:8123/ping
```

**Run on kluster (2026-12-03)**: `Ok.`; the server reported version 25.7.5.34.

### An identity provider

Users sign in with an OpenID Connect provider. You register an OAuth client for authstar with it and give authstar its discovery URL, client ID, and client secret when you provision a tenant. kluster uses [Dex](https://dexidp.io/), with a static user. Check that portcullis's pods can read the discovery document:

```sh
kubectl -n <release-namespace> run idp-ready --rm -i --restart=Never --image=curlimages/curl:8.11.1 -- \
  curl -fsS <discovery-url>
```

**Run on kluster (2026-12-03)** with `http://dex.dex.svc.cluster.local:5556/.well-known/openid-configuration`: the document named the issuer `http://dex.dex.svc.cluster.local:5556` and its endpoints.

## Bootstrap signet for the project

This section prepares signet for one authstar install, which signet sees as one project. signet's own documentation is the reference for signet; this section says what authstar needs from it.

### Install and unseal signet

Install signet from `oci://ghcr.io/bytepunx/charts/signet` at 0.11.3, and unseal it, as its chart README says: `helm show readme` above prints it, and [signet's repository](https://github.com/bytepunx/signet/tree/main/server) holds the server's documentation. Its README covers the install, `signet init` or `signet unseal`, auto-unseal for restarts, and Shamir unseal for production.

authstar needs these of signet's values:

| signet value | Set it to | Why |
| --- | --- | --- |
| `signet.trustDomain` | SPIRE's trust domain, the same as authstar's `global.trustDomain` | signet authorizes each service by its SPIFFE ID |
| `admin.clusterAccess` | `true` | the chart's hook calls signet's admin port (8444) from a pod; without it the port answers only a port-forward |
| `admin.tls.acknowledgeInsecure` | `true` | signet's chart refuses `admin.clusterAccess` without admin TLS or this acknowledgement ([`integration/README.md`](../../integration/README.md) notes the guard), and the hook dials the admin port in plain text behind its bearer token (`chart/hook/src/index.ts`) |
| `autoUnseal.enabled` | `true`, unless you unseal by hand after every signet restart | every authstar service reads its bundle from signet when it starts ([ADR-0004](../../design/adrs/0004-signet-for-configuration-and-secrets.md)), which a sealed signet cannot serve |

**Not run here**: installing and unsealing signet are cluster-scoped. kluster's `authstar` profile installs signet with these values, and the ports check above shows the admin port open in-cluster.

### The admin token

signet's admin API takes a Kubernetes ServiceAccount token, of signet's `signet-admin` ServiceAccount, with the audience `signet`. Without `--audience signet`, signet refuses the token as unauthenticated.

```sh
kubectl create token signet-admin -n signet --audience signet --duration=1h
```

The ServiceAccount must hold the `administer` verb on `adminoperations.signet.io`, or every admin call is refused with `PERMISSION_DENIED`. If your signet install does not grant it, bind it as [`integration/manifests/admin-rbac.yaml`](../../integration/manifests/admin-rbac.yaml) does.

**Not run here**: the kluster account cannot create tokens in the `signet` namespace. The kluster deploy mints its token with this command (`scripts/lib-kluster.sh`).

### The operator token the hook reads

The chart's provisioning hook runs before every `helm install` and `helm upgrade`. It authenticates to signet's admin port with an operator token, the admin token above. With it the hook:

- lists signet's policies and creates the four [ADR-0103](../../design/adrs/0103-spiffe-scoped-signet-writes-retire-admin-tokens.md) grants that are missing (`ListPolicies`, `CreatePolicy`), unless `hook.policies.create` is `false`; [`chart/README.md` § Signet policy grants](../../chart/README.md#signet-policy-grants) lists them
- writes each service's configuration and secrets into the project's signet namespace (`GetServiceConfig`, `PutServiceConfig`, `GetSOPSPublicKey`, `SyncBundle`)

The services never see this token: they read their own bundles with their own SPIFFE identities.

A token of an hour is enough for one install or upgrade. Mint a fresh one before each, and put it in the Secret below.

### The Secret that holds it

Create the release namespace and put the token in a Secret there. The chart reads it through `hook.adminTokenSecretRef.name` and `hook.adminTokenSecretRef.key`, which have no default.

```sh
kubectl create namespace <release-namespace>
kubectl -n <release-namespace> create secret generic signet-admin-token \
  --from-literal=token="$(kubectl create token signet-admin -n signet --audience signet --duration=1h)"
```

```yaml
hook:
  adminTokenSecretRef:
    name: signet-admin-token
    key: token
```

Before an upgrade, replace the Secret with a fresh token:

```sh
kubectl -n <release-namespace> create secret generic signet-admin-token \
  --from-literal=token="$(kubectl create token signet-admin -n signet --audience signet --duration=1h)" \
  --dry-run=client -o yaml | kubectl -n <release-namespace> apply -f -
```

**Not run here**: minting the token needs the `signet` namespace. The kluster account created and deleted a Secret of this shape in its own namespace, but with no signet token in it.

### The project's signet namespace

signet keeps each service's bundle at `<signet-namespace>/<service>`. The chart's `global.signet.namespace` names the signet namespace, `authstar-platform` by default. Nothing needs creating in signet: the hook's first write makes the bundles.

Set `global.signet.namespace` to the Kubernetes namespace you install into. signet lets a workload read its own bundle with no policy only when its SPIFFE ID, `ns/<release-namespace>/sa/<service>`, matches the bundle's `<signet-namespace>/<service>`; SPIRE's controller manager derives that ID from the pod's namespace and ServiceAccount, which the chart names after the service. With the two different, every service is refused its bundle at startup. kluster installs each story's namespace with the signet namespace of the same name.

```yaml
global:
  trustDomain: <trust-domain>
  signet:
    namespace: <release-namespace>
    addr: signet.signet.svc.cluster.local:8443
    adminAddr: signet.signet.svc.cluster.local:8444
```

The chart's default `global.trustDomain`, `bytepunx.com`, is not kluster's: kluster's is `authstar.cluster.local` (`integration/kluster.yaml`). Set yours.

## Install authstar

### The order

1. Make the [prerequisites](#prerequisites) ready, and check each.
2. [Bootstrap signet for the project](#bootstrap-signet-for-the-project): signet installed and unsealed, the admin token, the project's signet namespace.
3. Create the release namespace and [the Secrets the chart reads](#the-secrets-the-chart-reads).
4. Write [the values file](#the-values-file).
5. [Install the pinned chart](#install-the-pinned-chart) with `helm install`.
6. [Check the install](#check-the-install): the two Jobs' logs and the eight rollouts.

Then register an application and sign in, as the sections after this one say.

### Choose the chart version

The chart is published to Docker Hub as `oci://registry-1.docker.io/bytepunx/authstar`, one version per `chart/vX.Y.Z` tag ([`design/system/release.md` § Chart](../../design/system/release.md#chart)). Its `version` and `appVersion` are `X.Y.Z`. Each service's image, and the hook's, defaults to the release tag the chart was packaged with (`imageTags`); pin the chart, and the images are pinned with it.

```sh
helm show chart oci://registry-1.docker.io/bytepunx/authstar --version 0.1.0
helm show values oci://registry-1.docker.io/bytepunx/authstar --version 0.1.0
```

**Run on kluster's host (2026-12-03)**: chart `authstar` `0.1.0`, `appVersion` `0.1.0`, the only version published. Its `imageTags`: chronicle `v0.0.3`, herald `v0.0.6`, keep `v0.0.12`, lookout `v0.0.4`, portcullis `v0.4.0`, steward `v0.1.2`, tower `v0.0.10`, web `v0.1.0`, hook `v0.1.0`.

**0.1.0 does not install as this guide says.** Use the first version after it. On 2026-12-03:

| Problem in 0.1.0 | Effect | Fixed by |
| --- | --- | --- |
| `bytepunx/authstar-portcullis:v0.4.0`, `bytepunx/authstar-steward:v0.1.2`, and `bytepunx/authstar-web:v0.1.0` were not on Docker Hub, and `bytepunx/authstar-chart-hook:v0.1.0` could not be pulled anonymously | those pods and the hook stay in `ImagePullBackOff` | S-0088 ([I-0070](../../design/issues/I-0070-chart-0-1-0-s-default-images-for-portcullis-steward-web-and-the-hook-cannot-be.md)): the hook's repository is public, the three images are published from their tags, and a chart release now fails, naming the image, unless all nine default images pull with no login ([`design/system/release.md` § Default image tags](../../design/system/release.md#default-image-tags)) |
| The hook's ConfigMap and Secret are ordinary release resources, made only after the pre-install hook runs | on a first install the hook's pod cannot mount them, and the install times out; on an upgrade the hook reads the previous release's values | S-0071, which makes them hooks that run first |
| No Database Job and no CronJobs | the services' databases must exist before you install, and keep's pricing sync and herald's retention purge do not run | S-0068, accepted after 0.1.0 |

With 0.1.0, create the `tower`, `keep`, and `herald` Postgres databases and the `chronicle` ClickHouse database yourself, and leave out the `databases` values below.

### The Secrets the chart reads

The chart templates none of these; create each in the release namespace before you install ([`chart/README.md` § Prerequisites](../../chart/README.md#prerequisites)).

| Secret | Values key | Holds | Read by |
| --- | --- | --- | --- |
| `signet-admin-token` | `hook.adminTokenSecretRef` | signet's admin token, as [The Secret that holds it](#the-secret-that-holds-it) makes it | the provisioning hook |
| `authstar-database-admin` | `databases.adminSecretRef` | a Postgres and a ClickHouse user that may create databases | the Database Job |
| `dockerhub-credentials` | `imagePullSecretName` | Docker Hub pull credentials | every pod |

```sh
kubectl -n <release-namespace> create secret generic authstar-database-admin \
  --from-literal=POSTGRES_USER=<postgres-admin-user> \
  --from-literal=POSTGRES_PASSWORD=<postgres-admin-password> \
  --from-literal=CLICKHOUSE_USER=<clickhouse-admin-user> \
  --from-literal=CLICKHOUSE_PASSWORD=<clickhouse-admin-password>
kubectl -n <release-namespace> create secret docker-registry dockerhub-credentials \
  --docker-server=docker.io \
  --docker-username=<user> \
  --docker-password=<token>
```

The service images are public; the hook's was not on 2026-12-03, which is why the pull Secret is needed.

**Not run here**: the kluster namespace holds the harness's own install, which pulls its images from kluster's own registry. The same `create secret generic` was run for the token Secret, above.

### The values file

Every service reads its configuration and secrets from its signet bundle, which the hook writes from `<service>.config` and `<service>.secrets`. Each service refuses to start, naming the field, when one it needs is missing. This file sets the fields each needs and nothing else; [`chart/README.md` § `values.yaml` schema](../../chart/README.md#valuesyaml-schema) lists every key.

Make the secrets the services hold for themselves:

```sh
openssl rand -base64 32   # once each for tower's contactHashPepper, tower's operatorToken, herald's operatorToken, and keep's credentialSalt
```

Keep tower's `operatorToken`: it is the operator token you use to provision tenants and applications after the install.

Save as `authstar-values.yaml`, with every `<placeholder>` replaced:

```yaml
global:
  trustDomain: <trust-domain>
  signet:
    namespace: <release-namespace>
    addr: signet.signet.svc.cluster.local:8443
    adminAddr: signet.signet.svc.cluster.local:8444

imagePullSecretName: dockerhub-credentials

hook:
  adminTokenSecretRef:
    name: signet-admin-token
    key: token
  checks:
    rabbitmq: true
  policies:
    create: true

databases:
  create: true
  adminSecretRef:
    name: authstar-database-admin
  postgres:
    host: postgresql.postgres.svc.cluster.local
    port: 5432
  clickhouse:
    host: clickhouse.clickhouse.svc.cluster.local
    port: 8123

chronicle:
  extraEnv: []
  config:
    clickhouseUrl: http://clickhouse.clickhouse.svc.cluster.local:8123
    clickhouseUsername: <clickhouse-user>
    clickhouseDatabase: chronicle
    retentionMonths: 24
    maxDateRangeDays: 92
    queryTimeoutMs: 10000
    rateLimitMax: 60
    rateLimitWindowMs: 60000
    towerBaseUrl: https://tower.<release-namespace>.svc.cluster.local:8080
  secrets:
    clickhousePassword: <clickhouse-password>
    rabbitmqUrl: amqp://chronicle:<password>@rabbitmq.rabbitmq.svc.cluster.local:5672/<vhost>

herald:
  config:
    towerBaseUrl: https://tower.<release-namespace>.svc.cluster.local:8080
  secrets:
    dbConnectionString: postgres://<user>:<password>@postgresql.postgres.svc.cluster.local:5432/herald
    rabbitmqUrl: amqp://herald:<password>@rabbitmq.rabbitmq.svc.cluster.local:5672/<vhost>
    operatorToken: <herald-operator-token>

keep:
  config:
    towerBaseUrl: https://tower.<release-namespace>.svc.cluster.local:8080
  secrets:
    dbConnectionString: postgres://<user>:<password>@postgresql.postgres.svc.cluster.local:5432/keep
    rabbitmqUrl: amqp://keep:<password>@rabbitmq.rabbitmq.svc.cluster.local:5672/<vhost>
    credentialSalt: <keep-credential-salt>

lookout:
  extraEnv: []
  secrets:
    rabbitmqUrl: amqp://lookout:<password>@rabbitmq.rabbitmq.svc.cluster.local:5672/<vhost>

portcullis:
  config:
    webUpstream:
      address: http://web.<release-namespace>.svc.cluster.local:3000
    towerUpstream:
      address: https://tower.<release-namespace>.svc.cluster.local:8080
    keepUpstream:
      address: http://keep.<release-namespace>.svc.cluster.local:8080
    lookoutUpstream:
      address: http://lookout.<release-namespace>.svc.cluster.local:3000
    tenants: {}

steward:
  config:
    towerUrl: https://tower.<release-namespace>.svc.cluster.local:8080

tower:
  config:
    provisioning:
      selfServiceEnabled: false
      baseDomain: <base-domain>
      defaultProvider:
        name: <provider-name>
        clientId: <client-id>
        discoveryUrl: <discovery-url>
        scope: [openid, email]
  secrets:
    dbConnectionString: postgres://<user>:<password>@postgresql.postgres.svc.cluster.local:5432/tower
    rabbitmqUrl: amqp://tower:<password>@rabbitmq.rabbitmq.svc.cluster.local:5672/<vhost>
    contactHashPepper: <tower-contact-hash-pepper>
    operatorToken: <tower-operator-token>
    default-provider-client-secret: <client-secret>

web:
  config:
    towerBaseUrl: https://tower.<release-namespace>.svc.cluster.local:8080
    keepBaseUrl: http://keep.<release-namespace>.svc.cluster.local:8080
    chronicleBaseUrl: http://chronicle.<release-namespace>.svc.cluster.local:3000
    internalJwtJwksUrl: https://authstar.<tenant-domain>/.well-known/jwks.json
```

What each choice is for:

| Values | Why |
| --- | --- |
| `chronicle.extraEnv: []`, `lookout.extraEnv: []` | the defaults read Kubernetes Secrets `chronicle-secrets` and `lookout-secrets`, which nothing makes; a pod whose env names a missing Secret never starts. Both services read the same values from their bundles. |
| `towerBaseUrl`, `towerUrl`, `towerUpstream` are `https://` | tower answers TLS only, with its SPIFFE certificate, which the callers verify ([ADR-0113](../../design/adrs/0113-node-services-verify-tower-s-certificate-against-the-spire-trust-bundle-and-its.md)) |
| `keepBaseUrl`, `keepUpstream` are `http://` | keep has no TLS listener ([ADR-0111](../../design/adrs/0111-portcullis-forwards-authstar-me-to-keep-over-its-plain-http-client-until-keep.md)) |
| `portcullis.config.tenants: {}` | portcullis needs the key; tower writes each tenant into it when you provision one |
| `tower.config.provisioning` | the identity provider every new tenant starts with ([ADR-0067](../../design/adrs/0067-tenant-creation-and-provisioning.md)); `default-provider-client-secret` is its client secret. `baseDomain` is the domain new tenants' hosts are made under. |
| `tower.config.provisioning.adminUpstreamBase`, left unset | where portcullis forwards each tenant's admin console, the `_admin` application tower writes. Left unset, the chart fills it with web's Service in the release namespace, `http://web.<release-namespace>.svc.cluster.local:<web.port>`. Set it only when web is served from somewhere else. Tower refuses to start without it ([ADR-0102](../../design/adrs/0102-signet-precedence-and-fallback-scope.md)). |
| `web.config.internalJwtJwksUrl` | web verifies portcullis's tokens with this one tenant's keys, at `authstar.<tenant-domain>`, the domain you give your first tenant |
| `dbConnectionString` users | the Database Job makes only the databases. Each service's user must already exist and own, or be granted all on, its database. |
| `tower.config.dbPoolMax`, `keep.config.dbPoolMax`, `herald.config.dbPoolMax`, left unset | the most connections that service's Postgres pool holds, in its server and in each of its CronJobs: a whole number of 1 or more, 10 when unset. A service refuses to start on any other value, naming `dbPoolMax`. Lower it when several installs share one small Postgres. The kluster harness sets 5 ([I-0093](../../design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md)). |

The `<vhost>` and RabbitMQ users are those of [RabbitMQ](#rabbitmq). The services' `extraEnv` defaults name `authstar-platform`; in Signet-Configured Mode their bundles override them ([ADR-0102](../../design/adrs/0102-signet-precedence-and-fallback-scope.md)), so they need no change.

Values transit Helm in plain text, and the release keeps them ([`chart/README.md` § Secrets in `values.yaml`](../../chart/README.md#secrets-in-valuesyaml)). Keep the file out of version control.

Check that the values render, and that the cluster accepts what they render, before you install:

```sh
helm template authstar oci://registry-1.docker.io/bytepunx/authstar --version <chart-version> \
  -n <release-namespace> -f authstar-values.yaml > authstar-rendered.yaml
kubectl -n <release-namespace> apply --dry-run=server -f authstar-rendered.yaml
rm authstar-rendered.yaml
```

**Run on kluster (2026-12-03)**, with the placeholders filled for namespace `s-0073`: `helm template` rendered both chart 0.1.0 and the working tree's chart (`helm lint` passed on the latter), and the server dry run accepted every object each rendered. For the working tree: 8 ServiceAccounts, 8 Services, 8 Deployments, 2 CronJobs, the hook's ConfigMap and Secret, and the two Jobs. The rendered file holds the secrets in plain text; delete it.

### Install the pinned chart

```sh
helm install authstar oci://registry-1.docker.io/bytepunx/authstar \
  --version <chart-version> \
  -n <release-namespace> \
  -f authstar-values.yaml \
  --timeout 10m
```

**Not run here**: the kluster account cannot mint signet's admin token, so the hook could not authenticate, and `s-0073` already holds the harness's install: `helm install --dry-run=server` stopped at `ServiceAccount "chronicle" in namespace "s-0073" exists and cannot be imported into the current release`. S-0071 moves kluster's deploy onto this chart and proves the install, fresh and redeployed, on every deploy.

Helm runs, in order:

1. **The Database Job** (`<release>-authstar-db-init`, hook weight `-5`). One container checks each Postgres database in `databases.postgres.databases` and creates the missing ones; a second does the same on ClickHouse. With `databases.create: false` it only checks ([`chart/README.md` § Database Job](../../chart/README.md#database-job-pre-install--pre-upgrade)).
2. **The provisioning hook** (`<release>-authstar-provision`, hook weight `0`). In order, stopping at the first failure:
   1. reads `SIGNET_ADMIN_ADDR` and `SIGNET_ADMIN_TOKEN`, and the services' config and secrets
   2. connects to RabbitMQ with each of chronicle's, herald's, keep's, lookout's, and tower's `rabbitmqUrl` (`hook.checks.rabbitmq`)
   3. lists signet's policies and creates whichever of [ADR-0103](../../design/adrs/0103-spiffe-scoped-signet-writes-retire-admin-tokens.md)'s four grants is missing (`hook.policies.create`)
   4. for chronicle, herald, keep, lookout, portcullis, steward, tower, and web: merges the values' config into the service's config in signet (`GetServiceConfig`, `PutServiceConfig`), then writes its secrets (`GetSOPSPublicKey`, `SyncBundle`)
3. **The release**: the ServiceAccounts, Services, Deployments, and CronJobs.

A failed Job fails the release, and no service starts on a fresh install. Both Jobs stay after they run, until the next install or upgrade replaces them, so their logs can be read:

```sh
kubectl -n <release-namespace> logs job/authstar-authstar-db-init --all-containers
kubectl -n <release-namespace> logs job/authstar-authstar-provision
```

A good provisioning run ends with `authstar-provision: success -- provisioned 8 service(s):`. A failed one ends with `authstar-provision: fatal: <message>`.

### What a failure means

| The log says | It means | Fix |
| --- | --- | --- |
| `database <db> is missing on <host> (checked with the credentials in Secret <secret>); create it, or install with databases.create true`, then `missing Postgres databases: <list>` or `missing ClickHouse databases: <list>` | `databases.create` is `false` and the database does not exist | create it, or set `databases.create: true` |
| a `psql` or `curl` error from the Database Job | the Job could not reach the server or log in | check `databases.postgres` or `databases.clickhouse`, and the users in `authstar-database-admin` |
| `databases: "<name>" is not a plain identifier` (from `helm install` itself) | a database name has a character other than lower-case letters, digits, and underscores | rename it in `databases.*.databases` |
| `missing required env var SIGNET_ADMIN_TOKEN` | the hook got no token | check `hook.adminTokenSecretRef` and the Secret's key |
| `config.ts: ...` | the hook's rendered config is malformed, or a service has no entry | check that service's `config` and `secrets` in the values; the message names the key |
| `rabbitmq check: service "<svc>" cannot connect to <host> vhost "<vhost>": <reason>` | that service's user cannot log in to the vhost, or the broker is not reachable from the release namespace | make the vhost and the user, or correct `<svc>.secrets.rabbitmqUrl` |
| `rabbitmq check: service "<svc>" ...: no rabbitmqUrl in its secrets` | the values have no `rabbitmqUrl` for that service | add it |
| `policy grants: ListPolicies failed: <error>` | the token may not list signet's policies, or signet's admin port did not answer | check the token's rights and `global.signet.adminAddr`; `Unauthenticated` means a token without `--audience signet` or an expired one |
| `policy grant <spiffe-id> -> put on <pattern>: CreatePolicy failed: <error>` | the token may not create policies | grant it, or set `hook.policies.create: false` and create the four grants yourself |
| `service "<svc>" failed at <call>: <svc>: <call> failed: <error>` | signet refused that write; services before it were written, the rest were not | `PERMISSION_DENIED`: the token lacks the right on `<signet-namespace>/<svc>`. `Unauthenticated`: a fresh token. `UNAVAILABLE`: signet is sealed or unreachable. Then upgrade again; every step is safe to repeat. |

An install that waits and ends in `timed out waiting for the condition` has a Job whose pod did not start: `kubectl -n <release-namespace> describe pod -l job-name=authstar-authstar-provision` names the image or volume it is waiting for.

### Check the install

```sh
for svc in chronicle herald keep lookout portcullis steward tower web; do
  kubectl -n <release-namespace> rollout status "deployment/$svc" --timeout=300s
done
```

A service that fails its rollout logs, on its last line, the bundle field it is missing: `kubectl -n <release-namespace> logs deployment/<svc>`.

**Run on kluster (2026-12-03)** in `s-0073`, against the harness's install of the same eight services: every rollout complete.

### Upgrade

Mint a fresh admin token into `signet-admin-token` ([The Secret that holds it](#the-secret-that-holds-it)), then:

```sh
helm upgrade authstar oci://registry-1.docker.io/bytepunx/authstar \
  --version <chart-version> \
  -n <release-namespace> \
  -f authstar-values.yaml \
  --timeout 10m
```

Both Jobs run again first. The hook merges each service's values `config` into the config signet holds ([`chart/README.md` § Hook semantics](../../chart/README.md#hook-semantics-pre-install--pre-upgrade), [ADR-0120](../../design/adrs/0120-the-chart-s-hook-merges-each-service-s-values-into-the-config-signet-holds.md)):

- It keeps what tower wrote into portcullis's config: the tenants you created, their `_admin` applications, and their key generations.
- Where the values set a key, the values win, so a value you change reaches signet. Each tenant's key generations are the exception: once signet holds them, tower owns them.
- It deletes no key. Removing a tenant or an application from the values leaves it in signet.
- `SyncBundle` adds or updates the values' secrets and deletes none, so the keys tower wrote into portcullis's bundle stay.

**Not run here**, for the reasons the install gives. The hook's unit tests show an upgrade with `tenants: {}` keeping a tenant tower wrote.

## Register an application

An application is a site of yours that portcullis fronts: portcullis signs users in on its host and forwards their requests to it with an internal JWT. It belongs to a tenant, which owns a domain, its identity providers, and its users ([ADR-0091](../../design/adrs/0091-tenant-owned-domains-and-the-authstar-admin-surface.md)). This section creates the first tenant and its first application:

1. Reach tower with the operator token.
2. Declare the tenant and the application in portcullis's configuration, in the values file.
3. Create the tenant in tower, which writes its keys and issues the first admin's invite.
4. Register the application in tower.
5. Route the tenant's hosts to portcullis.

### Reach tower

Operator calls go to tower with `tower.secrets.operatorToken` from the values file as a bearer token ([ADR-0021](../../design/adrs/0021-cli-operator-bootstrap.md)). The chart gives tower no Ingress; forward its port:

```sh
kubectl -n <release-namespace> port-forward svc/tower 18443:8080 &
export TOWER_URL=https://localhost:18443
export OPERATOR_TOKEN=<tower-operator-token>
```

tower serves TLS with its SPIFFE certificate, which your host does not trust, so the `curl` commands below pass `-k`. Calls that change something also need `X-Operator-Actor`, a name for you that tower records with the change.

steward, the operator console, makes the same calls from screens: forward `svc/steward` port 3000, open it, and connect with the operator token ([ADR-0045](../../design/adrs/0045-steward-operator-console.md), [ADR-0068](../../design/adrs/0068-tenant-creation-ui-surfaces.md)). Its Create Tenant and application screens send the requests below.

**Run by the golden path on kluster**: [`integration/scripts/scenario-golden-path.sh`](../../integration/scripts/scenario-golden-path.sh) forwards tower's port the same way and calls it with `curl -k` and the operator bearer. **Run on kluster (2026-12-03)**, from a pod in the namespace with no token: `curl -sk https://tower:8080/operator/tenants/acme/accounts` answered `403`, so tower serves the operator tree on that port and refuses a call without the token. The kluster account holds no operator token, so the calls with one were not run by hand.

### Declare the tenant in portcullis's configuration

portcullis reads every tenant and application it serves from its own configuration in signet, which the hook writes from `portcullis.config`. tower adds to it when you create a tenant, and a `helm upgrade` keeps what tower added: it merges the values into the configuration signet holds and deletes nothing ([Upgrade](#upgrade)). Declare the tenant, with every application it has, in the values file, so a fresh install writes it too. Replace `tenants: {}` under `portcullis.config`:

```yaml
portcullis:
  config:
    tenants:
      <tenant-slug>:
        status: active
        providers:
          <provider-name>:
            clientId: <client-id>
            discoveryUrl: <discovery-url>
            scope: [openid, email]
        cookie:
          domain: <tenant-domain>
          path: /
          maxAge: 604800
          httpOnly: true
          secure: true
        jwt:
          issuer: https://<tenant-domain>
          audience: <tenant-slug>
          expiresIn: 168h
        identityHashKeyGenerations:
          - version: 1
            effectiveFrom: "<today, as 2026-12-03T00:00:00Z>"
        applications:
          _admin:
            hosts: [authstar.<tenant-domain>]
            server:
              publicUrl: https://authstar.<tenant-domain>
            upstream:
              base: http://web.<release-namespace>.svc.cluster.local:3000
            auth:
              loginUrl: /oauth2/select
            providers: [<provider-name>]
          <app-slug>:
            hosts: [<app-host>]
            server:
              publicUrl: https://<app-host>
            upstream:
              base: <your application's in-cluster URL>
            auth:
              loginUrl: /oauth2/select
            providers: [<provider-name>]
```

| Key | What it is |
| --- | --- |
| `providers` | the tenant's identity providers; with the default provider of `tower.config.provisioning`, tower writes this provider's client secret into portcullis's bundle when it creates the tenant |
| `cookie`, `jwt` | the session cookie on the tenant's domain, and the session token's issuer and audience |
| `identityHashKeyGenerations` | the first generation of the key portcullis hashes identities with; tower writes the key, `tenant-<tenant-slug>-identity-hash-key-1` ([ADR-0027](../../design/adrs/0027-portcullis-computed-identity-hash.md)) |
| `applications._admin` | the tenant's admin surface on `authstar.<tenant-domain>`, as tower writes it; it also serves the tenant's JWKS, which services verify portcullis's tokens with ([ADR-0086](../../design/adrs/0086-jwks-endpoint-for-internal-jwt-verification.md)) |
| `applications.<app-slug>` | your application: the hosts portcullis answers for it, its public URL, where portcullis forwards its requests, and the providers its users may sign in with |

Tower writes the `_admin` application's `upstream.base` from `tower.config.provisioning.adminUpstreamBase`. Left unset, that is web in the release namespace, as the [values file](#the-values-file) says.

Apply it with an upgrade, minting a fresh token first as [Upgrade](#upgrade) says. The upgrade merges these keys into what signet holds, so it keeps anything tower already wrote, and tower's key generations win over `identityHashKeyGenerations` here once signet holds them.

```sh
helm upgrade authstar oci://registry-1.docker.io/bytepunx/authstar \
  --version <chart-version> -n <release-namespace> -f authstar-values.yaml --timeout 10m
```

**Not run here**, for the reasons [Install the pinned chart](#install-the-pinned-chart) gives. kluster declares its tenant `acme` and its applications the same way, in portcullis's configuration file ([`integration/config/authstar/portcullis.yaml`](../../integration/config/authstar/portcullis.yaml)), before the golden path creates `acme` in tower.

### Create the tenant

```sh
curl -sk -X POST "$TOWER_URL/tenants" \
  -H "Authorization: Bearer $OPERATOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"slug":"<tenant-slug>","name":"<tenant name>","domain":"<tenant-domain>","adminEmail":"<first-admin-email>"}' \
  -w '\n%{http_code}\n'
```

tower answers `201`, or `200` when the tenant exists already; the request is safe to repeat ([ADR-0067](../../design/adrs/0067-tenant-creation-and-provisioning.md)). It:

1. creates the tenant, its `_admin` application, and the tenant's built-in roles
2. gives the tenant the default provider from `tower.config.provisioning`
3. writes the tenant's session and internal signing keys, its identity-hash key, and the provider's client secret into portcullis's bundle, and its contact-hash pepper into tower's own
4. adds the `_admin` application to the tenant's entry in portcullis's configuration, leaving the rest of the entry as you declared it
5. issues an invite to `adminEmail` that grants the tenant's full admin permissions, and asks herald to send it

Without `domain`, the tenant waits for one, and steps 4 and 5 run when you give it ([ADR-0093](../../design/adrs/0093-domain-pending-tenant-provisioning.md)):

```sh
curl -sk -X PATCH "$TOWER_URL/tenants/<tenant-slug>/domain" \
  -H "Authorization: Bearer $OPERATOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"domain":"<tenant-domain>"}'
```

tower and portcullis each restart once, within a minute or two, to load what tower wrote to their bundles. Each logs `acquired restart lock` or `restart lock acquired` when it begins. Each server starts again inside its own container, under a restart supervisor that is the container's PID 1 ([ADR-0117](../../design/adrs/0117-tower-herald-and-keep-run-a-restart-supervisor-as-pid-1-that-starts-the-server.md), [ADR-0121](../../design/adrs/0121-chronicle-and-portcullis-run-a-restart-supervisor-as-pid-1-too-so-neither.md)), so neither pod's `RESTARTS` count rises. Each logs a line containing `listening on` when it is back. Wait for both before you sign in:

```sh
kubectl -n <release-namespace> logs deployment/tower -f
kubectl -n <release-namespace> logs deployment/portcullis -f
```

portcullis logs at info unless its `RUST_LOG` sets another level.

Start the `kubectl port-forward` to tower again if it ended.

**Run by the golden path on kluster**: step 1 of [`integration/scripts/scenario-golden-path.sh`](../../integration/scripts/scenario-golden-path.sh) sends this `POST /tenants`, then the `PATCH` when the tenant has no domain, and waits for both restarts by these log lines and readiness.

#### A config pushed into portcullis's bundle

A config that you or a consumer pushes into portcullis's bundle with `signet bundle push <repo> --config-path <dir>` reaches a running portcullis the same way. portcullis's bundle watch sees the change, waits out a 5 s debounce and signet's restart lock, and restarts inside its container. The hosts the new config registers are routed within seconds, with no rollout, and the pod's `RESTARTS` count does not rise.

Read portcullis's watch lines since the push:

```sh
kubectl -n <release-namespace> logs deployment/portcullis --since=10m | grep -E 'signet bundle|restart lock|listening on'
```

Each watch line carries `namespace` and `service`, the bundle portcullis watches. A push it acts on logs these, in this order:

| Line | Means |
|------|-------|
| `signet bundle watch opening`, then `signet bundle watch opened` | The watch opened a stream, at startup or on a reopen (`reopen=true`) |
| `signet bundle watch ignored event`, with `event_type` and `revision` | An event that is not a change, such as the one signet sends when a stream opens |
| `signet bundle changed while the watch was closed`, with `last_revision` and `revision` | The bundle changed while no stream was open; it counts as a change |
| `signet bundle change noticed` | The watch saw a change |
| `waiting for signet restart lock` | The debounce ended |
| `signet restart lock acquired` | portcullis holds the lock and restarts |
| `portcullis listening on` | The new process serves the new config |

A missing line tells you where it stopped:

| What the log shows | What happened |
|--------------------|---------------|
| No `change noticed` after the last `opened` | The watch never saw the push. Check that the `namespace` and `service` match what you pushed |
| `opening` with no `opened` after it | The stream's open is still waiting on signet |
| `signet bundle watch ended` again and again | The stream keeps breaking; its `err` field says why |
| `waiting for signet restart lock` with no `restart lock acquired` | The watch saw the push and waits for the lock another replica holds |
| `restart lock acquired` with no `listening on` | The restart did not finish |

[`portcullis/TESTING.md` § Bundle watch log lines](../../portcullis/TESTING.md#bundle-watch-log-lines-s-0118) gives the fields of each line.

Read the push's own output too. signet merges a pushed config three ways against the content of the last push to that bundle ([signet#45](https://github.com/bytepunx/signet/issues/45)). Tower patches portcullis's config whenever it provisions a tenant or rotates a key. After such a patch, a second push that changes the same keys can be reported as `config(s) conflicted` and applied nowhere, while the CLI still exits 0. portcullis then has nothing to pick up.

### Register the application in tower

tower keeps its own record of each application, which its roles, API keys, and keep's plans name. It writes nothing to portcullis for it.

```sh
curl -sk -X POST "$TOWER_URL/operator/tenants/<tenant-slug>/applications" \
  -H "Authorization: Bearer $OPERATOR_TOKEN" \
  -H "X-Operator-Actor: <your-name>" \
  -H "Content-Type: application/json" \
  -d '{"slug":"<app-slug>","name":"<app name>","hosts":["<app-host>"],"publicUrl":"https://<app-host>"}' \
  -w '\n%{http_code}\n'
```

Roles your application grants are defined the same way, on `POST /operator/tenants/<tenant-slug>/role-definitions` with `{"name":"<role>","scope":{"application":"<app-slug>"}}`. A user needs none to sign in.

**Run by the golden path on kluster**: step 4c sends this request, and the role definition, for its application `chronicle`.

### Route the tenant's hosts to portcullis

portcullis listens on port 3710 (`portcullis.port`) and tells tenants and applications apart by the request's `Host`. The chart makes no Ingress. Point `authstar.<tenant-domain>` and `<app-host>` at the `portcullis` Service through your ingress controller or load balancer, terminating TLS there: the session cookie is `secure`, so browsers send it only over HTTPS.

**Not run here**: kluster reaches portcullis through a port-forward with the `Host` header set, and terminates no TLS for it.

## Sign in

This is the login the golden path checks. The first admin signs in by redeeming the invite tower issued; later users sign in the same way, without one.

1. Find the invite's token, if the email has not reached the admin:

   ```sh
   curl -sk "$TOWER_URL/operator/tenants/<tenant-slug>/invites?status=pending" \
     -H "Authorization: Bearer $OPERATOR_TOKEN"
   ```

2. Open `https://<app-host>/oauth2/<provider-name>/login?invite=<invite-token>` in a browser. portcullis keeps the invite in a cookie and redirects to the identity provider.
3. Sign in at the identity provider as `<first-admin-email>`.
4. The provider redirects to `https://<app-host>/oauth2/<provider-name>/callback`. portcullis resolves the user at tower, which creates the account and redeems the invite, and sets the session cookie `jwt` on the tenant's domain. Requests to `<app-host>` with that cookie go through to the application.

The application now receives each request with the user's internal JWT. Check that tower made the account:

```sh
curl -sk "$TOWER_URL/operator/tenants/<tenant-slug>/accounts" \
  -H "Authorization: Bearer $OPERATOR_TOKEN" \
  -H "X-Operator-Actor: <your-name>"
```

It answers `200` with a list holding the account.

**Run by the golden path on kluster**, without a browser: step 2 of [`integration/scripts/scenario-golden-path.sh`](../../integration/scripts/scenario-golden-path.sh) follows the same redirects with `curl`, signs in to Dex as `admin@example.com`, and passes when the callback sets the `jwt` cookie; step 3 sends this accounts request and passes on a non-empty list. The browser sign-in itself was not run by hand. **Run on kluster (2026-12-03)**, the first redirect, from a pod in the namespace: `curl -s -D - -H "Host: acme.authstar.app" http://portcullis:3710/oauth2/dex/login` answered `302` to Dex's `/auth` with PKCE, `redirect_uri=https://acme.authstar.app/oauth2/dex/callback`, and the `oauth2-state` and `oauth2-pkce-verifier` cookies on the tenant's domain.

## Known problems

These are open on 2026-12-03, and an operator meets them on day one:

| Issue | What you see |
| --- | --- |
| [I-0057](../../design/issues/I-0057-herald-crash-loops-at-boot-after-its-signet-coordinated-restart-consequent-s.md) | herald crash-loops at boot after a signet-coordinated restart |
| [I-0070](../../design/issues/I-0070-chart-0-1-0-s-default-images-for-portcullis-steward-web-and-the-hook-cannot-be.md) | chart 0.1.0's portcullis, steward, web, and hook images cannot be pulled |

[I-0046](../../design/issues/I-0046-tower-crashes-on-an-unhandled-pg-error-event-when-the-shared-postgres-drops-its.md), tower crashing when Postgres drops its connection, is fixed. So is [I-0061](../../design/issues/I-0061-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md): portcullis restarts after tower rotates a tenant's identity-hash key, since it depends on signet-client 0.7.2.

## Out of scope

This repository publishes the chart and this guide. Two installs elsewhere move onto the published chart in their own repositories, not here:

- kluster's `authstar` profile, which installs authstar for local clusters
- `bytepunx/deploy`'s `apps/authstar-platform`, which installs it for the hosted platform

The projects waiting on those moves to install authstar beside signet are spotter, broadkeep, marketeer, loci, and xeno-emporia.
