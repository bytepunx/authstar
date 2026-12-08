# Testing Conventions

Three tiers, run separately (`npm run test:behavior` / `test:e2e` / `test:integration`), or
together (`npm run test:all`). All three build `src/` to `dist/` first (`pretest`) — `consequent`'s
own actor loader globs for `*_actor.js` and has no awareness of `.ts` at all, even under `tsx` —
so every tier runs against the same compiled artifact the real server loads, not a test-only path.

## `spec/behavior/*.spec.ts` — API contract

- `fastify.inject()` against a real fastify instance — no real network.
- Backed by `consequent`'s own built-in in-memory default adapters (`spec/lib/in-memory-consequent.ts`)
  — real `consequent` command/event behavior, not mocked responses, just not Postgres-backed.
- One file per route group, asserting exactly what's in that Story's acceptance criteria:
  request/response shapes, status codes, and the specific rules (a restricted status transition,
  a field that's structurally never accepted).
- `token-tenant.spec.ts` covers the tenant rule (ADR 0089, S-0098). At each of the seven gates in
  `src/lib/permissions.ts`, and at `POST /tenants/:tenantSlug/organizations`, a token for `acme`
  holding the right grant gets 403 on a `globex` route, and the same claims in a token for
  `globex` are let through. Every other spec signs its token for the tenant of the route it
  calls, through `spec/lib/internal-jwt.ts`'s `tenant` override.

## `spec/e2e/*.spec.ts` — full flows, still no external dependencies

- Same in-memory `consequent` instance as behavior tests, but exercises a realistic *sequence* of
  calls through the HTTP surface (create → edit → suspend → rejected re-suspend → final state),
  not one call's contract in isolation.
- Where a flow's first step has no HTTP route yet (e.g. tenant creation, still pending its own
  larger Story), call `consequent.handle()` directly for setup and say so in a comment — don't
  pretend the route exists.

## `spec/integration/*.integration.spec.ts` — real dependencies, this service only

- Real Postgres via `testcontainers` (`@testcontainers/postgresql`), real `consequent-postgres`
  adapters — proves the actual storage wiring works, not just the in-memory fake.
- Scoped to this one service and its own direct dependency. No other authstar service is ever
  called here — multi-service integration is explicitly a separate, later project.
- **Close adapters before stopping the container**, not after — `consequent-postgres`'s own
  `.close()` on whatever `initialize()` returned, called *before* `container.stop()`. Stopping
  first leaves an open client connection with nowhere to go and surfaces as a noisy uncaught
  "terminating connection due to administrator command" exception, even though the tests
  themselves already passed.
- Runs as the `tower-integration` tier in `system-flow.yaml`: `scripts/integration.sh tower`, which
  runs `npm run test:integration`. `flai test` runs it when a changed path selects it, and so
  does the close-out. A change to `src/`, `spec/integration/`, `spec/lib/`, `package.json`,
  `package-lock.json`, `vitest.config.ts`, or `tsconfig.json` selects it, as does one to
  `scripts/integration.sh` or `scripts/lib-projects.sh`; a change to docs alone does not.
  `make integration` runs every service's integration tier. CI runs none of them.
- Needs a running Docker daemon. `beforeAll`'s own timeout should be generous (60s+) —
  container pull + start can genuinely take a while on a cold image cache.

## Nine real bugs this pilot found — worth knowing before writing more services' tests

1. **`consequent`'s loader only finds compiled `*_actor.js` files** — pointing it at `src/actors`
   (TypeScript source) silently loads zero actors (`Object.keys(actors) === []`), which then
   fails downstream with a confusing `Cannot read properties of undefined (reading 'metadata')`
   error that gives no hint the actor was never loaded at all. Always point `consequent`'s
   `actors` config at the *compiled* directory.
2. **A command handler must reject via a rejected promise, never a synchronous `throw`.**
   `consequent`'s `apply.ts` only wraps a handler's *return value* in
   `Promise.resolve(...).then(onSuccess, onError)` — a synchronous throw happens before that
   promise chain exists and hangs the actor's command queue instead of producing a clean
   `{ rejected: true }` result. Every rejecting command handler in this codebase must
   `return Promise.reject(new Error(...))`, not `throw`.
3. **Fastify's default AJV options set `removeAdditional: true`** — an `additionalProperties:
   false` schema silently *strips* an unknown field instead of rejecting the request, even
   though that's not fastify's advertised default behavior in casual reading of its docs. Every
   `buildApp()` call in this codebase overrides this (`ajv: { customOptions: { removeAdditional:
   false } }`) so a schema that says "reject unknown fields" actually does, everywhere, not just
   where someone remembers to check.
4. **A *command* handler's `then` function receives the whole `ActorInstance` wrapper as its
   first argument, not `instance.state`** — unlike an *event* handler, which correctly receives
   `instance.state` (confirmed directly against `consequent/dist/apply.js`: `processCommand`
   calls `handle(instance, command)`, `processEvent` calls `handle(instance.state, event)`).
   Every command handler in this codebase before `erasureRequest.acknowledge` (the erasure
   cascade's tracking actor, ADR 0026) happened to never read its first parameter, which is why
   this went unnoticed — naming the parameter `_tenant`/`_account`/etc. and ignoring it papered
   over the real behavior. `acknowledge` needed to read prior `acknowledgedBy` state to decide
   whether to also flip `status` to `completed`, discovered this the hard way (a test that
   silently never reached "completed"), and was restructured to make that decision inside the
   corresponding *event* handler instead, which does get real state — see
   `src/actors/erasure_request_actor.ts`'s own header comment for the full writeup. If a future
   command handler needs to read prior state, it cannot do so from its own first parameter;
   fetch the actor's current state at the route/caller level before invoking the command instead.
5. **`consequent-postgres`'s `<type>_id_map` table stores `aggregate_id` as a fixed
   `character(42)` column** (`create_id_map_table.sql`) — an actor id longer than 42 characters
   fails with a real Postgres error (`value too long for type character(42)`) the moment any
   command targets it, only surfacing once the integration tier ran against real Postgres (the
   in-memory adapter has no such limit, so behavior/e2e tests never caught it). This pilot slice
   hit it directly: `contact`'s id and the first-admin invite's `token` are both HMAC/hash-derived
   and were originally full 64-character hex SHA-256 digests — both now truncated to 40 hex
   chars (160 bits, still cryptographically ample) in `src/lib/contact-store.ts`'s
   `computeContactId` and `src/routes/provisioning.ts`'s invite-token derivation. **This is a
   platform-level constraint worth flagging beyond this pilot slice**: ADR 0027's own
   `identityHash = HMAC-SHA256(...)` is described only as a raw hash with no stated encoding —
   if portcullis ever sends a full 64-character hex digest as `identityHash`, the real `identity`
   actor (`identifiedBy: 'identityHash'`) will hit this exact ceiling against real Postgres. Not
   fixed here (portcullis's hash encoding is out of this task's scope) — flagged for whoever
   picks up the live cross-service integration work next.
6. **`consequent@2.0.1` had a real read-after-write race between `handle()` resolving and its
   own search-index update actually being visible to a subsequent `find()`** — `spec/
   integration/provisioning.integration.spec.ts`'s `enrich` tests failed intermittently
   (~50% of runs) with a 403 that made no sense given the account being enriched had just been
   created and was demonstrably `active`: `/identities/resolve` creates the `identity` actor via
   `handle()`, and `/enrich` immediately looks it up via `find('identity', ...)` — if `handle()`
   resolves before its own search-adapter write actually lands, that `find()` can still miss it.
   Confirmed via bisection this was **not** a Story 005 regression (reproduced identically with
   Story 005's diff fully reverted) and traced to the exact dependency version: tower's installed
   `consequent` was still `2.0.1`, missing two fix commits already sitting unpublished in
   upstream (`await the search index update before resolving handle()`,
   `await search adapter's find() result instead of assuming it's synchronous`) alongside the
   real `getEventStream`/`getActorStream` fixes this pass needed for Story 010 anyway. Bumping to
   `consequent@^2.0.6` (and `consequent-postgres@^2.0.6`, which fixed a related concurrent-
   `CREATE TABLE IF NOT EXISTS` race in the same pass) made this integration test pass
   consistently across 5+ repeated runs where it previously failed roughly half the time.
7. **`consequent`'s `getEventStream` could hang indefinitely (100% CPU, starving even
   `setTimeout`) against real `consequent-postgres` -- found building Story 010's activity feed,
   the first real caller of `getEventStream` against Postgres rather than the in-memory
   adapter.** The upstream fix for bug #6's in-memory-vs-Postgres divergence (awaiting
   `fetchStream`'s result with `for await`) was necessary but not sufficient: `getEventStream`'s
   internal design tried to be a true incremental merge across actor types -- per-type queues
   with a depth-2 lookahead, rescheduled via `process.nextTick` until enough queues were "deep
   enough" to safely emit the next event in order. That assumed every adapter's `fetchStream`
   resolved to an already-fully-produced *synchronous* iterable (true for the in-memory
   adapter's plain generator), but consequent-postgres's real, pg-cursor-backed adapter yields
   one row at a time with a genuine async gap per row -- under that real interleaving, the
   depth check could go unsatisfied forever, spinning the reschedule loop indefinitely. Not
   caught by any existing unit test because every one of them mocked a synchronous generator.
   Reproduced directly with a standalone script against real Postgres (hung indefinitely,
   100% CPU) and fixed upstream (`consequent@2.0.8`) by replacing the incremental-merge design
   entirely with something simple and provably correct: fully drain each requested actor's
   event stream, concatenate, sort once by event id. `getEventStream` was never a true
   streaming/backpressure API to begin with (it returns a fully materialized `Iterable`, not
   something a caller pulls incrementally), so the old complexity bought nothing observable.
   Re-verified against real Postgres with the same reproduction script (resolves in ~1ms
   post-fix) before this repo's own `consequent` dependency was bumped again.
8. **The `spiffe` npm package's `client.fetchX509SVID()` requires an argument even though its own
   `X509SVIDRequest` type is an empty interface** — calling it with zero arguments fails
   typecheck (`TS2554: Expected 1-2 arguments, but got 0`), not a runtime surprise, but easy to
   miss since an empty-interface parameter reads as though it should be optional. Call it as
   `client.fetchX509SVID({})`. Also worth knowing: `app.inject()` (fastify's usual, lightweight
   test-injection path, used everywhere else in this repo's behavior tier) never touches a real
   socket, so `request.raw.socket.authorized`/`.getPeerCertificate()` — the exact mechanism
   `requireSpiffePeer` depends on — are never populated under it. Testing real mTLS enforcement
   needed a genuine `https.Server` (`app.listen({port: 0})`) and real `https.request()` calls
   with generated client certificates (`@peculiar/x509`, the same library `spiffe` itself uses to
   parse certs) — see `spec/behavior/spiffe-mtls.spec.ts`.
9. **`signet-admin.ts`'s `pushSecret` silently no-op'd on every call, since this repo's own
   inception, while still resolving successfully** — `buildSecretArchive` built the tar entry
   path as `secrets/<service>/<key>.yaml` (2 components), but signetd's real `ParseSecretPath`
   (`internal/gitops/path.go` in the signet repo) requires exactly 3: `<namespace>/<service>/
   <name>.yaml`. `opts.namespace` was received and then explicitly discarded (`void
   opts.namespace`) instead of used. signetd doesn't fail the RPC for an unrecognised path shape
   — it skips the file and reports it only in `SyncBundleResponse.errors`/`secretsAdded`, which
   `pushSecret`'s callback never inspected (only the transport-level `err`). Found live, the hard
   way: `authstar-integration`'s golden-path scenario run showed herald's `POST
   /operator/rotate-keys` reporting success while tower's own subsequent bundle fetch never saw
   the pushed key — traced all the way through signetd's real source (confirming signetd itself
   behaves correctly and even reports the problem) before finding the actual defect was two bugs
   in this file: the malformed path, and the response never being checked. No existing test
   caught this, because every existing test injects a fake `SignetAdmin` (`ContactStore`/
   `Publisher`-style fake, per this file's own header comment) — the real wire format was never
   exercised until a live signetd was. `buildSecretArchive` and the response-check logic
   (`syncBundleFailure`) are now both exported and directly unit-tested
   (`spec/behavior/signet-admin.spec.ts`) — the archive test parses the real gzipped tar bytes
   and asserts the path shape matches signetd's own contract, not just "looks plausible".
   **Update**: fixing the two bugs above surfaced a third, deeper one — even a correctly-shaped
   push never durably persisted, because `pushSecret` wrote the value as plaintext YAML, not
   real SOPS ciphertext, and signetd's own periodic reconciler silently rejects a plaintext
   secret on its next pass. Confirmed this was a `signet-clients` SDK gap (no language client,
   including Go's own reference implementation, could produce real SOPS ciphertext), filed as
   bytepunx/signet-clients#49, and fixed upstream (`encryptForSecret`, `@bytepunx/signet-client`
   >=0.6.0). `pushSecret` now fetches the live SOPS public key (`GetSOPSPublicKey`) and calls
   `encryptForSecret` before building the archive.
   **Update 2**: re-verified live against a fresh cluster — tower now durably receives herald's
   real rotated payload-encryption public key with zero SOPS-decrypt errors and no fallback
   message. A separate, distinct bug surfaced in `authstar-herald` while re-verifying this (its
   own `payloadKeyGenerations` secret was git-tracked as a static placeholder that `authstar-
   integration`'s reconciler kept clobbering back over real rotations) — fixed there, not here;
   see `authstar-integration`'s README for the full writeup.
   **Update 3**: this same re-verification pass separately found and fixed a shutdown race in
   `src/server.ts` — signet's coordinated-restart wait and this process's own SIGTERM handler
   raced via `Promise.race`, and both could end up calling `app.close()` concurrently when a
   bundle-change restart landed close to an external SIGTERM. Fastify's `close()` isn't safe to
   re-enter while a prior call is in flight, so the process hung instead of exiting, until
   Kubernetes' liveness probe eventually force-killed it — reproduced live as a real
   `CrashLoopBackOff`. Fixed with a `closeOnce()` helper that memoizes the close promise so both
   race branches share the same in-flight call; re-verified live by deliberately stacking
   multiple bundle changes and confirming a single clean restart instead of a loop. The restart
   branch still hung on `lock.release()` after that fix (I-0029); see "Bounded restart-lock
   release" below.
   **Update 4**: `createSignetAdmin` dialed `dialWorkloadGitOps` once at startup and held the
   connection. That dial fetches the workload SVID once and never renews it, so once the pod
   outlived the SVID's TTL every `pushSecret` and `patchConfig` failed with "bad certificate"
   (I-0077). Each write now dials its own connection and closes it when the write ends
   (S-0091). `spec/behavior/signet-admin.spec.ts` shows that creating the admin dials nothing,
   that a push and a patch after the first connection's SVID expired still succeed on fresh
   dials, and that each connection is closed, also when the write fails.
   **Update 5**: the restart wait had the same flaw (S-0099). `server.ts` passed the startup
   `dialWorkload` client to signet-client's `waitForRestart`, whose watch loop re-opens its
   stream on that same client after every error and swallows the error. Once the startup SVID
   had expired, every re-open presented it, so a bundle change after the watch connection
   dropped never restarted tower. `spec/behavior/signet-restart-client.spec.ts` shows it with a
   faked dial whose streams fail once its SVID is marked expired (the TLS refusal itself is
   inferred from I-0077, not run here). `src/lib/signet-restart-client.ts`'s
   `waitForRestartDialingPerStream` now dials for each watch stream and for the lock stream,
   closing each connection when its stream ends (the lock's on release), and `server.ts` closes
   the startup dial right after the bundle fetch. The spec shows the same change then reaches
   tower, and that each connection is closed.

## Scope covered by this pass (tower's four target cross-service flows)

Extends the pilot above with `src/server.ts` (the first real production entrypoint) and the
specific slice of Stories 002/003/005/007/008/012 needed to make four cross-service flows real:
the login/enrichment journey through portcullis, tenant creation/provisioning (triggering
herald's invite-sent), the keep→tower entitlement consumer, and tower's producer/tracking role in
the erasure cascade. Same three-tier convention as above; new suites:

- `spec/behavior/provisioning.spec.ts`, `enrich.spec.ts`, `identities.spec.ts`, `contacts.spec.ts`,
  `entitlement-consumer.spec.ts`, `erasure-ack-consumer.spec.ts`
- `spec/e2e/tenant-provisioning-and-login.e2e.spec.ts` (provision → first-admin login/invite
  redemption → enrichment → a simulated keep entitlement event → enrichment reflecting it, all
  through HTTP except the RabbitMQ publish, which is simulated via the same fake-`ChannelLike`
  the consumer's own behavior tests use), `erasure-cascade.e2e.spec.ts` (signup → erasure request
  → two simulated downstream acknowledgements → completed)
- `spec/integration/provisioning.integration.spec.ts`: the new actors (`application`, `provider`,
  `account`, `identity`, `invite`, `erasureRequest`) plus `ContactStore`'s real Postgres
  implementation against a real, disposable Postgres, following the same testcontainers template
  as `tenants.integration.spec.ts`.
- `spec/integration/readiness.integration.spec.ts`: I-0051's stall reproduced against a real
  Postgres, and the readiness check that answers it (see "Health, readiness, and slow requests"
  below).
- `spec/integration/pg-connection-loss.integration.spec.ts`: I-0046's dropped connection
  reproduced with `pg_terminate_backend` against `createPgPool` (`src/lib/pg-pool.ts`): the
  pool logs the drop at `warn` instead of crashing, recovers, and fails a query past its timeout.
- `spec/integration/event-stream-timeout.integration.spec.ts`: I-0064 reproduced through
  consequent-postgres's `getEventStreamFor` on `createPgPool`. It pauses a stream past
  `PG_QUERY_TIMEOUT_MS` between rows and expects every event, because a cursor carries its own
  `PG_STREAM_TIMEOUT_MS`. Without that bound, the stream ended early with no error. It also
  shows that a plain `pg_sleep` query past the query timeout still fails with
  `Query read timeout` within it (I-0046).

**Malformed entitlement scope ([ADR-0109](../design/adrs/0109-entitlement-scopes-are-accounts-and-organizations-the-tenant-scope-is-retired.md))**:
the entitlement scopes are `{account}` and `{organization}`; the `{tenant}` scope is retired.

- `entitlement-consumer.spec.ts` has a malformed-scope block with a spy logger. It covers a
  `role-granted` with no scope, a `{tenant}`-scoped `role-revoked`, and a `{tenant}`-scoped
  `seat-limit-changed`. Each is logged once as a warning naming the event and scope, acked, and
  sends no actor command.
- `tenant-provisioning-and-login.e2e.spec.ts` then sends a `{tenant}`-scoped `role-granted`. It
  asserts one warning, an ack with no nack, and that enrichment still returns only the
  account-scoped role.
- The old test that set a tenant's `seatLimit` is gone. A tenant has no seat limit; only an
  organization does. `tenants.spec.ts` pins that `GET` and `PATCH /tenants/:tenantSlug` return
  no `seatLimit`.

**Fixed after the fact — a real cross-service shape bug, caught by herald's own build pass**:
`provisioning.ts`'s `comms.transactional.invite-sent` publish originally used a pre-ADR-0025
plaintext shape (`{to, templateData, ...}`) that predates herald's amended, encrypted-payload
contract — herald's real `IngestMessage` interface (`src/lib/ingest.ts`) requires `contactId`,
`title`, `templateVersion`, `encryptedPayload`, `payloadKeyVersion`, and has no `to` field at all
(recipient addressing goes through `contactId`; herald resolves the email itself). Fixed to match
that contract exactly, using a new `src/lib/herald-payload-crypto.ts` (RSA-OAEP-SHA256-wrapped
AES-256-GCM, byte-for-byte mirroring herald's own `payload-crypto.ts` algorithm) to build the
`encryptedPayload` envelope. Verified two ways, not just structurally: `spec/behavior/
herald-payload-crypto.spec.ts` proves a full local encrypt→decrypt round trip (plus that a
different keypair genuinely cannot decrypt it), and a one-off script importing both packages'
*real compiled output* directly (tower's `encryptForHerald` → herald's real `decryptPayload`)
confirmed genuine cross-package interop, not just two independently-correct implementations that
happen to agree on paper.

**A second, similar cross-service shape bug — caught while scaffolding the integration-test
repo's signet secrets, before it ever hit a real cluster**: `provisioning.ts`'s four per-tenant
secrets all used the same `randomSecret()` (opaque random bytes, base64url). That's correct for
`identity-hash-key`/`contact-hash-pepper` (raw HMAC-SHA256 key material, any bytes work -- see
portcullis's `identity_hash.rs`), but wrong for `session-key`/`internal-key`: portcullis's
`EcKeyPair::from_pem_bytes` (`authstar-middleware/src/keys.rs`) parses these as PEM-encoded P-256
EC private keys for `jsonwebtoken`'s ES256 signing, which random bytes are not. Confirmed against
portcullis's actual source, not assumed, before fixing. Real-world impact if unfixed: every
tenant's session/internal JWT issuance would fail the moment a real portcullis instance tried to
load the key. Fixed with a new `randomEcPrivateKeyPem()` (Node's own `generateKeyPairSync('ec',
{namedCurve: 'prime256v1', ...})`, PKCS8 PEM) used for just those two secrets. Verified by parsing
the actual generated PEM back through `node:crypto`'s `createPrivateKey` and asserting it's a real
`ec`/`prime256v1` key (`spec/behavior/provisioning.spec.ts`) -- not a separate cross-language
interop script this time, since PKCS8 is a well-defined, unambiguous standard (unlike the
bespoke encrypted-envelope format above) and portcullis's own test suite already exercises
`from_pem_bytes` against standard PKCS8 PEM fixtures.

Two gaps this fix did not originally close, flagged rather than silently assumed away -- both
now resolved, see below:
1. ~~No real signet-based public-key distribution exists yet~~ — **now wired**. `server.ts`'s
   `loadHeraldPayloadKey` reads `heraldPayloadPublicKey` (`{version, publicKeyPem}`) from
   tower's own signet bundle secrets and builds a real `HeraldPayloadKey` via
   `heraldKeyFromPem`, falling back to `createEphemeralHeraldKey` (loudly logged) only until
   herald's `POST /operator/rotate-keys` (ADR 0081, herald's own repo) has pushed that secret
   at least once for a given installation — see herald's own TESTING.md for the producer side.
2. ~~No herald template exists for `invite-sent` at the point tower publishes this event~~ —
   **now resolved on herald's side** (`seedBuiltInTemplates`, herald's own repo/TESTING.md) — a
   global-default `invite-sent` template is seeded once at herald's boot, per Story 003's own
   "seeding built-in templates is an operational/deployment concern, not an API route." Nothing
   changed in this repo for that half; see the encrypted-payload shape fix directly below,
   found while confirming the two repos actually agree end to end.

**A real, previously-shipped bug found while closing the gap above: the encrypted payload's
inner shape didn't match what herald's send-worker actually reads.** This route encrypted a flat
`{ tenantName, token, adminHost }` object — but herald's real `send-worker.ts` reads
`decrypted.to`/`decrypted.templateData` (confirmed directly against that file, not assumed), a
shape this flat object could never have satisfied. Every real first-admin invite would have
failed at send time even after the missing-template gap above was closed. Fixed to `{ to:
body.adminEmail, templateData: { tenant: { name: body.name }, token, adminHost } }` — nesting
`tenant.name` to match ADR 0078's own `templateData` convention. `spec/behavior/
provisioning.spec.ts` now injects a real (non-ephemeral) keypair via `buildApp`'s
`heraldPayloadKey` option specifically so the test can decrypt the published envelope and assert
its actual contents, not just its structural shape — the same class of proof
`herald-payload-crypto.spec.ts` already established for the envelope format itself, extended
here to the payload it actually carries.

**Permission enforcement middleware (Story 014) is now implemented** — `src/lib/permissions.ts`'s
`requirePermission(grant)` is a route `preHandler`, applied to every write/sensitive-read route
this codebase currently has: `PATCH /tenants/:tenantSlug` (`tenant:manage`), `GET`/`PATCH
/tenants/:tenantSlug/contacts...` (`contacts:read`), `DELETE .../contacts/:contactId`
(`contacts:erase`), `GET .../erasure-requests/:contactId` (`erasure-requests:read`). Verification
runs through `@bytepunx/authstar-fastify` (now published, unblocking this — see below), registered
globally in `build-app.ts` with `required: false` so `requirePermission` — not the plugin's own
default 401 — decides every failure mode as one generic 403 (Story 014's stated posture: no
distinction between missing/invalid/degraded token and wrong grant). Tenant-JWKS resolution is ADR
0089's `perTenantJwksKeyProvider`, reading the tenant hint off the internal JWT's own protected
header (portcullis sets it at mint time) rather than any forwarded signal — the default
`authstarGetKey` in `build-app.ts`; tests override it with a `staticKeyProvider` fixture
(`spec/lib/internal-jwt.ts`) pinned to a locally-generated keypair, so no test makes a real JWKS
fetch. Providers/activity-feed routes from the story's own route table don't exist as code in
this repo yet (see "Deliberately deferred" below) — nothing to gate there until those routes are
built. Applications, role-definitions, invites, and invite-codes routes (below) are now real and
gated the same way.

**`POST /tenants/:tenantSlug/accounts/:accountId/change-email` (ADR 0076) is now implemented** —
`src/routes/accounts.ts`, the first route in this repo's own `accounts` family. Deliberately a
`POST`, not a `PATCH` (ADR 0076: this repoints `account.contactId` to a different `contact`
resource, it isn't a field-level edit of the old one). Gated by `accounts:manage`. Resolves the
new email's `contactId` hash via the existing `contactStore.upsert` (find-or-create, the same
deterministic lookup invite acceptance already relies on), repoints `account.contactId` via a
new `account.change-email` command/`contact-changed` event, then publishes
`herald.contact.migrated` (`{tenant, oldContactId, newContactId}`) — **the first real producer**
for ADR 0024's carry-forward message; it existed on paper with no caller until now. A no-op
(no repoint, no publish) when the new email resolves to the account's current contact already,
rather than publishing a confusing same-id migration event. Tested in
`spec/behavior/accounts.spec.ts` — 404/cross-tenant, the happy path (repoint + exact publish
payload), contact reuse (no duplicate `contact` created for an already-known email), the no-op
case, and the same 403/400 coverage every other gated route gets. Herald's own consumer side
(`contact-lifecycle-consumer.ts`) was already built against this exact contract in an earlier
pass, including the ADR 0076 `suppression` carry-forward extension — see herald's own
TESTING.md; no changes needed there.

**Applications CRUD (Story 004, Applications half only) is now implemented** —
`src/routes/applications.ts`: `POST`/`GET` (list+detail)/`PATCH`/`DELETE
/tenants/:tenantSlug/applications[...]`, gated by `applications:manage` on every write. Built as
a prerequisite for ADR 0047's keep-side reference cache (task tracker's decomposition of "keep:
grantedRoles reference cache poller") — keep needs a real way to know whether an application
slug exists and is active before its own consumer/backfill work (next in the chain) has anything
real to consume. Two deliberate scope boundaries, both explained in the route file's own header
comment:

- **Providers CRUD (the other half of Story 004) is not built.** Not needed by ADR 0047 (keep's
  reference cache never tracks providers, only applications/role definitions, per the story's own
  text) and orthogonal to it — OIDC provider management for portcullis's own routing. `exposedProviders`
  validation on the applications routes still works for real, though: each entry is checked
  against a real, existing, active `provider` actor (`consequent.fetch('provider', '{tenant}:{name}')`),
  it just doesn't get its own CRUD surface here.
- **`upstream`/`cors`/`exempt`/`auth` (ADR 0020's full `application` shape) are not added to the
  actor.** Portcullis-routing-config concerns with no bearing on ADR 0047's actual driver. `publicUrl`
  *is* added, though — Story 004/ADR 0051's `publicUrl`-host-must-be-in-`hosts` validation is cheap
  and real, implemented and tested on both create and update.

Two further deviations from the story's literal route description, both driven by checking this
codebase's actual actor shapes directly rather than the story's originally-envisioned
`aggregateFrom`-synced embedded array (see `tenant_actor.ts`'s header comment on why
`aggregateFrom` isn't actually used):

- List/detail/patch/delete resolve directly against the `application` actor
  (`consequent.find('application', {tenant})` for list, direct `consequent.fetch('application',
  '{tenant}:{slug}')` for detail/patch/delete — the actor's own `identifiedBy: 'key'` makes this
  an O(1) computation, no search needed) rather than via `tenant.applications`. That embedded
  array only ever carries `{slug, name}` (`TenantApplicationRef`) — no `status` — so it structurally
  cannot answer "list active applications" on its own; a direct actor read is strictly more
  correct, not just simpler.
- Creation's race-free duplicate-slug rejection (the story's own requirement: "checked against
  `tenant.applications` at command-handling time... `consequent`'s single-writer-per-actor queue
  on `tenant` is what makes this race-free") is now real, not just described — `tenant_actor.ts`'s
  `add-application` command gained a `slugNotTaken` guard (same `{when, then}` + reject-fallback
  pattern already used by `suspend`), rejecting with 409 rather than the silent no-op it used to
  be. Verified directly: `applications.spec.ts` proves a duplicate slug under the same tenant
  409s while the identical slug succeeds under a *different* tenant.

`application` also gained its own soft-delete: a `delete` command/`application.deleted` event
(guarded `isNotDeleted`, same pattern as `suspend`'s `isActive` guard), with the DELETE route
itself treating an already-deleted application as a no-op 200 rather than a 409 — matching
`accounts.ts`'s change-email no-op convention for "retry converges" (ADR 0067).

Every write that creates an application or changes its `status`/`hosts` publishes the matching
`application.<created|hosts-changed|suspended|deleted>` event (ADR 0047's own outbound-event
requirement for keep's future consumer) — `{tenant, application, name, status}`, the same shape
`herald.contact.migrated`/`contact.purged` already established as this codebase's outbound-event
convention. Verified in `applications.spec.ts` by asserting the spy publisher's exact calls, not
just that *something* got published.

A real, pre-existing bug found and fixed while building this: `tenant_actor.ts`'s in-memory
default in-memory search adapter — used only by tests, `consequent-postgres`'s real one does a
correct upsert-by-id (confirmed against its `set_<type>_search_fields` SQL) — is a module-level
singleton (`consequent/dist/index.js` constructs its `defaults.searchAdapter` once, at module
import time, not per `initialize()` call) whose field index never deduplicates repeated writes of
the same id. Reusing a tenant slug/application slug already exercised by an earlier
`buildInMemoryConsequent()`-backed test in the same file makes `find()` return accumulated
duplicate ids — not a bug in `applications.ts`'s route logic, purely a test-isolation artifact of
that in-memory adapter. `applications.spec.ts`'s list tests use dedicated, not-reused-elsewhere
tenant slugs to avoid it; worth remembering for any future spec file that calls `consequent.find()`
with criteria values also used by other tests in the same file.

**`roleDefinition` (ADR 0047, tower Story 001) is now implemented** — `src/actors/
role_definition_actor.ts` plus `src/routes/role-definitions.ts`: `POST`/`GET`
(list+detail)/`PATCH`/`DELETE /tenants/:tenantSlug/role-definitions[...]`, gated by
`roles:manage` on every write. Built as the next link in ADR 0047's dependency chain after
applications (above) — keep's future reference cache needs a real role catalog to consume/backfill
from, same reasoning. Key points:

- **Composite key is purely positional, no static tags** (`{tenant}:{name}` tenant-wide,
  `{tenant}:{appSlug}:{name}` application-scoped) — ADR 0047's own 2026-08-05 correction, applied
  directly rather than the ADR's original (superseded) `{tenant}:{scope}:{name}` shape. `GET`/
  `PATCH`/`DELETE`'s `{id}` route param **is** this key, URL-encoded (ADR 0051's clarification) —
  fastify's router decodes path segments automatically, so `request.params.id` is already the
  plain key string, no extra decoding needed. Tested directly:
  `role-definitions.spec.ts`'s detail/patch/delete tests all pass `encodeURIComponent('acme:admin')`
  in the URL and assert the round trip resolves correctly.
- **The composite key is itself the uniqueness constraint, checked race-free with no parent-actor
  coordination** — unlike `application` (needs a sibling-slug check against every *other*
  application under the same tenant, requiring `tenant`'s own single-writer queue),
  `roleDefinition`'s own single-writer-per-actor queue on this exact key already serializes
  concurrent creates of the *same* key. `create`'s `doesNotExist` guard (same `{when, then}` +
  reject-fallback pattern as `application`'s `suspend`/`delete`) rejects a duplicate name+scope
  with 409, whether the existing definition is active or retired — a retired name isn't reusable,
  same "stable historical reference" reasoning ADR 0082 already applied to `inviteCode`.
- **Creating an application-scoped role definition (`scope: {application}`) validates the
  referenced application exists and is active** (ADR 0047: "tower validates the referenced
  application exists at that moment") — a direct `consequent.fetch('application',
  '{tenant}:{appSlug}')` check, same bar `applications.ts`'s own `exposedProviders` validation
  already applies to provider references. Application validity is checked only at definition
  time, never re-checked downstream, per the ADR's own stated reasoning (granting a role
  transitively implies its definition was already valid).
- **`scope` is deliberately not in the actor's `searchableBy`** — it's `'tenant' | {application}`,
  not a flat scalar the default in-memory/Postgres search adapters can compare directly. The list
  route fetches by `tenant` alone (`consequent.find('roleDefinition', {tenant})`) and filters by
  `scope`/`status` in application code, the same approach `applications.ts`'s list route already
  takes for its own `status`/`_admin` filtering.
- Every write that creates or retires a role definition publishes the matching
  `roleDefinition.<created|retired>` event (ADR 0047's own outbound-event requirement) —
  `{tenant, name, scope, status}`. `PATCH`'s `description`-only edits publish nothing — not a
  lifecycle transition, no consumer needs to know about it.
- ~~Deliberately not wired into any role-*granting* write path~~ — **`routes/invites.ts`/
  `routes/invite-codes.ts` now validate their own `roles` arrays against this catalog at creation
  time** (Story 007, see its own section below). `POST /accounts/{accountId}/roles` still doesn't
  exist as a route in this repo — the one remaining gap ADR 0047's "role-granting write paths
  validate against the catalog" requirement doesn't yet cover.

**A real concurrency gap found and fixed while building the two features above: `consequent`'s
per-actor command queue does NOT, by itself, make concurrent duplicate-creation checks
race-free.** Both `application`'s and `roleDefinition`'s "does this already exist" guards were
originally documented as race-free on the strength of that queue — checked directly against
`consequent`'s own `dispatch.js`/`manager.js` (not assumed) and reproduced directly (10 concurrent
duplicate-slug/duplicate-name-and-scope requests, all "succeeding," none rejected) before either
comment was corrected. Root cause: `handle()` calls `manager.getOrCreate(type, id)` — a fresh
fetch-and-replay-events read — *before* entering the queue; only the subsequent `apply()`/
`processCommand` step is queued, and it operates on whichever already-fetched `instance` object
that specific `handle()` call captured. Two concurrent `handle()` calls on the same id can each
fetch the same pre-write state, each pass a "does this already exist" guard, and each persist
independently — `storeEvents` in both `consequent`'s in-memory default adapter and
`consequent-postgres` (checked directly: a plain unconditional `INSERT`, no expected-version/
optimistic-concurrency check) accepts both writes with no conflict. Fixed with a new
`src/lib/mutex.ts` (`createKeyedMutex`, a plain in-process per-key promise-chain), used by
`applications.ts`'s `appMutex` (keyed by `tenantSlug`, wrapping the duplicate-slug re-check +
create + `tenant.add-application` sequence — the duplicate check is re-read *inside* the lock,
not reused from a pre-lock fetch, since another request could have written in the meantime) and
`role-definitions.ts`'s `roleDefinitionMutex` (keyed by the composite role-definition key,
wrapping just the `roleDefinition.create` call). Sufficient for the realistic threat model (one
tower replica handling concurrent requests for the same tenant/key) but **not** a fix for a
genuinely distributed race across multiple tower replicas — that would need real DB-level
optimistic concurrency control, which `consequent-postgres` doesn't provide at all, and isn't
invented here; a documented residual gap, not a silently overclaimed guarantee (see `mutex.ts`'s
own header comment). Verified with a real regression test in each spec file — 10 concurrent
requests for the same slug/name+scope, asserting exactly one 201 and nine 409s, not just that
sequential calls behave — `applications.spec.ts`/`role-definitions.spec.ts`. The same finding
was independently rediscovered building keep's durable `SequenceProvider` (ADR 0047's sibling
task) — see keep's own TESTING.md/`consequent-sequence-provider.ts` for that write-up; worth
knowing before any future actor design leans on "the per-actor queue makes this race-free"
without checking it the way this pass did.

**Story 007 (invites and invite-codes) is now implemented in full** — both halves:

- **`routes/invites.ts`** — the general-purpose, admin-facing counterpart to `routes/
  provisioning.ts`'s own deterministic first-admin bootstrap invite: `POST`/`GET`
  (list+detail)/`PATCH`/`DELETE /tenants/:tenantSlug/invites`, gated by `invite:send`. Same
  `invite` actor, same herald-publish contract (`comms.transactional.invite-sent`, `{to,
  templateData: {tenant: {name}, token, adminHost}}`, decrypt-proven via the same standalone
  reimplementation `provisioning.spec.ts` established), a random (`randomBytes(20).toString(
  'hex')`, 40 hex chars — the same Postgres `character(42)` id-map ceiling tower's own TESTING.md
  gotcha #5 already flags) token instead of the bootstrap flow's deterministic one, and a
  caller-chosen `application`/`roles`/`permissions` instead of the fixed elevated set. `roles`
  validated against an active `roleDefinition` at creation (fail fast, ADR 0047). **Which host
  the invite-acceptance link points at isn't pinned down anywhere in the story** — this route's
  own reasonable interpretation (documented in its own header comment): the target application's
  primary host (`hosts[0]`) when `application` is set, falling back to the tenant admin host
  (matching the bootstrap flow's own convention) otherwise.
- **`actors/invite_code_actor.ts`** — `inviteCode`, built from scratch (no prior implementation
  existed anywhere in this repo). ADR 0082's corrected shape: `identifiedBy: 'key'`,
  `key = "${tenant}:${code}"`, composite key is the uniqueness constraint (rejects a duplicate in
  *any* prior status — active, revoked, or expired — same historical-reference-stability
  reasoning as `roleDefinition`/`provider`). `routes/invite-codes.ts` mirrors `role-
  definitions.ts`'s own `roleDefinitionMutex` pattern (a new `inviteCodeMutex`) to close the same
  real concurrency gap documented above — verified with the same 10-concurrent-requests
  regression test. **No `permissions` field exists on this route's body schema at all** —
  deliberate per the story's own security reasoning (a publicly shareable code granting
  elevated tower permissions would be a real privilege-escalation surface), enforced by the
  schema itself (no property declared, `additionalProperties: false`), not just documented.
- **`invite:code:issue`'s `maxOutstanding` enforcement** — a real finding, not assumed: ADR
  0051's catalog lists `maxOutstanding` as a property of the *permission grant itself*
  (`{grant, scope, maxOutstanding}`, matching `provisioning.ts`'s own pre-existing
  `FULL_TENANT_PERMISSIONS` shape, now given a real exported `PermissionGrant` type in
  `account_actor.ts` instead of `unknown[]`) — not a request-body field, and, checked directly
  against `spec/lib/internal-jwt.ts`'s real fixture shape (matching `@bytepunx/authstar-fastify`'s
  own `InternalClaims` type), **not present in the internal JWT's `permissions` claim at all**,
  which is a flat grant-string array with the per-grant metadata already stripped out (portcullis
  flattens `account.permissions` to grant strings when minting the token — irrelevant to the
  boolean allow/deny `requirePermission` needs). `routes/invite-codes.ts`'s `POST` handler
  therefore looks the caller's own `maxOutstanding` up from their `account.permissions` record via
  `request.authstar.accountId` (also a real token claim) rather than the token itself, then counts
  their own currently-active invite codes (`inviteCode.searchableBy` already includes `issuedBy`)
  before allowing another.
- **`account_actor.ts` gains a `grant-permission` command/`permission-granted` event** (idempotent
  by `grant` string, same first-write-wins convention `grant-role` already uses) — closes a real
  gap found while wiring redemption: `invite.permissions` (the elevated-bootstrap case, ADR
  0021/0067) was carried on the invite record but **never actually applied to the account on
  acceptance** — `identities.ts`'s own `redeemInvite` helper only ever called `account.grant-role`,
  never anything for `permissions`, despite Story 007's own text explicitly requiring "append
  permissions if present." Fixed directly, tested in `identities.spec.ts`.
- **`POST /identities/resolve`'s `redeem` field now accepts `{type: "inviteCode", code}`
  alongside the existing `{type: "invite", token}`** (an AJV `oneOf`, each branch with its own
  `additionalProperties: false` — a top-level `additionalProperties: false` alongside `oneOf`
  with no sibling `properties` would reject every field unconditionally, the same gotcha keep's
  own `trials.ts` already documented; avoided the same way). `redeemInviteCode` mirrors
  `redeemInvite`'s own "mismatch/exhaustion is not an error, login proceeds anyway" posture, with
  no contact/email match check at all (Story 007: "there's no target to match against") and the
  permanent-vs-trial branch ADR 0019 specifies (`trialDurationDays` set → `account.grant-trial-
  role` with a computed expiry; unset → permanent `account.grant-role`).
- **`invite_actor.ts` gains `revoked`/`expired` to its `status` union and a real `revoke`
  command/event** (guarded `isPending`, same `{when, then}` + reject-fallback pattern as every
  other actor's own retire/suspend/delete guard in this codebase) — the prior shape only had
  `'pending' | 'accepted'`, insufficient for Story 007's `PATCH { status: "revoked" }` + `DELETE`
  alias requirement.
- **A real, previously-shipped production bug found and fixed while building this, affecting
  code far beyond Story 007**: every `consequent.find()` call site in this repo (`applications.ts`,
  `role-definitions.ts`, `enrich.ts`, `identities.ts`, `contacts.ts`, plus this pass's own new
  `invites.ts`/`invite-codes.ts`) passed a bare criteria object. `consequent`'s own default
  in-memory search adapter tolerates that shape, but `consequent-postgres`'s real one (confirmed
  directly against its `dist/search.js`) calls `criteria.forEach(...)` — it requires an *array* of
  criteria sets, OR'd together, and throws `criteria.forEach is not a function` against real
  Postgres otherwise. No existing integration test exercised any of these routes' `find()` calls,
  so this shipped undetected across two earlier tasks this session (applications/role-definitions)
  before surfacing here. Fixed everywhere at once: a new `searchCriteria()` helper in
  `consequent-types.ts` (identical fix, confirmed already applied in `keep`'s own repo first) used
  at every call site. Verified against real Postgres, not just asserted: `spec/integration/
  provisioning.integration.spec.ts`'s existing "identity resolution -> enrich" test already
  exercises `identities.ts`'s `find()` call end to end and passed cleanly after the fix.
- **A second, related test-infrastructure bug found and fixed the same way**: `consequent`'s
  default in-memory search adapter has a real, confirmed index-corruption bug (independently
  found and fixed in herald's own pilot first, ported here rather than rediscovered from
  scratch) — `removeFromFieldIndex`'s "bucket has exactly one id" branch deletes the *entire*
  value bucket without checking that the one id present is actually the id being removed. Two
  actors sharing a searched-on field's value (e.g. two `inviteCode`s both `status: "active"`),
  then one moves off it (revoked) — the *other*, untouched one silently vanishes from that
  index bucket. `GET .../invite-codes?status=active` returned zero rows instead of one, caught
  directly by this pass's own `invite-codes.spec.ts`. This bug is test-only (production's real
  `consequent-postgres` search adapter is a different, unaffected codebase) — fixed by porting
  herald's own corrected reimplementation (`spec/lib/in-memory-search-adapter.ts`) into this
  repo's `spec/lib/in-memory-consequent.ts`, which as a side benefit also gives each test file a
  genuinely fresh search index instead of reusing consequent's own module-level-singleton
  default — the same root cause behind this repo's various "use a dedicated, not-reused-
  elsewhere tenant slug" spec comments (`applications.spec.ts`/`role-definitions.spec.ts`/this
  pass's own `invites.spec.ts`/`invite-codes.spec.ts`), which stay in place (harmless, still good
  practice) rather than being retroactively removed.

Tested in `spec/behavior/invites.spec.ts` (14 tests: creation + herald-publish decrypt proof +
host resolution, role-definition validation, list/filter, detail, revoke, cross-tenant 404, 403
coverage), `spec/behavior/invite-codes.spec.ts` (19 tests: the above plus duplicate-key rejection,
the concurrency regression, and the full `maxOutstanding` enforcement matrix), and new cases
added to `spec/behavior/identities.spec.ts` (the invite-permissions-on-acceptance fix, and a full
`inviteCode` redemption suite: permanent grant, trial grant with computed expiry, multi-redemption
counting, revoked/expired/nonexistent-code no-ops).

**Deliberately deferred** (documented here, matching every other authstar service's own scope
notes, rather than left unstated):

- **The operator route-tree reuse pattern (Story 013 / ADR 0030)** — `POST /tenants`'s operator
  check is a single shared bearer-token header comparison, not the full `/operator/...` route
  tree, `X-Operator-Actor` threading, or cross-tenant search/activity/stuck-erasure views (ADR
  0075's `GET /operator/erasure-requests/stuck` is not implemented; `GET
  /tenants/:tenantSlug/erasure-requests/:contactId` covers the single-request read path only).
- **mTLS/SPIFFE verification at the fastify layer** for `/enrich` and `/identities/resolve` — both
  routes trust their caller's `tenant` field as-is, matching ADR 0001/0003's stated posture, but
  this pilot slice doesn't add fastify-level SPIFFE peer-certificate verification (portcullis's
  real client is real; tower's own server-side check of *who's calling* is not).
- **`aggregateFrom`'s built-in cross-actor event routing** — `tenant`'s `add-application`/
  `add-provider` commands are hand-rolled (a direct route-level `consequent.handle()` against the
  new child actor, plus `tenant.add-application`/`tenant.add-provider` to append a lightweight
  reference into `tenant`'s own embedded array) rather than using `consequent`'s own
  `aggregateFrom` mechanism (`manager.js`'s `getSourceIds`/`onActor`), which infers source actor
  ids from state shapes it never gets a chance to see for a same-request child creation. See
  `tenant_actor.ts`'s header comment for the full rationale. Both `add-application` and
  `add-provider` now have a real, race-free duplicate-name rejection guard (`slugNotTaken`/
  `providerNameNotTaken`, the latter added alongside `routes/providers.ts` -- Story 013's own
  dependency chain needed the Providers half of Story 004 built, not just Applications).
- **Identity-alias garbage collection** (ADR 0028) — an aliased older-generation `identity`
  record is created but nothing ever prunes it after its retention window closes; no such sweep
  is designed anywhere in the source docs either.
- **Real signet secret encryption** — `src/lib/signet-admin.ts`'s `createSignetAdmin` wires the
  actual `GitOpsService.syncBundle` RPC (real tar.gz streaming, real auth) but pushes secret
  values as plaintext YAML, not SOPS-encrypted — see that file's own header comment for why (the
  exact repo layout and SOPS-encryption step weren't confirmable without deeper access to
  signet's own server source within this pass's scope).
- **Live signet/RabbitMQ/SPIFFE validation** — `src/server.ts` was not run against a real
  `kluster up --profile signet` cluster in this pass (time budget went to the tested, injectable-
  interface vertical slice instead, which this task's own instructions explicitly allow: "You do
  NOT need a live cluster to build/test most of this"). Every I/O boundary it wires is exercised
  for real only through its own injected interface's test double (`ContactStore`, `SignetAdmin`,
  `Publisher`, the RabbitMQ `ChannelLike` consumers) — `server.ts` itself has no test coverage of
  its own, consistent with how every other authstar service scopes its entrypoint. This now
  includes `fetchServerCredentials()` (`src/lib/spiffe-mtls.ts`) — real against a genuine SPIFFE
  Workload API socket in principle (same `SPIFFE_ENDPOINT_SOCKET` convention `dialWorkload`
  already relies on), but never actually dialed against one in this pass.
- **Usage-record writes** (`account.update-usage`) — the command/event exist (symmetry with the
  `usage` field `/enrich` reports) but nothing calls it yet; no service publishes usage events to
  tower in this pass.

## Story 013 (operator API) — the Providers half of Story 004, plus the whole operator route tree

Story 013 depends on Stories 004/005/007/010/011, and 004's own Providers half ("add, edit,
rotate secret, remove") had never actually been built — only `provider.create` existed, used
solely by `provisioning.ts`'s default-provider seeding. Building both together, in dependency
order:

- **`src/routes/providers.ts`** (new) — full tenant-scoped CRUD, same deviation from Story 004's
  literal route description that `applications.ts` already established (list/detail resolve
  directly against the `provider` actor, not `tenant.providers`, since that embedded ref only
  ever carries `{name}`, no `status`). `clientSecret` is write-only, pushed to signet under the
  exact naming `provisioning.ts`'s own seeding already used. `DELETE`/`PATCH{status:'removed'}`
  checks two independent conditions (any active non-`_admin` application still referencing it;
  `_admin` itself down to its last provider) per Story 004's own wording — see `providers.ts`'s
  own `providerInUse`.
- **`provider_actor.ts`** gained `update`/`remove` commands and a `discoveryStatus` field (ADR
  0073's `{status:'ok', checkedAt:null, error:null}` optimistic default) — previously only
  `create` existed.
- **The operator route tree itself** — every mutating and read handler in `accounts.ts`/
  `providers.ts`/`invites.ts` is registered *twice*: once tenant-scoped (permission-gated, as
  before), once under `/operator/...` (bearer-token-gated via `requireOperatorAuth`/
  `requireOperatorActor`, `src/lib/operator-auth.ts`), calling the exact same extracted handler
  function both times — not a second implementation, per ADR 0030's own framing. Verified this is
  real reuse, not superficially similar code, by exercising an operator call against a route with
  *no* permissions-bearing JWT involved at all (`operator.spec.ts`).
- **`X-Operator-Actor` → `event.actingAs`** (Story 010's own mechanism, unbuilt until this story
  gave it a real mutating route to attach to): every mutating command handler this surface reaches
  (`account.*`, `provider.*`, `invite.create`/`revoke`) now optionally spreads
  `...actingAsFields(command)` onto its returned event (`src/lib/acting-as.ts`) — a no-op for a
  tenant-scoped call (the header is operator-route-only, so `command.actingAs` is simply
  `undefined` there). A mutating operator request *without* the header is rejected `400`,
  never silently allowed through unattributed. Verified end-to-end through the real activity feed
  (Story 010), not by reaching into consequent's storage directly: `operator.spec.ts` grants a
  role via `/operator/.../roles` with `X-Operator-Actor: steward-alice`, then asserts the
  resulting `account.role-granted` entry in `/operator/tenants/:slug/activity` carries
  `actingAs: 'steward-alice'` — and, separately, that the identical tenant-scoped command leaves
  `actingAs: null`.
- **`GET /operator/tenants`** (new, genuinely no tenant-scoped equivalent could exist) —
  `tenant_actor.ts`'s own `searchableBy: ['status']` has no field to fetch "everything" by in one
  `find()` call (confirmed directly against both search adapters: an *empty* criteria set matches
  nothing, not everything) — implemented as three `find()` calls (one per status) merged, `q`
  (slug/name substring) filtered in memory rather than via the search adapter's own `contains`
  operator, whose real semantics diverge between adapters (see bug list above's general caution
  about adapter-specific operator behavior) — same "consistent behavior over adapter-specific
  cleverness" trade-off `activity-feed.ts`'s own pagination already documents.
- **`GET /operator/erasure-requests/stuck`** (new) — `requestedAt` isn't a `searchableBy` field on
  `erasureRequest`, so staleness filtering is in-memory over every `status: 'pending'` request,
  matching ADR 0075's own framing ("no timeout, ever, by design... staleness is a read-time
  computation, never a write").
- **New tests**: `spec/behavior/providers.spec.ts` (9), `spec/behavior/operator.spec.ts` (11).
  Full suite: 220 tests across 21 files, plus the existing real-Postgres integration tier,
  unaffected by any of this pass's changes.

## Fastify-level SPIFFE mTLS for `/enrich` and `/identities/resolve`

Tower previously had zero TLS termination — plain fastify, `app.listen()` straight to HTTP — so
the east-west mTLS portcullis's own client already implements
(`~/git/authstar/portcullis/crates/authstar-config/src/mtls.rs`) only ever "worked" because it
was pointed at `http://` and TLS never actually engaged. Closed that gap using the `spiffe` npm
package (already a transitive dependency via `@bytepunx/signet-client`), matching portcullis's
own authorization posture exactly rather than inventing a stricter one for this direction:

- **`src/lib/spiffe-mtls.ts`** (new) — `fetchServerCredentials()` fetches tower's own X.509-SVID
  and trust-domain CA bundle via the SPIFFE Workload API (first message off the indefinitely-
  streaming `FetchX509SVID` RPC). `requireSpiffePeer
  (trustDomain)` is a fastify `preHandler` that checks `socket.authorized` (was a chain-trusted
  cert presented at all) then extracts the SPIFFE URI SAN from `getPeerCertificate()` and checks
  it's prefixed `spiffe://${trustDomain}/` — two distinct failure modes, two distinct error
  bodies (no/invalid cert vs. valid-but-wrong-trust-domain cert), not collapsed into one generic
  403.
- **Fastify-level, not whole-server** — `build-app.ts`'s `BuildAppOptions` gained `tls?: {cert,
  key, ca}`/`spiffeTrustDomain?: string`; when both are supplied, the underlying `https.Server` is
  configured `requestCert: true, rejectUnauthorized: false` (accepts a connection regardless of
  whether a valid client cert was presented) and `requireSpiffePeer` is applied as a `preHandler`
  only to `/enrich` (`routes/enrich.ts`) and `POST /identities/resolve` (`routes/identities.ts`) —
  every other route on the same server (JWT/operator-bearer authenticated) is unaffected. Every
  existing test/dev caller omits both options, so behavior/e2e tests keep building a plain-HTTP
  app with these two routes open exactly as before this existed — not a behavior change for them.
- **`src/server.ts`** now calls `fetchServerCredentials()` once at startup (alongside its existing
  `dialWorkload` call, same ambient `SPIFFE_ENDPOINT_SOCKET`) and passes `tls`/`spiffeTrustDomain`
  (the same `SIGNET_TRUST_DOMAIN` it already requires) into its own `buildApp()` call — the real
  production entrypoint now actually exercises this, not just the test-only path.
- **SVID rotation in place** (I-0002) — SPIRE's SVIDs expire (default TTL 4h), so the certificate
  `fetchServerCredentials()` loads at boot cannot serve for the life of the process.
  `watchSVIDRotation(server, opts?)` (`src/lib/spiffe-mtls.ts`) keeps reading the same
  `FetchX509SVID` stream and applies each SVID SPIRE pushes with `setSecureContext`, so new
  handshakes see the current certificate without a restart. The process exits only when the
  stream ends or a push cannot be applied (the default stream-end handler, `process.exit(1)`), and
  Kubernetes then restarts it into a fresh fetch. `opts.messages` injects the stream of SVID
  pushes and `opts.onStreamEnd` the stream-end handler, both defaulting to the real Workload API
  and the exit; the watch returns an idempotent stop function, which `server.ts` calls through
  `closeOnce` on shutdown so the open stream cannot keep the process alive after `app.close()`.
  `spec/behavior/spiffe-svid-rotation.spec.ts` covers it with real TLS handshakes: an expired
  SVID fails the handshake, a fresh one pushed through the injected stream is what new handshakes
  then present, and an ended stream calls the stream-end handler.
- See bug #8 above for the two real findings from building this: `fetchX509SVID({})`'s
  zero-argument gotcha, and why `app.inject()` cannot exercise `socket.authorized`/
  `getPeerCertificate()` at all (needed a genuine `https.Server` + real `https.request()` calls
  with certs generated via `@peculiar/x509` — `spec/lib/spiffe-test-certs.ts`).
- **New tests**: `spec/behavior/spiffe-mtls.spec.ts` (6) — real TLS handshakes, not
  `app.inject()`: no client cert, a validly-CA-signed cert with no SPIFFE SAN, a valid SPIFFE cert
  from the wrong trust domain, a cert signed by an untrusted CA, a valid matching-trust-domain
  cert (reaches the real handler, denied for an unrelated reason — proving the mTLS check itself
  passed), and confirmation the check is a no-op when `tls`/`spiffeTrustDomain` are omitted. Full
  suite: 234 tests across 24 files, all passing; zero regressions.

## Bounded restart-lock release

- **The hang** (I-0029, cause recorded as I-0039): on a signet bundle change, `src/server.ts`
  took the restart lock, closed the app, and awaited `lock.release()`, which never resolved.
  `@bytepunx/signet-client` 0.9.0's `Lock.release()` half-closes the lock stream and waits for
  the server to end it, but signet's `holdLock` ends the stream only when the RPC's context is
  cancelled, and a half-close does not cancel it. Tower stayed up with its port closed until the
  liveness probe sent SIGTERM, about 25s later; the SIGTERM branch then exited at once through the
  already settled `closeOnce()`, which is why `app.close()` was not the step that hung.
- **The fix**: `shutDownForRestart` (`src/lib/restart-on-bundle-change.ts`) closes the app, then
  races `lock.release()` against `RESTART_LOCK_RELEASE_TIMEOUT_MS` (2s), logging `info` with
  `elapsed_ms` when the release ends and `warn` with `elapsed_ms` and `timeout_ms` when the timeout
  wins (or `err` when the release fails). `server.ts` then exits; the exit closes the connection
  to signet, which cancels the RPC, and signet frees the lock at once.
- **New tests**: `spec/behavior/restart-on-bundle-change.spec.ts` (5) drives signet-client's real
  `Lock` (`acquireLockWithStream`) over a fake stream that, like signet's server, answers
  `ACQUIRED` and never ends after `closeSend()`: `lock.release()` alone does not settle (the
  reproduction), `shutDownForRestart` returns within its bound and warns, a stream that ends on
  release logs `info` only, a failed release warns without throwing, and the app closes before the
  release.

## Restart supervisor

- **The back-off** (I-0041): each restart-lock exit ended the container, since `node dist/server.js`
  was PID 1. The kubelet restarts a container under `restartPolicy: Always`, but backs off from the
  second exit within 10 minutes, so a second bundle change soon after the first left tower down
  about 10s longer.
- **The fix**: the image's `CMD` is `dist/restart-supervisor.js` (`src/restart-supervisor.ts`), which
  runs `dist/server.js` as a child. The restart branch of `server.ts` exits with
  `RESTART_EXIT_CODE` (75, from `src/lib/restart-on-bundle-change.ts`), and the supervisor starts
  the server again at once, logging `info` "server exited for a restart -- starting it again". Each
  restart is still a fresh process with a fresh bundle fetch (ADR-0004), but the container keeps
  running and its restart count does not change. Any other exit ends the container with the
  server's code (128 plus the signal's number when a signal killed it), so a crash still backs off.
  SIGTERM and SIGINT go on to the server, and the supervisor then exits with its code rather than
  starting it again. More than `RESTART_LIMIT` (5) restarts within `RESTART_WINDOW_MS` (60s) end
  the container with 75, leaving a restart loop to the kubelet's back-off.
- **New tests**: `spec/behavior/restart-supervisor.spec.ts` (10) drives `superviseServer`
  (`src/lib/restart-supervisor.ts`) over fake children: two restart exits in a row start the server
  three times and never end the container (the reproduction), a crash, a clean exit, and a kill
  end it with the right code, a forwarded signal stops the restarts, and the restart limit counts
  only the restarts within its window.

## Key rotation prunes from tower's record

- **The defect** (I-0025): `POST /operator/tenants/{tenantSlug}/rotate-keys` read portcullis's
  config with `GetServiceConfig` to decide what to prune. Signet refuses that RPC on the workload
  listener tower dials, so the read failed, the failure was logged and swallowed, and no rotation
  ever pruned. The spy fake answered `getConfig` happily, so the behaviour tier never saw it.
- **The fix** (ADR-0116): tower's signet client (`src/lib/signet-admin.ts`) has no config read.
  The tenant actor records each key generation tower writes to portcullis's config, and
  rotate-keys prunes from that record: a generation is past retention once the generation after
  it took effect longer ago than the window (`cookie.maxAge`, or 300s for internal keys), judged
  by `effectiveFrom`, never by `version`. Each removal is guarded by a `test`, so a document that
  differs from the record fails the prune whole and leaves both as they were. The removals name
  record indices, so an array that also holds a generation tower did not write, such as one from
  the harness's GitOps file, fails every prune's `test` and keeps all its generations: fail safe,
  but that array never prunes.
- **Tests**: the spy fake (`spec/lib/fakes.ts`) has no `getConfig` either, applies `test` by
  value, and fails the whole patch on a mismatch; assertions read its document with
  `peekConfig`. `spec/behavior/rotate-keys.spec.ts` seeds the record and the document alike:
  a recorded stale generation is pruned with no read (the reproduction), a generation superseded
  inside the window is kept whatever its age, a mismatched document fails the prune and leaves the
  record alone. `spec/behavior/provisioning.spec.ts` rotates identity-hash right after provisioning
  and keeps generation 1. `spec/behavior/signet-admin.spec.ts` checks the client never calls
  `GetServiceConfig`.

## Health, readiness, and slow requests

- **The stall** (I-0051): after its post-provisioning restart, tower's first
  `POST /identities/resolve` did not answer within portcullis's 5s `RESOLVE_TIMEOUT`, so the
  golden-path login got 500, while tower's TCP probes called it ready. consequent creates a type's
  search adapter on the first `find()` of that type in a process, and consequent-postgres's adapter
  runs DDL for it (`CREATE TABLE`/`INDEX IF NOT EXISTS identity_search`, `CREATE OR REPLACE
  FUNCTION set_identity_search_fields`), so that first resolve ran DDL and waited on any lock it
  met.
- **What tower exposes**:
  - `GET /_health`: 200 `{status: 'ok'}` while the process serves HTTP; touches no data store.
  - `GET /_ready`: 200 `{status: 'ok'}` when every dependency check passes, else 503
    `{status: 'unavailable', failed: [...]}` naming the checks that failed, logged at `warn`.
    The checks (`src/lib/readiness.ts`) are each bounded by `READINESS_CHECK_TIMEOUT_MS` (2s, below
    portcullis's 5s): `consequent` reads `identity_search` on consequent-postgres's own pool, under
    a `statement_timeout`, and `contacts` runs `SELECT 1` on tower's contacts pool. Neither route
    needs a token or a client certificate.
  - The warm-up: `src/server.ts` runs `find('identity')` for a hash no identity has before
    `app.listen`, so the identity search adapter's DDL runs before the port opens, not on the first
    resolve.
  - The slow-request line: a request still open after 2s logs one `warn` `slow request` line with
    the route, the elapsed time, and the result and duration of a readiness check run then, so the
    next stall says whether Postgres answered.
- **New tests**: `spec/behavior/health.spec.ts` covers both routes with fake checks, including one
  that never settles (503 within the bound), and the SQL `tableReadCheck` sends.
  `spec/integration/readiness.integration.spec.ts` holds an `ACCESS EXCLUSIVE` lock on
  `identity_search` from a second connection: `POST /identities/resolve` has not answered after
  5s, the reproduction, while `/_ready` answers 503 naming `consequent` within its bound; once the
  lock is released `/_ready` answers 200 and the resolve completes. It also shows that the warm-up
  creates `identity_search` before any resolve.
