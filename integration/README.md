# authstar-integration

## What this is

> Since 2026-10-21 this harness lives in the `bytepunx/authstar` monorepo as `integration/`. The services it deploys are its siblings at `../<service>`. Design links point at `../design/adrs/`.

The harness stands the full authstar stack up on a disposable kluster cluster, one
namespace per story, and runs `scripts/scenario-golden-path.sh` against it: a
repeatable, scripted test of the golden path (tenant provisioning → portcullis auth →
tower → keep billing → herald key rotation → chronicle analytics) against a real
cluster.

There is one deploy: `flai kluster deploy S-nnnn` runs
[`../scripts/kluster-deploy.sh`](../scripts/kluster-deploy.sh), which installs the
chart, [`../chart/`](../chart/README.md), with [`values/kluster.yaml`](values/kluster.yaml)
and the namespace's own chart values. `flai kluster promote` deploys main the same way
into `authstar`. The chart is the one definition of authstar's workloads (S-0071, S-0072).
See "Story namespaces through flai's `kluster:` block" below.

No git repository is registered with signet. Each service's config comes from
`config/authstar/<service>.yaml` and each secret from `scripts/lib-secrets.sh`.
[`../scripts/kluster-signet-push.mjs`](../scripts/kluster-signet-push.mjs) builds them,
with the namespace's own values, into the chart's values, and the chart's hook writes
them to signet. So a branch's change to `config/authstar/*.yaml` reaches the cluster at
the next `flai kluster deploy` (I-0014). Until S-0031 the harness registered
`bytepunx/authstar-integration` with signet on `main`, so a branch's config change never
reached the cluster. Archiving that repository stays the operator's action.

A real infinite-loop bug in herald's comms consumer (confirmed live at 1,300+
messages/second) was found, **fixed**, and **re-verified live against a fresh
cluster** — see "FIXED: herald's comms consumer could loop infinitely" under
"Golden-path scenario" below for the full writeup, including a correction to the
live-debugging theory recorded at the time.

**Blocked, separately**: herald's `POST /operator/rotate-keys` still can't durably
distribute its real key to tower — not an infinite-loop risk (that's fixed), but
`comms.*` payloads are still encrypted with a throwaway ephemeral key tower generates
every boot, so every send still fails (cleanly, as `communication.failed`, no loop) with
a decryption error. Root cause confirmed live and filed upstream as
[bytepunx/signet-clients#49](https://github.com/bytepunx/signet-clients/issues/49) — no
`signet-clients` language SDK provides a way to actually produce a SOPS-encrypted secret,
so every `pushSecret`/admin-push call in any language silently stops working after
signetd's next reconciliation cycle. Nothing this repo (or `authstar-tower`/
`authstar-herald`) owns can fix this — waiting on that issue.

## Directory layout

```text
kluster.yaml             the cluster flai kluster up makes: name, profile, trust
                         domain (kluster's "authstar" profile -- SPIRE + signet +
                         RabbitMQ + Dex + Postgres + ClickHouse)
values/
  kluster.yaml           the chart values every namespace shares (see "How the
                         kluster deploy installs the chart" below)
manifests/
  00-namespace.yaml      the "authstar" namespace; the deploy makes each
                         namespace with kubectl create namespace instead
  admin-rbac.yaml        signet-admin RBAC fix (see its own header comment),
                         applied by the deploy beside the chart
  18-ws-echo.yaml        the WebSocket echo upstream golden-path step 2b
                         opens a WebSocket to (see "Step 2b" below); its
                         script comes from ConfigMap ws-echo, which the
                         deploy makes from scripts/ws-echo-upstream.mjs
scripts/
  lib.sh                 helpers the golden path and the deploy share: step
                         logging and the signet restart waits
  lib-admin-grants.sh    golden-path step 2's grant top-up for its admin
                         account, ensure_admin_grants (see "Golden-path
                         scenario" below)
  lib-secrets.sh         the plaintext source of record for every
                         placeholder secret value (see below)
  harness-tls.sh         the harness CA and the JWKS host's cert (see "The
                         tenant's JWKS host in-cluster" below)
  chronicle-tls-front.mjs
                         the TLS front sidecar's script, its one source
  scenario-golden-path.sh
                         the repeatable, scripted cross-service test --
                         see "Golden-path scenario" below
  ws-echo-upstream.mjs   the WebSocket echo upstream's script, its one
                         source (see "Step 2b" below)
  ws-client.mjs          step 2b's raw-handshake WebSocket client
config/authstar/<service>.yaml
                         plain (non-secret) config per service. MUST be a flat
                         file at exactly <config-root>/<namespace>/<service>.yaml
                         — signet's own ParseConfigPath (internal/gitops/path.go)
                         requires exactly 2 path components after the config
                         root and errors otherwise. An earlier version of this
                         repo nested these one level deeper
                         (config/authstar/<service>/config.yaml, on the theory
                         that non-trivial config needed its own directory) —
                         that never actually synced: signet's gitops sync
                         silently ignored every file at 3+ components, so
                         every service's config bundle was empty. Only
                         portcullis noticed (Rust's Bundle struct fails loudly
                         on a missing required field); tower/keep/herald
                         appeared to work because dbConnectionString/
                         rabbitmqUrl are also provisioned as secrets with a
                         `bundle.field ?? secrets.field` fallback in their own
                         code — the secret half masked the broken config half.
                         Confirmed for real against a live cluster, not
                         theoretical.
```

## Story namespaces through flai's `kluster:` block

`system-flow.yaml`'s `kluster:` block lets flai run this harness's cluster. It deploys each story in review into its own namespace and promotes main into `authstar` (system-flow's `design/system/kluster.md`). The cluster is `kluster.yaml` in this folder, profile `authstar`, which installs signet, RabbitMQ, Postgres, ClickHouse, and Dex once. Every namespace shares them. Its `dex.redirect-uris` registers acme's callback, `https://acme.authstar.app/oauth2/dex/callback`, on Dex's static client `authstar`, which the golden path's login needs ([I-0100](../design/issues/I-0100-the-shared-kluster-dex-no-longer-registers-https-acme-authstar-app-oauth2-dex.md)). A change to `kluster.yaml` reaches the shared cluster only when the operator runs `kluster up` with it again; a story's deploy does not apply it.

| Step | Script | What it does |
|------|--------|--------------|
| Build, one per component | [`scripts/kluster-build.sh`](../scripts/kluster-build.sh) | Builds `docker.io/bytepunx/authstar-<service>:$FLAI_KLUSTER_TAG` for each of the eight services, and `docker.io/bytepunx/authstar-chart-hook` from `chart/hook` for the `hook` component, under the same tag. flai then loads them into the cluster's nodes. A build that fails on a transient registry failure, such as Docker Hub's token endpoint dropping the connection while a base image loads, or on a host short of memory (`cannot allocate memory`, I-0097), runs again a bounded number of times; any other failure fails at once (see [`scripts/README.md`](../scripts/README.md) for its variables) |
| Deploy | [`scripts/kluster-deploy.sh`](../scripts/kluster-deploy.sh) | Installs the chart, `chart/`, as Helm release `authstar` in the namespace, the artifact a consumer installs. See "How the kluster deploy installs the chart" below |
| Teardown | [`scripts/kluster-teardown.sh`](../scripts/kluster-teardown.sh) | Uninstalls the namespace's `authstar` release first, when it has one, so its workloads go with it. Then it removes the vhost, user, databases, policies, and the namespace's signet bundles, the last through [`scripts/kluster-signet-remove.mjs`](../scripts/kluster-signet-remove.mjs); flai then deletes the namespace, and the chart's hook Jobs with it. A second run passes. It keeps a report of what each step found and removed, and the outcome, in the main checkout's `.flai-cache/kluster/teardowns/` |

flai builds and loads the components of the main checkout's `system-flow.yaml`, not the story branch's, so a component a story adds is neither built nor loaded by that story's deploys ([I-0072](../design/issues/I-0072-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md)). The deploy script stops first, with exit 3 and before any cluster command, when the branch's `kluster.components` names a component main's manifest lacks, naming it. Land the component, its `scripts/kluster-build.sh` case, and its test on main first, the manifest written with `flai manifest set`, then sync the story and deploy again.

A story's namespace is its ID in lower case, `s-0019`, with prefix `s0019_`. The default namespace `authstar` has no prefix, so main keeps the profile's names. The deploy keeps the namespace's operator tokens, for the golden path, in `.flai-cache/kluster/state/<namespace>/tokens.env`.

### How the kluster deploy installs the chart

The deploy runs `helm upgrade --install authstar chart --namespace <namespace> --wait` with two values files. The second wins where they overlap.

| Values file | Written by | Holds |
|-------------|------------|-------|
| [`values/kluster.yaml`](values/kluster.yaml) | the repository; no secret | What every namespace shares: the trust domain, signet's addresses (the services on the workload port, the hook on the admin port), the Secrets the deploy makes for the hook's token and the database admin, the imported images' repositories, an empty `imagePullSecretName`, and the fixed parts of the TLS front |
| `.flai-cache/kluster/state/<namespace>/chart-values.yaml` | [`scripts/kluster-chart-values.sh`](../scripts/kluster-chart-values.sh), each deploy; mode 0600, never committed or printed | The namespace's own: `global.signet.namespace`, every image's tag `$FLAI_KLUSTER_TAG`, the prefixed databases, each service's `config` and `secrets` as [`scripts/kluster-signet-push.mjs`](../scripts/kluster-signet-push.mjs) builds them, the TLS front sidecar's image, and each service's env with the namespace's hosts |

The chart's own Jobs do what the deploy used to do itself:

- Its database Job makes `<prefix>tower`, `<prefix>keep`, `<prefix>herald` on Postgres and `<prefix>chronicle` on ClickHouse.
- Its signet hook writes each service's config and secrets into the signet namespace of the same name, and makes ADR-0103's four policy grants.

The deploy still does, in order:

1. It runs `scripts/check-harness-tower-urls.sh` (I-0006).
2. It reads the shared services the chart needs: the RabbitMQ, Postgres, and ClickHouse pods, named by the `KLUSTER_*` namespace and pod variables, and signet's Deployment `signet/signet`. When any cannot be read, it stops before it changes anything in the cluster, with one message naming each missing service, its namespace and object, and kubectl's own error, and saying to bring the kluster up with its profile's shared services. A half-made kluster then fails in seconds, not minutes later inside the database Job (S-0115).
3. It applies the Namespace alone, since the chart makes the service accounts, and `manifests/admin-rbac.yaml`.
4. It deletes the eight services' Deployments, Services, and ServiceAccounts, and the two CronJobs, that release `authstar` does not own. kluster's profile, or the static manifests S-0072 deleted, left them, and Helm will not install over an object it does not own. In the default namespace this removes the profile's services, made from `latest`.
5. It makes the namespace's RabbitMQ vhost and user. The chart names them a prerequisite and only checks them ([ADR-0119](../design/adrs/0119-the-chart-provisions-no-rabbitmq-vhost-or-users-they-are-an-install.md)).
6. It makes Secret `authstar-database-admin` from the shared Postgres and ClickHouse admin credentials, and Secret `authstar-hook-signet-token` from a fresh signet-admin token. Neither value is printed.
7. It writes the namespace's chart values.
8. It makes Secret `authstar-tls` from the harness CA, ConfigMap `chronicle-tls-front` from [`scripts/chronicle-tls-front.mjs`](scripts/chronicle-tls-front.mjs), and ConfigMap `ws-echo` from `scripts/ws-echo-upstream.mjs`.
9. It marks tower, keep, herald, chronicle, and portcullis, then runs helm.
10. It applies `manifests/18-ws-echo.yaml`, the harness's own echo upstream, and waits for the eight services' rollouts and `ws-echo`'s.
11. It waits for the restarts the hook set off. The hook replaces the five services' bundles with the namespace's keys, so a redeploy over running services restarts them under signet's restart lock after helm's wait has passed (I-0040). The waits are the golden path's (see "Waiting for the restarts the golden path sets off").

The deploy keeps the namespace's operator tokens, for the golden path, in `.flai-cache/kluster/state/<namespace>/tokens.env`, and its fresh keys in `signet-secrets.json` beside it, so a redeploy writes the same ones.

What the harness needs and a consumer's install does not stays in the harness's values, not in the chart's defaults:

| Setting | Why it stays in the harness |
|---------|-----------------------------|
| The TLS front on chronicle, keep, and web: `extraContainers`, `extraVolumes`, `extraVolumeMounts`, `hostAliases`, `podSecurityContext`, and `NODE_EXTRA_CA_CERTS` | It serves the tenant's JWKS host inside the pod with the harness's own CA (S-0017, I-0007; see "The tenant's JWKS host in-cluster"). A consumer's tenants have real domains with real TLS. The chart takes the pieces as generic options, empty by default |
| `imagePullSecretName: ""` | flai imports the images into the cluster's nodes, so nothing is pulled and the kluster has no pull Secret |
| Each service's `extraEnv`, built by `kluster-signet-push.mjs` with the namespace's hosts | The chart's defaults name the `authstar-platform` namespace and Secrets, `chronicle-secrets` and `lookout-secrets`, that the kluster lacks |

To run the golden path against a story's namespace, name the namespace and its tokens. The scenario then reaches that namespace's services and its prefixed databases, and sends the operator tokens its deploy made:

```sh
KUBECONFIG=.flai-cache/kluster/kubeconfig KLUSTER_NAMESPACE=s-0006 \
  KLUSTER_TOKENS=.flai-cache/kluster/state/s-0006/tokens.env \
  integration/scripts/scenario-golden-path.sh
```

From the operator's shell, never an agent's:

```sh
flai kluster up                 # bring the cluster up from integration/kluster.yaml
flai kluster deploy S-0019      # build, load, and deploy a story into s-0019
flai kluster teardown S-0019    # remove s-0019 and what it made in the shared services
flai kluster promote            # build and deploy main's head into authstar
```

With the `kluster` host action on, `flai serve` runs these on its own as stories enter and leave review. When the cluster's containers restart, k3d gives its API a new port, and the kubeconfig flai keeps in `.flai-cache/kluster/kubeconfig` goes stale (I-0023). The deploy, signet, and teardown scripts follow the moved port themselves, and so does main's promote, which runs the deploy script. Their cluster check reads the port k3d's load balancer publishes now and goes on with a kubeconfig copy naming it, in `.flai-cache/kluster/state/<namespace>/kubeconfig`. They never write flai's kept kubeconfig. When they heal the port they log a warning naming it: flai's own steps after the deploy script, such as making the ServiceAccount `flai-agent`, still read the kept kubeconfig and fail a deploy that passed. That defect is flai's, transferred to system-flow ([I-0074](../design/issues/I-0074-after-the-k3d-api-port-moves-flai-kluster-deploy-s-flai-agent-serviceaccount.md)). Run `flai kluster up` to write it again when you see that warning, when a script fails saying it could not find the port, and for anything that reads the kept kubeconfig itself, such as the golden-path command above. `KLUSTER_DRY_RUN=1` makes the deploy and teardown scripts print each cluster command instead of running it. The `FLAI_KLUSTER_*` variables must be set by hand then, as the header of `scripts/lib-kluster.sh` lists them.

Once a teardown passes, flai deletes the namespace's record and its logs under `.flai-cache/kluster/logs/<namespace>`, the teardown's own log among them (I-0024). Read the teardown's report instead. The teardown writes it to `.flai-cache/kluster/teardowns/<namespace>-<UTC timestamp>.log` in the main checkout, even when it runs in a story's worktree, and flai leaves it there. It names each step, what the step found and removed, and the outcome, passed or failed at a named step; a dry run writes one too. `KLUSTER_TEARDOWN_REPORTS` names another folder. From the main checkout, the newest report of `s-0019`:

```sh
cat "$(ls -t .flai-cache/kluster/teardowns/s-0019-*.log | head -n 1)"
```

## Standing the stack up

The kluster deploy is the one way: `flai kluster up` makes the cluster, `flai kluster deploy S-nnnn` deploys a story into its namespace, `flai kluster promote` deploys main into `authstar`, and `flai kluster teardown S-nnnn` removes a story's namespace. "Story namespaces through flai's `kluster:` block" above lists the scripts behind each and what the deploy does, in order.

The chart's hook does what a signet provisioning step would:

- It makes the four [ADR 0103](../design/adrs/0103-spiffe-scoped-signet-writes-retire-admin-tokens.md) cross-service policy grants (`hook.policies.create`, [`../chart/hook/src/policies.ts`](../chart/hook/src/policies.ts)): herald's SPIFFE ID → `put` on tower's, keep's, and portcullis's namespace/service, and tower's SPIFFE ID → `put` on portcullis's. keep needs none (it only ever writes its own bundle).
- It writes each service's config and secrets, from the values the deploy built, into the signet namespace of the same name.

The deploy applies `manifests/admin-rbac.yaml` before helm, since signetd's admin RPCs answer 403 without it (see the file's own comment).

To see what a namespace's bundles hold without a cluster, run [`../scripts/kluster-signet-push.mjs`](../scripts/kluster-signet-push.mjs) with `KLUSTER_DRY_RUN=1` and the `FLAI_KLUSTER_*` variables its header lists. It prints each bundle's config and secret names, never a value. [`../scripts/kluster-chart-values.sh`](../scripts/kluster-chart-values.sh) writes the values the deploy installs with.

### Secret values live in `lib-secrets.sh`

`scripts/lib-secrets.sh` is the plaintext source of record for every placeholder secret.
`kluster-signet-push.mjs` reads each value from it, with the namespace's own values in
place of some (see its header): its own `dbConnectionString`, `rabbitmqUrl`, and
`operatorToken`, and fresh EC keys, `dev-placeholder-` values, and hex secrets. These
values work only against a disposable local cluster.

The SOPS-encrypted files the old repository sync handed to signet, `.sops.yaml` and
`secrets/authstar/**/*.yaml`, were deleted in S-0048: nothing read them once the push
took its values from `lib-secrets.sh`.

### Regenerating placeholder secrets

`scripts/lib-secrets.sh` was generated from one Python script (not committed to this
repo — it shelled out to `openssl` for the EC/RSA key material and was run once at
authoring time). To rotate a placeholder value, edit `lib-secrets.sh`'s
`SECRET_VALUE__<service>__<name>` variable and deploy again. A namespace keeps the fresh
values it was given in `.flai-cache/kluster/state/<namespace>/signet-secrets.json`, so a
redeploy writes the same ones; remove that file to give it new ones.

The deploy does not write portcullis's `tenant-acme-identity-hash-key-1`. Tower's
provisioning writes it once, with a random value, on the golden path's first run, and the
admin's identity is hashed with it (`tower/src/routes/provisioning.ts`). A deploy that wrote
it again replaced it on every in-place redeploy, so the next login made a second admin
account with no grants ([I-0092](../design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md)).
`lib-secrets.sh` lists it under `PROVISIONED_SECRET_ENTRIES`, with no value, so that a
teardown still deletes it. Until the first provisioning, portcullis starts with a warning
that the key is missing and drops that generation.

## What's provisioned, per service

Confirmed against each service's **actual code**, not just ADRs (see the task's own
research notes for full file:line citations — summarized here). ADR 0014 covers
portcullis/tower specifically; the `ns/authstar/sa/<service>` namespace convention for
the other 6 is extrapolated from ADR 0004's generic pattern plus tower/keep/herald's own
`SIGNET_NAMESPACE`-from-env plumbing, since no ADR pins down every service by name.

| Service | Secrets | Config | Live signet wiring in app code? |
|---|---|---|---|
| tower | `dbConnectionString`, `rabbitmqUrl`, `contactHashPepper`, `operatorToken`, `default-provider-client-secret`, `tenant-acme-contact-hash-pepper` | `dbConnectionString`, `rabbitmqUrl`, `provisioning.*` | Yes |
| keep | `dbConnectionString`, `rabbitmqUrl`, `stripe-secret-key-acme`, `stripe-webhook-secret-acme`, `credentialSalt` | `dbConnectionString`, `rabbitmqUrl`, `towerBaseUrl` | Yes |
| herald | `dbConnectionString`, `rabbitmqUrl`, `operatorToken` | `dbConnectionString`, `rabbitmqUrl`, `towerBaseUrl` | Yes |
| lookout | `rabbitmqUrl` | `rabbitmqUrl` | **No** — reads `LOOKOUT_RABBITMQ_URL` env var directly; scope provisioned ahead of the wiring landing (the chart sets its bootstrap `SIGNET_*` env vars, `chart/templates/lookout/deployment.yaml`, but they take effect only once lookout's own companion PR merges) |
| chronicle | `clickhousePassword`, `rabbitmqUrl` | `clickhouseUrl`, `clickhouseUsername`, `clickhouseDatabase`, `towerBaseUrl`, `retentionMonths`, `maxDateRangeDays`, `queryTimeoutMs`, `rateLimitMax`, `rateLimitWindowMs` | Yes — `SIGNET_*`, which the chart sets from `global.signet.*`, selects Signet-Configured Mode; no shared JWT secret since S-0009 (see `docs/operators/chronicle-configuration.md`) |
| portcullis | `tenant-acme-session-key`, `tenant-acme-internal-key`, `tenant-acme-provider-dex-client-secret` (`tenant-acme-identity-hash-key-1` is tower's provisioning's, see above) | `webUpstream`, `towerUpstream`, `tenants.acme.*` (full `Bundle` struct shape) | Yes (Rust, `authstar-config` crate) |
| steward | *(none)* | `towerUrl`, `heraldUrl` | Yes — `SIGNET_*`, which the chart sets from `global.signet.*`, selects Signet-Configured Mode, whose `towerUrl` overrides `TOWER_URL` (`steward/src/lib/server/env.ts`); `heraldUrl` is no longer read |
| web | *(none)* | `towerBaseUrl`, `keepBaseUrl`, `chronicleBaseUrl`, `publicTowerBaseUrl`, `internalJwtJwksUrl` | Yes — `SIGNET_*`, which the chart sets from `global.signet.*`, selects Signet-Configured Mode (`web/src/lib/server/config.ts`); without `SIGNET_ADDR` web reads plain env vars |

Tower answers TLS only, with its SPIFFE SVID. Every in-cluster tower URL the harness gives, each `towerBaseUrl`, `towerUrl`, and `towerUpstream.address` in `config/authstar/` and each `TOWER_*_URL` in the chart's values (`values/`, `../chart/values.yaml`), is `https://`. herald, keep, chronicle, steward, and web verify tower's SVID against the SPIRE trust bundle through their `tower-tls.ts`, for tower's origin alone ([ADR 0113](../design/adrs/0113-node-services-verify-tower-s-certificate-against-the-spire-trust-bundle-and-its.md)). [`scripts/check-harness-tower-urls.sh`](../scripts/check-harness-tower-urls.sh) fails on any that is `http://`, naming the file and line. `scripts/kluster-deploy.sh` runs it before it deploys anything, and the `scripts` test tier tests it ([I-0006](../design/issues/I-0006-harness-herald-yaml-and-keep-yaml-point-towerbaseurl-at-http-while-tower-serves.md)). The browser's `publicTowerBaseUrl` and `PUBLIC_TOWER_BASE_URL` are its port-forward to `localhost`, not the in-cluster Service, so they stay `http://`.

All secrets use tenant slug `acme` for consistency with portcullis's own
`examples/signet_smoke.rs` live smoke test, which already asserts against
`tenant-acme-session-key`.

Per [ADR 0103](../design/adrs/0103-spiffe-scoped-signet-writes-retire-admin-tokens.md)
(herald/008, keep/009, tower/017), none of tower/keep/herald hold a `signetAdminToken`
anymore — each now authenticates its own signet writes (own-bundle, and any cross-service
write) with its own SPIFFE workload identity instead of an admin bearer token. The
cross-service writes (herald → tower/keep/portcullis, tower → portcullis) instead rely on
the four `CreatePolicy` grants the chart's hook makes (see above); keep
needs no grant at all, since it only ever writes its own bundle.

### Confirmed-from-code vs. inferred-from-ADR — the interesting bits

- **tower ↔ portcullis key-format mismatch (a real cross-repo bug, not an ADR gap):**
  tower's `randomSecret()` (`src/routes/provisioning.ts`) generates `tenant-<slug>-session-key`
  and `tenant-<slug>-internal-key` as 32 opaque random bytes (base64url). But
  `authstar-middleware`'s actual JWT-signing code requires those two specifically to be
  **PEM-encoded P-256/ES256 EC private keys** — confirmed both from `authstar-config`'s
  own doc comments and from `examples/signet_smoke.rs` asserting the fetched secret
  "looks like a PEM private key". As shipped, tower's provisioning flow would push key
  material portcullis can't parse. This repo's placeholders use real EC P-256 PEM keys
  (`openssl ecparam -name prime256v1 -genkey`) for those two secrets — correct per
  portcullis's actual consumer code, but a mismatch worth fixing in tower itself, outside
  this task's scope.
- **keep's Stripe secret naming diverges from ADR 0046:** the ADR specifies
  `tenant-<slug>-stripe-secret-key`; the shipped code (`signet-stripe-config-store.ts`)
  actually looks up `stripe-secret-key-<slug>` (prefix/suffix swapped). This repo follows
  the code, since that's what keep will actually query at runtime.
- **herald's `payloadKeyGenerations`/`unsubscribeKeyGenerations` key names are explicitly
  unratified** — herald's own `server.ts` comment (lines 34–46) calls them "this file's
  own best-effort guess, not a contract anything else in this design has committed to."
  Not provisioned as placeholders here (see below) — found live: these two are
  exclusively runtime-managed via `POST /operator/rotate-keys`, and git-tracking a
  static placeholder for them let signetd's periodic gitops reconciler clobber every
  real rotation back down to generation 1 within its next sync cycle, independent of
  whether herald itself restarted. `lib-secrets.sh`'s own comment on this has the full
  incident writeup. A fresh cluster boots both as ephemeral in-process-only keys
  (`loadPayloadKeyring`/`loadUnsubscribeKeyring` in `server.ts` handle a missing secret
  by design) until an operator calls rotate-keys once; every rotation after that
  persists for real since nothing in git competes with it anymore.
- **tower's singular `contactHashPepper` vs. the per-tenant `tenant-<slug>-contact-hash-pepper`
  it pushes but never reads back:** both are provisioned here since either could plausibly
  be a live gap in tower rather than intentional, and it costs nothing to provision both.
- **lookout, chronicle, steward, web have zero live signet-client wiring** as of this
  writing — every one of the four has an explicit code comment flagging signet
  integration as future work. Their scopes/config are provisioned ahead of that landing so
  the plumbing exists once it does; nothing currently reads these values at runtime.
- **portcullis's `Bundle` struct fields** (`webUpstream`, `towerUpstream`,
  `identityHashKeyGenerations`, full `TenantJwtConfig`/`CookieConfig`/`ApplicationConfig`
  shapes) are confirmed directly from `crates/authstar-config/src/bundle.rs`'s serde
  struct definitions (`#[serde(rename_all = "camelCase")]`) — ADR 0014 only sketches the
  `tenants: { <slug>: { hosts: [...] } }` skeleton, not the full shape.

Dev connection values (Postgres/RabbitMQ/ClickHouse/Dex) point at kluster's `authstar`
profile's actual in-cluster Helm-installed addon DNS names and fixed dev credentials —
confirmed from `~/git/kluster/kluster-lib/addon/{postgres,rabbitmq,clickhouse,dex}.go`,
not guessed:
- Postgres: `postgresql.postgres.svc.cluster.local:5432`, `postgres`/`postgres`
- RabbitMQ: `rabbitmq.rabbitmq.svc.cluster.local:5672`, `guest`/`guest`
- ClickHouse: `clickhouse.clickhouse.svc.cluster.local:8123` (HTTP interface), `default`/`clickhouse`
- Dex: `http://dex.dex.svc.cluster.local:5556`, static client `authstar` / secret
  `authstar-dev-secret`

### The shared Postgres's connection budget

Every namespace, `authstar` and each story's, shares the one Postgres. kluster's addon installs it with the bitnami chart's defaults: the `nano` preset, 150m CPU and 192Mi limits, and `max_connections` 100. Its size is set in kluster, outside this repository: authstar's chart installs no Postgres. At that size it answers connects and reads in seconds once a few dozen clients are busy, past tower's and keep's 2 s connect and 4 s query bounds ([I-0093](../design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md)).

So `config/authstar/{tower,keep,herald}.yaml` set `dbPoolMax: 5`, where each service's pool would otherwise hold pg's default of 10. One namespace opens at most 15 connections, plus 5 while a keep or herald CronJob runs. Six namespaces stay under `max_connections`. `docs/operators/install.md` documents `dbPoolMax`.

## Golden-path scenario (`scripts/scenario-golden-path.sh`)

A real, repeatable, checked-in script exercising tenant provisioning → portcullis auth
→ tower → keep billing → the hosted upgrade page and a Stripe test-mode checkout → herald
key rotation → chronicle analytics, against a live
cluster, in a namespace the kluster deploy made (`flai kluster deploy S-nnnn` first).
`flai checks run S-nnnn` runs it as flai serve's `golden-path` check; `make smoke` runs it
in `KLUSTER_NAMESPACE`, else `FLAI_KLUSTER_NAMESPACE`, else `authstar`; see "The tenant's
JWKS host in-cluster" below for the variables it reads. Every step drives a real
API call — no mocking — and reports PASS/FAIL per step, exiting non-zero if anything
failed. See the script's own header comment for the exact auth mechanics per step (why
tower's operator routes rather than a JWT-verified path, why keep uses a self-computed
Stripe webhook signature, how chronicle's report is read with a portcullis-forwarded token
(see "The tenant's JWKS host in-cluster" below), and why herald's step
deliberately stops short of sending a real email — see "A critical, unresolved bug"
below).

Step 6's auth-funnel counts come from portcullis. The script posts no analytics event of
its own: portcullis posts `auth.login-succeeded` (and `auth.signup-completed` for a new
account) to lookout for step 2's Dex login, through the `lookoutUpstream` key in
`config/authstar/portcullis.yaml` (S-0010, ADR 0058). Step 6 passes only when the report
counts a login, and one for `dex`. Without `lookoutUpstream` portcullis emits nothing and
the check fails.

This script was **not** written from documentation and trusted — every single step was
first driven by hand against a real cluster, and every failure that surfaced along the
way was chased to a real root cause and fixed (not worked around) before being captured
here. That process found and fixed the following, all confirmed against live pods/logs/
databases, not asserted:

- **A stale `kluster` CLI binary** (predating both the Postgres/ClickHouse addon work and
  the RabbitMQ image-removal fix) blocked cluster bring-up entirely — see "Live verification status" below.
- **signet's chart gained a new safety guard** (`admin.clusterAccess: true` now requires
  either `admin.tls.enabled` or an explicit `admin.tls.acknowledgeInsecure: true` — see
  `bytepunx/signet#24`) that `kluster`'s own `signetValues()` never set, fixed directly in
  `~/git/kluster/kluster-lib/addon/signet.go` (same dev-only-insecure posture as every
  other value in that block).
- **Stale RabbitMQ credentials, repeatedly** — tower/keep/herald/lookout/chronicle were
  all still pointing at a specific RabbitMQ user/password copied from a *previous*
  cluster instance (this repo's own git history shows this exact fixup happening
  more than once: "chore: update RabbitMQ credential for the fresh authstar-integration
  cluster instance"). The topology operator generates a fresh credential on every
  `kluster up`; `guest`/`guest` does **not** work here (confirmed live —
  `ACCESS_REFUSED`). herald/lookout/chronicle aren't in `rabbitmqTargetServices`
  ("today: tower, keep", ADR 0008/0012) so they now share tower's own dedicated
  credential (its Permission resource is a fully-permissive dev-only wildcard) rather
  than guessing at a nonexistent shared login.
- **`config/authstar/herald.yaml`/`lookout.yaml` were comment-only files** — an
  empty/comment-only YAML file parses to `nil`, not a mapping, so signetd logged a parse
  error on *every single sync cycle* (`config file must be a YAML mapping, got <nil>`,
  every 5 minutes, silently, for as long as this repo has existed). Not currently
  blocking (neither service reads anything through this path yet) but a real, confirmed,
  previously-invisible bug — not fixed in this pass (out of scope for the scenario
  itself), flagged here for whoever adds real config for either service next.
- **Two services never had `signetAdminToken` provisioned as a *real* token** — tower's
  and herald's own calls into signetd's admin gRPC API (`pushSecret`, used during tenant
  provisioning and key rotation) need a genuine Kubernetes-issued ServiceAccount token,
  not an arbitrary placeholder string; both had only ever been given a fake
  `dev-placeholder-...` value, never exercised for real before this pass (because `acme`
  itself had never actually been provisioned through tower's real route — see below).
  Real `kubectl create token signet-admin -n signet --audience signet --duration=1h`
  tokens are pushed for both as a same-session stopgap (short-lived by Kubernetes'
  TokenRequest design, not a permanent fix) — both services need their own rotation
  CronJob long-term, matching kickr's own `rabbitmq-provisioner-rotate` pattern for the
  identical class of problem.
- **herald never had its own `operatorToken` provisioned at all** — blocks
  `POST /operator/rotate-keys` entirely (needed to distribute herald's real
  payload-encryption public key to tower). Added.
- **`acme` had never actually been provisioned through tower's real `POST /tenants`
  route** — despite this README previously claiming the golden path was "proven working
  end-to-end," a fresh check this pass (`\dt` against the live `tower` Postgres database)
  showed only a bare `contacts` table — no `tenant`/`account`/`identity` rows existed
  anywhere. `acme` only ever existed as static config fed to portcullis/Dex, never as a
  real tower tenant. Fixed by actually calling `POST /tenants` for real.
- **portcullis's `towerUpstream.address` still said `http://`** even though tower's own
  server has run real, unconditional SPIFFE mTLS since earlier work on tower itself —
  `tower_http_client` (`authstar-middleware/src/state.rs`) genuinely is mTLS-configured,
  but `reqwest` never attempts a TLS handshake at all when the URL scheme says `http://`,
  regardless of how the client's own TLS connector is set up. Every east-west call from
  portcullis to tower (`/identities/resolve` at login, `/enrich` per-request) was silently
  broken until this was fixed (`config/authstar/portcullis.yaml`, one-word change).
  herald, web, and steward carried the same `http://` until S-0037 (I-0006). Every
  in-cluster tower URL is `https://` now, and `scripts/check-harness-tower-urls.sh`
  keeps it so.
- **portcullis never registered `admin.acme.authstar.app` as a host** — the per-tenant
  JWKS convention (`perTenantJwksKeyProvider`) every JWT-consuming service resolves
  against needs it. Fixed then by adding the host to the existing `web` application's
  `hosts` list: portcullis's `jwks_handler.rs` only needs the Host to resolve to *some*
  active application of the tenant. Since then, the JWKS host is
  `authstar.<tenant domain>` (ADR 0091). When step 1 sets a tenant's domain, tower
  registers it with portcullis itself, through `signetAdmin.patchConfig`. For a tenant
  that `config/authstar/portcullis.yaml` already configures, it adds only the `_admin`
  application (S-0017). See "The tenant's JWKS host in-cluster" below.
- **chronicle rejects `eventType: "auth.login"`** — the real, only-recognized value is
  `auth.login-succeeded` (confirmed directly against `chronicle/src/consumer/
  map-event.ts`'s own comment quoting ADR 0085's DDL). A wrong `eventType` isn't a loud
  error either — chronicle logs `"chronicle: dropping malformed analytics event"` and
  moves on, so this is easy to miss without checking logs directly.
- **`kubectl port-forward` sessions in this environment die silently and often** — every
  service restart (including the self-triggered "signet bundle changed, restarting"
  behavior tower/keep/herald all have) kills any port-forward targeting that pod; a stale
  forward doesn't error loudly, it just refuses new connections. The scenario script
  establishes its own forwards fresh on every run rather than assuming any are already up.

### Its local ports

Each port-forward starts from its default local port, such as `TOWER_LOCAL_PORT` (19443), and takes the first free port from there, writing it back to the variable and the service's URL. It counts as ready only when kubectl's own log says `Forwarding from 127.0.0.1:<port>`, never because the port answers, since another run's forward may answer there. When kubectl exits, the run stops with kubectl's error. So two runs at once, such as the operator's into `authstar` and flai's checks into a story's namespace, never test each other's namespace ([I-0075](../design/issues/I-0075-two-golden-path-runs-at-once-share-fixed-local-ports-so-one-run-s-port-forwards.md)). The helpers, `port_forward` and `refresh_port_forward`, are in [`scripts/lib.sh`](scripts/lib.sh), and [`scripts/golden-path-port-forward.test.sh`](../scripts/golden-path-port-forward.test.sh) tests them without a cluster.

### Waiting for the restarts the golden path sets off

Five steps change signet bundles, and each workload whose bundle changes restarts under signet's fleet-wide restart lock. A step that ran inside such a restart failed: the login's callback answered 500, chronicle's report answered 401, or tower encrypted the invite with a key herald no longer held ([I-0035](../design/issues/I-0035-golden-path-s-login-races-tower-s-restart-after-tenant-provisioning-changes-its.md)). So the scenario waits for each restart it sets off before the next step:

| Step | Changes the bundles of | Waits before |
|------|------------------------|--------------|
| 1, provisioning and the tenant's domain | tower, portcullis | step 2's login |
| 4c, keep's Stripe key through web's billing settings | keep | step 4c's plan mapping and checkout |
| 5, herald's key rotation | herald, tower | step 5's invite |
| 6b, tower's identity-hash rotation for the tenant | portcullis | step 6c |
| 6c, a consumer's `signet bundle push --config-path` of portcullis's config | portcullis | step 6c's request to the new host, and the end of the run, so a rerun starts on a settled portcullis |

Before the step it takes each workload's restart mark (`restart_mark` in [`scripts/lib.sh`](scripts/lib.sh)): its pod's name and restart count. After it, `wait_for_signet_restart` counts the restart as begun when the mark changes, a container stops being Ready, or the workload logs its restart-lock line. It then waits until the restart has ended and the pod is Ready, and starts the step's port-forwards again where they died. When no restart begins within the settle window, as on a rerun that changes no bundle, it goes on. Each wait logs a `restart wait:` line with its outcome and duration.

A restart has ended in one of two ways:

- Every service that takes signet's restart lock runs a restart supervisor as PID 1: tower, herald, and keep ([ADR-0117](../design/adrs/0117-tower-herald-and-keep-run-a-restart-supervisor-as-pid-1-that-starts-the-server.md)), and chronicle and portcullis ([ADR-0121](../design/adrs/0121-chronicle-and-portcullis-run-a-restart-supervisor-as-pid-1-too-so-neither.md)). It starts the server again in the same container, so the mark never changes and the kubelet never backs off a second restart within minutes ([I-0041](../design/issues/I-0041-kubernetes-backs-off-a-second-clean-restart-lock-exit-within-minutes-so-tower.md), [I-0062](../design/issues/I-0062-chronicle-and-portcullis-still-exit-their-containers-on-a-signet-restart-so-the.md)). `relisten_logged` ends the wait instead, once the log holds the server's listening line, which contains `listening on`, after its restart-lock line. The wait logs `restarted in its container`.
- A container that exits, as one does when its server crashes, changes the mark, and the wait ends once the new container is Ready.

On s-0042, tower restarted for step 1 and again for step 5, 94s apart. Its restart count stayed 0 and the namespace had no `BackOff` event. Each restart closed tower's port for about 3.3s, from the restart-lock line to the next listening line: 2s of that is the bounded lock release (D-0062) and about 1.3s the server's boot. herald and keep were down about 3.3s and 3.1s. Before the supervisor, the second of two restarts within minutes kept tower down about 10s longer. The waits keep their place, because each restart still closes the port for a moment.

On s-0084 (S-0084, at 45f04454), a redeploy over running pods rewrote all five bundles. chronicle restarted in its container: it logged its restart-lock line, its 2s bounded release timed out, the supervisor (pid 1) started the server again, and the new process (pid 63) logged `chronicle listening on :3000` about 4.1s after the lock line. Its restart count stayed 0, and the namespace had no `BackOff` event. portcullis began no restart then, on that redeploy or in step 6b: signet-client 0.6.0's `acquire_lock` never acquired the restart lock ([I-0061](../design/issues/I-0061-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md)). Since S-0083 it depends on signet-client 0.7.2, which does. Its image runs `/portcullis-supervisor /portcullis`, and the supervisor's own tests cover its restart (`portcullis/crates/authstar-supervisor/tests/supervisor_tests.rs`). portcullis logs at info when `RUST_LOG` is unset, so the wait reads its restart-lock and `portcullis listening on` lines.

Steps 5 and 6b call the wait with a fifth argument, `required`. Every key rotation makes new keys, so step 5 always changes herald's and tower's bundles, and step 6b portcullis's, and each restart is certain. A required wait watches for the restart to begin for the timeout, not the settle window, and dies naming the workload and its mark when none begins. Before, the wait went on when tower's restart began late, behind herald's under the fleet-wide lock. The invite then went out encrypted with tower's boot-time key, and herald failed with an OAEP decoding error ([I-0027](../design/issues/I-0027-golden-path-step-5-herald-cannot-decrypt-its-own-invite-after-the-key-rotation.md)). Step 1's waits and `scripts/kluster-deploy.sh`'s keep the settle window. The deploy's waits follow the chart's hook, which rewrites the five services' bundles.

| Variable | Default | What it bounds |
|----------|---------|----------------|
| `SIGNET_RESTART_SETTLE_SECONDS` | 45 | How long to watch for a restart to begin before going on without one |
| `SIGNET_RESTART_TIMEOUT_SECONDS` | 120 | How long a begun restart may take to finish before the scenario dies naming the workload; for a required wait, also how long to watch for the restart to begin |
| `DIAG_LOG_LINES` | 40 | How many lines of each pod's log a failed wait or login prints |

#### What a failed wait or login prints

A restart wait that dies, and a login that fails at portcullis's `/oauth2/dex/login` or its callback, first print what the run needs to tell a slow service from a stalled Postgres ([I-0084](../design/issues/I-0084-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md), [I-0093](../design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md)). `diagnose_failure` in [`scripts/lib.sh`](scripts/lib.sh) prints, as `diagnose:` lines on stderr:

- For each workload named, the waited-for one or, for the callback, portcullis and tower: the last `DIAG_LOG_LINES` lines of each pod's previous container, as after a crash, or of its current container when it has none. A restart supervisor's in-place restart keeps the container, so its log is the current one.
- The shared Postgres's pod, `postgres/postgresql-0`, as the cluster reports it without asking Postgres: its phase, start time, and conditions; each container's readiness, restart count, state, last termination with its reason, exit code, and time, and its resource requests and limits; then the last `DIAG_PG_LOG_LINES` (50 by default) lines of its log. Each read is bounded to 20 s. So a snapshot that gets no answer still shows whether the pod restarted, was killed, or runs short of its limits.
- One snapshot of the shared Postgres, taken with `kubectl exec` into `postgres/statefulset/postgresql` and `psql`, as the scenario's own queries are: `max_connections`; client connections in use against it; client connections by database and state; each session waiting on a lock, with the session blocking it; and the ten longest-running sessions that are not idle, with their wait events. psql's connect is bounded to 10 s, each statement to 5 s, and the whole to 30 s. A snapshot that gets no answer within 30 s says so: that is the finding that Postgres, or the exec into it, stalled.

The snapshot prints no connection string or password. Query text has its string literals replaced by `'?'` and is cut to 160 characters, so a value a query carries is never printed. Every part is best effort: a log, pod read, or snapshot that cannot be taken, as when the caller may not exec into the Postgres pod, prints one line saying why, and the wait or step then fails as before. `scripts/kluster-deploy.sh`'s waits print the same.

### When a command stops a step

The scenario runs under `set -euo pipefail`. A command it does not guard with `if`, `||`, or `&&` stops the run when it fails. One example is a `curl` to tower that cannot connect, inside a `$(...)`. Such a run used to end with no PASS or FAIL line, so its log stopped mid-step ([I-0032](../design/issues/I-0032-the-golden-path-exits-without-a-fail-line-when-a-curl-to-tower-cannot-connect.md)).

Each step heading now goes through `step` in [`scripts/lib.sh`](scripts/lib.sh), which records the step. The scenario installs `trap_step_failure`, an `ERR` trap under `set -E`, so a failure inside a function reaches it too. Before the run exits with the command's own code, it logs one line:

```text
FAIL: 1/6: tenant provisioning (tower, real, idempotent): provision_response="$(curl -sk -X POST "${TOWER_URL}/tenants" -H "Authorization: Bearer ${TOWER_OPERATOR_TOKEN}" -H "Content-Type: application/json" -d "{\"slug\":\"${TENANT_SLUG}\",\"name\":\"Acme Co... exited 7 (line 210)
```

- The command is printed as written, before expansion, so a token held in a variable is never printed.
- A command continued over several lines is printed joined, cut to 200 characters. The line is the command's last.
- For a failed pipeline, bash names only the pipeline's last command.
- A failure inside `$(...)` is logged once, for the command that holds it.
- curl's exit code says why it failed: 7 means it could not connect, 28 that it timed out, and 35 or 60 that TLS failed.
- A run that passes logs the same lines as before.

`scripts/harness-config.test.mjs`, in the `harness` tier, reproduces I-0032 against a closed loopback port.

### The tenant's JWKS host in-cluster

Chronicle, keep, and web verify the ES256 internal JWT portcullis forwards against
`https://authstar.<tenant domain>/.well-known/jwks.json`. `@bytepunx/authstar-fastify` and web's
`config/authstar/web.yaml` fix the scheme to `https`, and portcullis listens plain HTTP on 3710.
The harness bridges the gap inside each of those pods only. It needs no cluster-wide DNS, so
story namespaces that share one kluster do not collide (S-0017; keep's in S-0006, web's in
S-0007).

| Piece | Where | What it does |
|-------|-------|--------------|
| Harness CA and cert | [`scripts/harness-tls.sh`](scripts/harness-tls.sh), run by [`scripts/kluster-deploy.sh`](../scripts/kluster-deploy.sh) | Makes a self-signed CA and a cert for `authstar.acme.authstar.app`. Loads them as Secret `authstar-tls` (`ca.crt`, `tls.crt`, `tls.key`). The deploy keeps the CA in the namespace's flai state. No key is written into the checkout |
| Host resolution | `hostAliases` of chronicle, keep, and web in [`values/kluster.yaml`](values/kluster.yaml) | Sends `authstar.acme.authstar.app` to `127.0.0.1` in the pod |
| TLS front | The `tls-front` container of each of those pods, set as `extraContainers` in the namespace's chart values, running the script in ConfigMap `chronicle-tls-front`. The deploy makes the ConfigMap from [`scripts/chronicle-tls-front.mjs`](scripts/chronicle-tls-front.mjs) | Runs the pod's own image with a Node built-ins proxy on `127.0.0.1:443`. It terminates TLS with the Secret's cert and proxies to `portcullis:3710`, keeping `Host` so portcullis resolves the tenant. A pod sysctl lets the non-root `node` user bind 443 |
| Trust | `NODE_EXTRA_CA_CERTS` on the chronicle, keep, and web containers | Trusts the harness CA for the JWKS host. Tower's SVID is verified apart, against the SPIRE trust bundle ([ADR-0113](../design/adrs/0113-node-services-verify-tower-s-certificate-against-the-spire-trust-bundle-and-its.md)) |
| Web's JWKS URL | `internalJwtJwksUrl` in [`config/authstar/web.yaml`](config/authstar/web.yaml) | Web runs in Signet-Configured Mode, so it reads the URL from its bundle, not the `INTERNAL_JWT_JWKS_URL` env var |
| Tenant routing | `_admin` and `chronicle` applications of `acme` in [`config/authstar/portcullis.yaml`](config/authstar/portcullis.yaml) | `authstar.acme.authstar.app` resolves to acme. `chronicle.acme.authstar.app` fronts chronicle, so the gate mints the internal JWT for it |

The golden path uses all of it:

- Step 1 gives `acme` the domain `acme.authstar.app`. Tower then adds its `_admin` application to the acme that `portcullis.yaml` already configures, and leaves the rest alone.
- Step 2 logs in with the first-admin invite, which grants `analytics:read`. Tower redeems an invite once, so in a long-lived namespace such as `authstar` a later login grants nothing. Once the login passes, `ensure_admin_grants` in [`scripts/lib-admin-grants.sh`](scripts/lib-admin-grants.sh) reads the invite through tower's operator API and, when it is accepted, grants the login's account each permission and role it carries that the account lacks, logging each grant and their count ([I-0076](../design/issues/I-0076-the-golden-path-s-admin-account-in-a-long-lived-namespace-keeps-the-grants-of.md)). A pending invite gets nothing: that is the login's own redemption failing ([I-0054](../design/issues/I-0054-tower-s-redeeminvite-accepts-the-invite-before-it-grants-its-roles-and.md)), which step 6 still reports. So such a namespace needs neither a teardown nor a hand repair for its admin's grants.
- Step 4c opens the hosted upgrade page through portcullis, so web verifies the forwarded token at the JWKS host.
- Step 6 checks from chronicle's own container, with `NODE_TLS_REJECT_UNAUTHORIZED` unset, that the JWKS host's cert is trusted. It then reads the auth-funnel report through portcullis on `chronicle.acme.authstar.app` with step 2's session cookie.

Run it against a story's namespace once `flai kluster deploy` has passed. The script takes the namespace, its database prefix, and its operator tokens (`$FLAI_KLUSTER_STATE/tokens.env`) from the `FLAI_KLUSTER_*` variables. flai serve's `golden-path` check sets them, and so does `flai kluster exec`; `KLUSTER_NAMESPACE`, `KLUSTER_PREFIX`, and `KLUSTER_TOKENS` override them. It needs a kubeconfig that reaches the `dex` and `postgres` namespaces too, so a story agent's namespace-scoped one is not enough:

```sh
flai kluster exec S-0017 -- integration/scripts/scenario-golden-path.sh
```

### FIXED: herald's comms consumer could loop infinitely (was: "critical, unresolved bug")

**This is now fixed, in both `authstar-tower` and `authstar-herald`** — the section below
is kept as-written for the record, including the incident's own live-debugging false start,
because the correction is itself worth knowing. See both repos' own `TESTING.md` for the
full writeup and `git log` for the exact commits.

Confirmed live, twice, independently, before the fix: creating one invite caused herald's
own `herald.comms` RabbitMQ queue to redeliver the *same two messages* at **over 1,300
messages/second**, reaching 700k–1.4M+ redeliveries within minutes — real, sustained CPU
burn, not a benign retry.

**The live-debugging theory recorded at the time (below) turned out to be wrong** — worth
keeping visible as a reminder that a plausible-sounding live diagnosis still needs to
survive a re-read of the actual code before you trust it:

> Tower encrypts every `comms.*` payload using `heraldPayloadPublicKey` from its own
> signet bundle, but that secret was never populated (confirmed: tower logs "no
> signet-sourced herald payload-encryption public key configured yet" on every boot), so
> it falls back to a fresh ephemeral key every restart — a permanent decryption failure
> herald's `comms-consumer.ts` doesn't distinguish from a transient one, hence the loop.

Re-reading `herald/src/lib/send-worker.ts`'s actual code afterward found this doesn't hold
up: a decryption failure inside `processCommunication` is caught *internally* and turned
into a normal `communication.markFailed` outcome — never a thrown exception. That code
path acks, it doesn't nack-and-loop.

**The real, confirmed root cause**: `communication`'s composite actor id
(`${tenant}:${idempotencyKey}`) routinely exceeds `consequent-postgres`'s `character(42)`
id column — the same platform-level constraint tower's own `TESTING.md` already documents
for contact ids and invite tokens. tower's real invite-sent publish uses `idempotencyKey` set to
`` `invite:${token}:sent` `` (52 characters on its own), so the composite easily lands at
50–60+ characters for a real tenant. `communication.create`'s underlying Postgres INSERT
failed with "value too long for type character(42)" — identically, deterministically, on
every single redelivery — and `comms-consumer.ts`'s `nack(msg, false, true)` on *any*
`ingestCommunication` error, with the error itself silently swallowed, turned that into an
invisible, unbounded loop.

Along the way, tracing *why* herald's real public key never reached tower in the first
place (a real, separate bug, also now fixed) found: `signetAdmin.pushSecret` in both
tower's and herald's `signet-admin.ts` built its tar archive path missing the namespace
segment (`secrets/<service>/<key>.yaml` instead of the `secrets/<namespace>/<service>/
<key>.yaml` signetd's own `ParseSecretPath` requires) — signetd doesn't fail the RPC for
an unrecognised path, it silently skips the file and reports it only in
`SyncBundleResponse.errors`, which the client never checked. Every `pushSecret` call had
been reporting success while writing nothing, since this repo's inception.

Both root causes are now fixed, with real regression coverage (not just asserted):
- `herald/src/lib/communication-id.ts` (new) hashes the composite actor id to a fixed
  40-hex-char digest. A real Postgres integration test
  (`herald/spec/integration/herald.integration.spec.ts`) exercises the exact tower-shaped
  52-character `idempotencyKey` that caused the live incident, against the real
  `character(42)` column, not just the in-memory tier.
- `herald/src/lib/comms-consumer.ts` is hardened regardless (defense in depth — no caught
  `Error` can be reliably classified transient-vs-permanent from that function alone): one
  requeue via standard AMQP redelivery tracking, then dead-letter instead of looping
  again, and every failure is now actually logged. Unit-tested against a fake channel
  (`herald/spec/behavior/comms-consumer.spec.ts`).
- `signet-admin.ts` (both repos) now builds the correct 3-segment path and checks
  `SyncBundleResponse` before resolving, instead of only the transport-level error.

**Re-verified live against a fresh cluster** (both fixes deployed, real tenant
provisioned for real, not asserted):
- `herald.comms` after the provisioning call that triggers the bootstrap invite: **1
  publish, 1 ack, 0 redeliveries** — confirmed via the RabbitMQ management API. No loop.
- The real event trail lands in Postgres: `communication.created` → `communication.failed`
  — a clean terminal state, not a crash or a retry storm. `communication.create`'s own
  INSERT succeeding at all is itself proof `communicationActorId`'s hash-based id works
  against the real `character(42)` column in production, not just in the integration test.
- The `failed` reason is `"payload decryption failed: ... oaep decoding error"` — expected,
  and itself informative: it's the *other*, separately-tracked gap below, not the
  infinite-loop bug. The loop is conclusively fixed regardless of whether herald's key
  ever reaches tower.

**A second, deeper, separate bug was found chasing that failure reason**: calling
`POST /operator/rotate-keys` reports success and `signetAdmin.pushSecret`'s own
now-fixed response-checking confirms zero errors — but tower still never sees the key,
even restarting immediately afterward with no intervening `repo sync`. Traced to
signetd's own logs:

```text
ERROR store secret path=secrets/authstar/tower/heraldPayloadPublicKey.yaml err="sops decrypt: parse sops file: sops metadata not found"
```

`pushSecret` (both repos) pushes the value as plaintext YAML, not real SOPS ciphertext —
a gap `signet-admin.ts`'s own header comment already flagged. signetd's periodic
reconciler tries to SOPS-decrypt every tracked secret path (including ones pushed
directly via the admin API, not just git-synced ones) and rejects a plaintext value on
its next pass, permanently. Confirmed this is a `signet-clients` SDK gap, not an
authstar one: no language client (including Go's own reference implementation) provides
a way to actually produce SOPS-compatible ciphertext — filed as
[bytepunx/signet-clients#49](https://github.com/bytepunx/signet-clients/issues/49).

**FIXED and re-verified live**: `signet-clients` published `encryptForSecret` /
`@bytepunx/signet-client@0.6.0` closing #49. Both `tower/src/lib/signet-admin.ts` and
`herald/src/lib/signet-admin.ts` now fetch signet's real SOPS public key
(`getSopsPublicKey`) and encrypt through the client before pushing. Live-confirmed: after
a real `POST /operator/rotate-keys` call, tower's boot log shows no
`heraldPayloadPublicKey` fallback message, and signetd logs zero decrypt errors on that
path — the exact failure quoted above no longer occurs.

**A third, distinct bug surfaced immediately after, chasing the same "does herald
actually decrypt now" question**: a fresh invite created right after a real rotation
failed not with a decrypt error but with `"no payload key generation 2"` — herald's own
in-process keyring didn't have the generation it had just created, even though the
rotation's own HTTP response confirmed `{"version":2}` and signetd logged no error on the
push. Root cause: `herald/payloadKeyGenerations` (and `unsubscribeKeyGenerations`) were
**both** git-tracked in `scripts/lib-secrets.sh` as a static single-generation placeholder
*and* exclusively runtime-managed via `rotate-keys` — signetd's periodic gitops
reconciler (confirmed firing roughly every 5 minutes independent of any explicit `repo
sync`, via its own `reconcile: sync complete` log lines) kept re-applying the git-tracked
generation-1-only value, silently reverting every real rotation within one sync cycle,
regardless of whether herald itself restarted. `tower/heraldPayloadPublicKey` never had
this problem because it was never git-tracked in the first place — only ever written by
`rotate-keys`, so nothing competed with it.

**Fixed**: removed both secrets from `SECRET_ENTRIES`/`SECRET_VALUE__` in
`scripts/lib-secrets.sh` and deleted the committed `secrets/authstar/herald/
{payloadKeyGenerations,unsubscribeKeyGenerations}.yaml` placeholder files (herald's own
`loadPayloadKeyring`/`loadUnsubscribeKeyring` already fall back to an ephemeral
in-process key when the secret is absent, so this is safe). Re-verified live end to end
after the fix: rotate → restart herald → create a fresh invite → `communication_event`
shows `communication.created` → `communication.failed` with reason `"no send adapter
configured"` (the deliberate no-op placeholder adapter in `build-app.ts`, expected in
this dev cluster) — not a decrypt or generation-lookup failure. Herald durably decrypts a
real payload encrypted under a real rotated key, surviving a restart, for the first time
in this project's history.

**A fourth issue was reproduced (not newly introduced) while chasing the above**: firing
multiple signet bundle changes in quick succession (a `repo sync` immediately followed by
a `rotate-keys` call) drove both tower and herald into a real `CrashLoopBackOff`. Their
shutdown log sequence stalls at `"shutdown signal received -- closing"` with no further
progress, until kubelet's TCP liveness probe eventually force-kills the container. Traced
to `server.ts`'s `Promise.race` between signet's own coordinated-restart wait
(`waitForRestart` → `app.close()` → `lock.release()`) and this process's own SIGTERM/
SIGINT handler (`app.close()` again) — if a bundle-change restart and an external SIGTERM
land close together, both branches can end up calling `app.close()` concurrently, and
Fastify's `close()` isn't designed to be re-entered while a prior call is still in
flight. This matches (and gives a precise root cause to) the "self-restart whose shutdown
hung instead of exiting" observation already flagged in lookout's and chronicle's TCP-probe comments of the
time — not a new bug, but now understood well
enough to fix rather than just work around with a TCP probe.

**Fixed and re-verified live**: `tower`/`herald`/`keep`'s `src/server.ts` now share a
`closeOnce()` helper that memoizes the `app.close()` promise, so both `Promise.race`
branches share the same in-flight close instead of issuing a second concurrent one
(tower `6a32f53`, herald `7a42907`, keep `8d0cd81` — keep's copy applied preemptively
from the identical code pattern, not independently reproduced). Rebuilt all three,
imported the images into the cluster's nodes, and redeployed to this cluster. Re-ran the
exact reproduction recipe against the fixed images — a `repo sync` immediately followed
by a `rotate-keys` call, twice in a row to stack multiple bundle changes — and watched
pod restart counts for several minutes: each service restarted exactly once (settling
the queued bundle change cleanly) and then stayed at `1/1 Running` with no further
restarts, instead of the previous repeated `CrashLoopBackOff`. A follow-up invite against
the freshly-rebuilt herald still decrypts correctly (`"no send adapter configured"`),
confirming the shutdown-race fix didn't regress the SOPS/keyring fix above.

## Live verification status

The golden path passed 7/7 against a disposable cluster the static harness stood up, the
pass that found and fixed the bugs above. The static harness's deploy scripts and
per-service manifests were deleted in S-0072 (2026-12-05). The kluster deploy now proves
the stack: flai serve's `golden-path` check runs the scenario in each story's namespace
before review.

If `~/git/signet` or `~/git/kluster` have uncommitted or concurrent changes, rebuild both
CLIs fresh into an isolated location before `flai kluster up`, rather than trusting
whatever is on `PATH`: a stale `kluster` binary once blocked cluster bring-up entirely.

## Step 2b: a WebSocket through portcullis (added by S-0058)

After the login, the scenario opens a WebSocket through portcullis to `ws-echo`, tenant `acme`'s `wsecho` application on `ws.acme.authstar.app` (`config/authstar/portcullis.yaml`), with step 2's `jwt` session cookie. It proves portcullis's WebSocket passthrough (S-0055) and its `Origin` check on an upgrade (S-0056) against the real gate, the tenant's real keys, and the cluster's network.

The upstream, `manifests/18-ws-echo.yaml`, runs [`scripts/ws-echo-upstream.mjs`](scripts/ws-echo-upstream.mjs) on the chronicle image, with Node built-ins only:

| What | How |
|------|-----|
| Each handshake | Verifies the ES256 internal JWT portcullis forwards as `Authorization: Bearer`: the key its `kid` names, its signature, the protected header's `tenant` (`acme`), and `exp`. It answers `401` without upgrading when any check fails |
| The tenant's JWKS | Read over plain HTTP from portcullis's Service, `http://portcullis:3710/.well-known/jwks.json` with `Host: authstar.acme.authstar.app` (`JWKS_URL`, `JWKS_HOST`). Portcullis serves the JWKS on any host of the tenant's active applications, so the pod needs no TLS front, `hostAliases`, or harness CA. It reads the JWKS again once on an unknown `kid` |
| After its `101` | Sends one text frame unprompted, `{"type":"hello","sub":"<the token's sub>","tenant":"acme"}`, then echoes every frame and answers ping and close |
| `GET /stats` | `{"accepted":n,"refused":n}`, the handshakes it accepted and refused since it started |
| Why a ConfigMap | The script is its one source, tested in the harness tier (`scripts/harness-config.test.mjs`). The deploy makes ConfigMap `ws-echo` from it and stamp its sha256 on the pod template, so a changed script rolls `ws-echo` out again. It has no image build and no signet bundle, so it is not in `KLUSTER_SERVICES` |

The step's client, [`scripts/ws-client.mjs`](scripts/ws-client.mjs), does a raw handshake over `node:net`, since Node's built-in `WebSocket` cannot send `Cookie` or `Origin` and does not show a refused handshake's status. It sends the session as `Cookie: jwt=` from the environment, never its arguments. The step reads `ws-echo`'s `/stats` through a port-forward (`WS_ECHO_LOCAL_PORT`, default 19094).

| Check | What passes |
|-------|-------------|
| The WebSocket | With the session and `Origin: https://acme.authstar.app`, the application's `cors.origin`: a `101`, the hello whose `sub` is the session's (both tokens carry the login's email), and the echo of a random message |
| ws-echo saw it | `/stats` counts one more accepted handshake |
| No session | Portcullis answers anything but `101`: the gate redirects to the application's `loginUrl` |
| A foreign `Origin` | With the session and `Origin: https://evil.example`, portcullis answers `403` before the gate |
| ws-echo saw neither | `/stats` is the same before and after the two refused handshakes |

## Step 4b: the self-service widget route (added by S-0006)

After the login step, the scenario calls `/_authstar/me/subscription` through portcullis with the
real `jwt` session cookie, so the auth gate mints the internal JWT and forwards it to keep's
`GET /me/subscription` (ADR 0071). The logged-in account holds no subscription, so the pass
condition is the all-null `{status, planName, currentPeriodEnd}` shape with HTTP 200. This step
was added without a cluster to run it on; the first run after S-0006 lands should confirm it and
update this note.

## Step 4c: the hosted upgrade page and a test-mode checkout (added by S-0007)

After step 4b, the scenario drives the hosted upgrade page ([ADR 0065](../design/adrs/0065-portal-upgrade-flow.md)) through portcullis on `acme.authstar.app`, with step 2's `jwt` session cookie. Portcullis's gate mints the internal JWT and proxies `/_authstar/upgrade` to web's upstream (`webUpstream` in `config/authstar/portcullis.yaml`), and web verifies the token at the tenant's JWKS host (above). Web's form actions are posted with `Origin: https://acme.authstar.app`, the origin a browser sends. Web's `extraEnv` sets `HOST_HEADER` and `PROTOCOL_HEADER` (the chart's default, and `kluster-signet-push.mjs` for the namespace) so adapter-node takes web's own origin from portcullis's `X-Forwarded-Host` and `X-Forwarded-Proto`, and SvelteKit's CSRF check passes.

| Check | Needs Stripe | What passes |
|-------|--------------|-------------|
| The upgrade page | no | `GET /_authstar/upgrade` answers 200 with web's plan list, not its notice that the account could not be confirmed |
| The return pages | no | `GET /_authstar/upgrade/success` and `/cancelled` render |
| Keep's Stripe key | yes | Web's billing settings form (`/billing/stripe-config`), posted as acme's first admin, answers success: keep checks the test-mode key with Stripe and pushes it, with the webhook secret step 4 signs with, to its own signet bundle at `secrets/<namespace>/keep/stripe-secret-key-acme.yaml` ([I-0048](../design/issues/I-0048-keep-s-stripe-config-patch-cannot-write-its-signet-bundle-it-pushes-secrets-key.md)). Keep restarts under signet's restart lock, and the step waits for it before the plan mapping and checkout |
| The plan's role | yes | Tower defines the application role `golden-path-pro` on `chronicle` through its operator tree (`/operator/tenants/acme/role-definitions`, with step 1's operator token and `X-Operator-Actor`), once. Tower holds no `chronicle` application until the step makes it there too, with the host `config/authstar/portcullis.yaml` gives it. Tower's create pushes nothing to portcullis; it publishes `application.created` and `roleDefinition.created`, which keep's reference cache consumes (ADR 0047) |
| A plan to buy | yes | A recurring test-mode price, found by its lookup key `authstar-golden-path-monthly` or made once ($10.00 a month), and an active plan mapping `Golden path pro` on it granting `chronicle:golden-path-pro`, made through web's plan-mapping form unless the upgrade page lists it already. Keep refuses the role until its cache has learned it, so the create is tried again every 3 seconds until keep takes it, or fails after `UPGRADE_ROLE_WAIT_SECONDS` (90). The page lists the plan with its price |
| Choosing the plan | yes | A plain form POST answers a 303 to a `cs_test_` session on `https://checkout.stripe.com`, which keep created. Stripe's session names the account's scope and returns to `https://acme.authstar.app/_authstar/upgrade/success` |
| Paying | yes | Stripe's hosted page needs a browser, so the step attaches Stripe's test card `pm_card_visa` to the session's customer, or a new one, and makes an active subscription on the price through Stripe's API |
| The webhook | yes | `checkout.session.completed`, naming the session and that subscription, signed with the tenant's webhook secret, through portcullis's `/_authstar/webhooks/stripe` answers 200. Keep fetches the subscription back from Stripe |
| Keep's record | yes | `/_authstar/me/subscription` answers this run's subscription: `active`, on `Golden path pro`, ending when Stripe's period ends |
| Tower's grant | yes | Tower's operator account read (`/operator/tenants/acme/accounts/<id>`) for the step-2 account lists `golden-path-pro` on `chronicle` in `grantedRoles` within `UPGRADE_ROLE_WAIT_SECONDS`. Keep's `role-granted` event reaches tower over RabbitMQ |
| Cleanup | yes | The step cancels the test-mode subscription at Stripe and delivers the `customer.subscription.deleted` Stripe would send, through portcullis's webhook route. Keep degrades the subscription and revokes the role, and tower's account no longer holds it, so the next run sees the grant afresh |

A run that stops before its cleanup leaves the role granted and logs that on the next run, whose grant check then cannot tell its own grant from the earlier one. Tower's operator revoke cannot clear it: keep publishes a role's scope as the bare application slug, `"chronicle"`, while tower compares an operator revoke's scope as `{application: "chronicle"}`, so the two never match. Delivering the cleanup's `customer.subscription.deleted` is what removes it.

The Stripe checks need a Stripe test-mode key in `STRIPE_LIVE_TEST_SECRET_KEY` (`sk_test_` or `rk_test_`), the variable keep's live tier reads (`keep/TESTING.md`). Only the scenario needs it exported: it gives keep the key through web's billing settings form, as a tenant admin would, and calls Stripe's test-mode API with it. The deploy does not read it, and pushes [`scripts/lib-secrets.sh`](scripts/lib-secrets.sh)'s placeholder `stripe-secret-key-acme` into keep's bundle. The key is never written to the checkout or to the namespace's flai state:

```sh
export STRIPE_LIVE_TEST_SECRET_KEY
flai kluster exec S-0052 -- integration/scripts/scenario-golden-path.sh
```

Without it, keep's `stripe-secret-key-acme` stays the placeholder, which Stripe refuses, and the step skips the Stripe checks with a line naming the variable. A key with any other prefix is never used, so the step never calls live Stripe. The key reaches `curl` through files under the script's temporary directory, never its arguments or its output, and the one the form post reads is removed once the post returns.

## Step 6b: tower's tenant key rotation (added by S-0029)

After step 6, the scenario rotates the tenant's identity-hash key through tower's `POST /operator/tenants/<slug>/rotate-keys`, with tower's operator bearer token and `{"keys":["identity-hash"]}`. Tower used to read portcullis's config with `GetServiceConfig` to decide which key generations to prune. Signet refuses that RPC on the workload listener tower dials, so every prune failed, was logged, and was swallowed ([I-0025](../design/issues/I-0025-signet-refuses-getserviceconfig-on-the-workload-listener-which-tower-s.md)). Tower now prunes from the record its tenant actor keeps ([ADR 0116](../design/adrs/0116-tower-prunes-portcullis-s-key-generations-from-its-own-record-and-never-reads.md)).

| Check | What passes |
|-------|-------------|
| The rotation | HTTP `200`, with `identity-hash` among the answer's `rotated` keys |
| Tower's log since the call | `kubectl logs -l app=tower --since-time=<the call>` holds neither `pruning past-retention key generations failed` nor `GetServiceConfig` |

The first rotation after provisioning prunes nothing, since generation 1 is still inside its retention window, so the log check is what guards against I-0025 coming back. The step rotates identity-hash only: it is the one generations array provisioning writes. The rotation changes portcullis's bundle, so the step waits for portcullis's signet-coordinated restart, and step 6c does not run inside it. The wait is `required`, since the rotation always changes portcullis's bundle. Live on S-0029's namespace, before signet-client 0.7.2, portcullis began no restart after the rotation ([I-0061](../design/issues/I-0061-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md)).

## Step 6c: a consumer's config push reaches the running portcullis (added by S-0118)

A consumer such as BroadKeep registers its applications by pushing a `portcullis.yaml` into portcullis's bundle with `signet bundle push <repo> --config-path config/` while portcullis runs. BroadKeep's new host answered portcullis's unknown-host `404 {"error":"not found"}` until it restarted portcullis's deployment (S-0118). Step 6c pushes the same way, after 6b:

1. It requests `GET /` on `PUSHED_HOST` (`pushed.<TENANT_DOMAIN>` by default) through portcullis, and expects the unknown-host 404.
2. It reads `SIGNET_NAMESPACE` and `SIGNET_SERVICE` from portcullis's deployment, the bundle portcullis watches.
3. It reaches signet's admin API as an operator does: a port-forward of `deploy/signet` in namespace `signet` to its loopback-only admin port 8444, and a 15-minute `signet-admin` service-account token (`signet_admin_connect` in [`scripts/lib.sh`](scripts/lib.sh), as `scripts/lib-kluster.sh`'s `signet_connect`).
4. It reads the config portcullis's bundle holds now, with what tower wrote in it, through the admin API's `GitOpsService/GetServiceConfig` (`signet_service_config`). The signet CLI has no command that reads a config, so the call is made with node's own `http2` module and needs no package.
5. It adds application `PUSHED_APP` (`pushed`), a copy of the tenant's `web` application on `PUSHED_HOST` alone, so it passes portcullis's bundle validation.
6. It pushes the whole document as `config/<namespace>/<service>.yaml` from a one-commit git repository with `signet bundle push --config-path config/` (`signet_push_config`), as BroadKeep's `make up` does. It needs the signet CLI v0.12.0 or later and `git` on `PATH`.
7. It waits, `required`, for portcullis's signet-coordinated restart, then requests `PUSHED_HOST` again.

| Check | What passes |
|-------|-------------|
| The push | the CLI exits 0 and reports `configs: 1` with no `Errors:` |
| The restart | `wait_for_signet_restart ... required` sees portcullis restart in its container and come back Ready |
| The new host | anything but the unknown-host 404; on that 404 the step prints portcullis's log since the push |

Signet merges a pushed config three ways against the content of the namespace's last push (signet#45). Once a namespace has been pushed to, step 6b's patch to portcullis's identity-hash key generations changes a path the next pushed document changes too, so signet reports `config(s) conflicted` and applies nothing. The step therefore runs on the first checks run after a fresh deploy (tear the namespace down, then deploy it). On a rerun it skips, saying why: `PUSHED_HOST` is routed already from the earlier push, or signet reported the conflict.

## Not yet done

- **Keep's trial-grant path** (`POST /tenants/:slug/trials`) — the other keep billing
  route from the original scenario research, not yet exercised (only the Stripe webhook
  path has been).
- **`kubectl port-forward` reliability** — this pass worked around silent forward death
  by re-establishing forwards fresh each run rather than fixing the underlying flakiness;
  a longer-running test harness (e.g. a CI job) would want retry/reconnect logic instead.
- ~~A rotation mechanism for tower's and herald's own `signetAdminToken`~~ — **resolved by
  [ADR 0103](../design/adrs/0103-spiffe-scoped-signet-writes-retire-admin-tokens.md)**
  (herald/008, keep/009, tower/017): rather than building a rotation mechanism for it, the
  admin token is retired outright — tower/keep/herald now authenticate signet writes with
  their own SPIFFE workload identity, which SPIRE already rotates on its own. The original
  finding below is kept for historical context (it's what motivated the ADR), but the
  token it describes no longer exists in this repo's secrets. Both were previously a
  manually-minted, short-lived (1h) Kubernetes token, a same-session stopgap documented in
  `scripts/lib-secrets.sh`'s own comments, not a durable fix. **Found live while
  refreshing an expired token in that earlier pass**: the token had to be minted from the
  `signet-admin` service account (`kubectl create token signet-admin -n signet --audience
  signet`) — minting from each app's own service account (`tower`/`herald`) instead got
  `PERMISSION_DENIED: unauthorized ... not authorized to administer signet (grant via
  SIGNET_ADMIN_SUBJECTS or RBAC on signet.io/admin operations verb administer)`.
- **`config/authstar/herald.yaml`/`lookout.yaml`'s comment-only-YAML parse error** — was
  confirmed real and silent (logged every sync cycle). Now fixed for both: `herald.yaml`
  gained a real field (`towerBaseUrl`, per ADR 0102/ADR 0089 — herald's `server.ts`
  already reads `bundle.towerBaseUrl`/`secrets.towerBaseUrl` and throws `signet bundle
  missing towerBaseUrl` if absent, the same fail-loud gap this repo already fixed for
  keep; this file being comment-only was a real, previously-unnoticed gap for herald too,
  not just a parse-error curiosity). `lookout.yaml` has no plain config of its own (its
  one setting, `rabbitmqUrl`, is a secret) but now parses to an explicit empty mapping
  (`{}`) instead of `nil`, closing the parse error now that the chart
  actually sets lookout's bootstrap `SIGNET_*` vars (once lookout's own companion PR merges, sync
  cycles against this file will stop erroring).
- **Herald still cannot verify a portcullis-forwarded token in-cluster.** Chronicle's, keep's,
  and web's pods have the TLS front for the tenant's JWKS host (see "The tenant's JWKS host
  in-cluster"); keep's and web's run the script from chronicle's ConfigMap
  `chronicle-tls-front` (S-0006, S-0007). Herald needs the same `hostAliases`, `tls-front`
  sidecar, and `NODE_EXTRA_CA_CERTS` in its chart values, and herald's `towerBaseUrl` still
  says `http://` (I-0006).
- **The golden path does not read web's Overview or Analytics.** Both read chronicle with the
  forwarded token (S-0012). Web now verifies that token in-cluster (step 4c proves it), but no
  step fetches those pages yet.
