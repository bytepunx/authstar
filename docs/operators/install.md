---
title: Install authstar beside signet
updated: 2026-12-03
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
| SPIRE, with the SPIFFE CSI driver (`csi.spiffe.io`) | kluster's `authstar` profile; its version is not pinned in this repository | kluster, 2026-12-03 | a pod mounting `csi.spiffe.io` sees `spire-agent.sock` |
| signet | chart 0.11.3 (app v0.11.3) from `oci://ghcr.io/bytepunx/charts/signet` | `helm show chart`, 2026-12-03 | `signet status` reports unsealed; ports 8443 and 8444 answer in-cluster |
| Postgres | 16 (the Database Job's client image `postgres:16-alpine`); the server version was not read | kluster, 2026-12-03 | `pg_isready` answers `accepting connections` |
| RabbitMQ | 4.1.3 | kluster, 2026-12-03 | port 5672 answers; the vhost and five users exist |
| ClickHouse | 25.7.5.34 | kluster, 2026-12-03 | `GET /ping` answers `Ok.` |
| An OpenID Connect identity provider | Dex, in kluster; its version is not pinned in this repository | kluster, 2026-12-03 | its discovery document answers |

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
