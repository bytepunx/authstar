// Per design/stories/tower/001-actor-definitions.md and
// design/stories/tower/011-tenant-management-and-key-rotation.md.
//
// `applications`/`providers` (the aggregateFrom-embedded arrays) were
// originally left unpopulated -- Story 012 (tenant creation/provisioning,
// ADR 0067) now populates them via `add-application`/`add-provider`, but
// deliberately *not* through consequent's own cross-actor `aggregateFrom`
// event-routing mechanism (declared on `actor.aggregateFrom` below only to
// keep the shape matching Story 001 exactly). That mechanism (see
// `consequent/dist/manager.js`'s `getSourceIds`/`onActor`) infers actor
// *ids* to aggregate from state fields it never gets a chance to see here
// (this command runs against `tenant` itself, before any child id exists)
// and is undocumented enough in practice that hand-rolling a plain
// `tenant.add-application` event that both creates the child `application`
// actor (via a direct `consequent.handle` call in the route/orchestration
// layer, see `src/routes/provisioning.ts`) and appends a lightweight
// reference into this actor's own array is a safer, equally-correct
// substitute for this pilot slice -- explicitly a scope trade-off, not an
// oversight.
export interface TenantCookie {
  domain: string
  path: string
  maxAge: number
  httpOnly: true
  secure: boolean
}

export interface TenantBranding {
  name: string
  logoUrl: string
  primaryColor: string
}

export interface TenantApplicationRef {
  slug: string
  name: string
}

export interface TenantProviderRef {
  name: string
}

// The generations arrays tower writes into portcullis's config for a tenant
// (ADR 0028/0088), one per key purpose.
export type KeyGenerationsField = 'sessionKeyGenerations' | 'internalKeyGenerations' | 'identityHashKeyGenerations'

export const KEY_GENERATIONS_FIELDS: readonly KeyGenerationsField[] = [
  'sessionKeyGenerations', 'internalKeyGenerations', 'identityHashKeyGenerations',
]

// One generation as tower wrote it to portcullis's config.
export interface KeyGeneration {
  version: number
  effectiveFrom: string
}

export type TenantKeyGenerations = Record<KeyGenerationsField, KeyGeneration[]>

// The generations tower recorded for `field`, in the order it appended them;
// empty for a tenant whose state predates the record.
export function recordedKeyGenerations(tenant: Pick<TenantState, 'keyGenerations'>, field: KeyGenerationsField): KeyGeneration[] {
  return tenant.keyGenerations?.[field] ?? []
}

function emptyKeyGenerations(): TenantKeyGenerations {
  return { sessionKeyGenerations: [], internalKeyGenerations: [], identityHashKeyGenerations: [] }
}

export interface TenantState {
  slug: string
  name: string
  // ADR 0091/0093: the tenant's own, globally-unique domain -- routing/
  // cookie/JWKS hostnames are all built from this, not from the slug + a
  // shared installation-wide baseDomain (that convention couldn't cover an
  // arbitrary number of tenants; see ADR 0091 for why). Null means
  // domain-pending (ADR 0093) -- the tenant exists but nothing that needs a
  // real hostname (the `_admin` application, portcullis registration, the
  // first-admin invite) has run yet.
  domain: string | null
  // ADR 0023/0093: the deterministic contactId (never the raw email) for
  // whoever should receive the first-admin invite -- resolved once, at
  // creation, so the domain-pending completion step doesn't need the
  // caller to resupply an email it already gave once.
  adminContactId: string
  status: 'active' | 'suspended' | 'deleted'
  cookie: TenantCookie
  branding: TenantBranding
  applications: TenantApplicationRef[]
  providers: TenantProviderRef[]
  createdAt: string
  createdBy: string
  // Story 012/ADR 0067: flips true only after all four provisioning
  // secrets (session key, internal key, identity-hash-key generation 1,
  // contact-hash-pepper) have been successfully pushed to signet -- lets a
  // retried `POST /tenants` for an already-created slug skip re-pushing
  // (and re-randomizing) secrets it already provisioned. Not present on
  // Story 011's original shape; additive.
  secretsProvisioned: boolean
  // ADR 0091: flips true once this tenant's full config (cookie/jwt/
  // providers/identityHashKeyGenerations/applications) has been pushed to
  // portcullis's bundle via signetAdmin.patchConfig -- same
  // retry-skips-redundant-work reasoning as secretsProvisioned above.
  portcullisRegistered: boolean
  // The key generations tower has written to portcullis's config for this
  // tenant, per generations field, in the order tower appended them. Tower
  // never reads portcullis's config (signet refuses GetServiceConfig on the
  // workload listener, I-0025), so rotation prunes from this record. A
  // generation tower did not write, such as one from the integration
  // harness's GitOps file, is not here.
  keyGenerations: TenantKeyGenerations
}

interface RecordKeyGenerationCommand {
  field: KeyGenerationsField
  version: number
  effectiveFrom: string
}

interface PruneKeyGenerationsCommand {
  field: KeyGenerationsField
  versions: number[]
}

interface CreateCommand {
  slug: string
  name: string
  domain: string | null
  cookieDomain: string
  adminContactId: string
  createdBy: string
}

interface SetDomainCommand {
  domain: string
}

interface UpdateCommand {
  name?: string
  cookie?: Partial<Pick<TenantCookie, 'domain' | 'path' | 'maxAge' | 'secure'>>
}

interface SuspendCommand {
  status: 'suspended'
}

interface AddApplicationCommand {
  slug: string
  name: string
}

interface AddProviderCommand {
  name: string
}

interface MarkSecretsProvisionedCommand {}

interface MarkPortcullisRegisteredCommand {}

function create(_tenant: TenantState, command: CreateCommand) {
  return {
    type: 'tenant.created',
    slug: command.slug,
    name: command.name,
    domain: command.domain,
    cookieDomain: command.cookieDomain,
    adminContactId: command.adminContactId,
    createdBy: command.createdBy,
  }
}

// ADR 0093: only reachable while the tenant is still domain-pending --
// domains are immutable once set in this pass, no re-pointing.
function domainNotYetSet(tenant: TenantState) {
  return tenant.domain === null
}

function setDomain(_tenant: TenantState, command: SetDomainCommand) {
  return { type: 'tenant.domain-set', domain: command.domain }
}

function rejectDomainAlreadySet() {
  return Promise.reject(new Error('tenant already has a domain set'))
}

function update(_tenant: TenantState, command: UpdateCommand) {
  return {
    type: 'tenant.updated',
    name: command.name,
    cookie: command.cookie,
  }
}

// `active -> suspended` only -- `suspended -> active` and any transition to
// `deleted` are structurally unreachable through this actor's own command
// surface at all, not merely rejected by a permission check (ADR 0062).
// Reactivation is a *different* command (`reactivate`), reachable only via
// the operator route -- not implemented in this pilot slice.
function isActive(tenant: TenantState) {
  return tenant.status === 'active'
}

function suspend(_tenant: TenantState, _command: SuspendCommand) {
  return { type: 'tenant.suspended' }
}

// Must reject via a rejected promise, not a synchronous `throw` --
// consequent's own `processCommand` only wraps the handler's *return value*
// in `Promise.resolve(...).then(onSuccess, onError)` (apply.ts); a
// synchronous throw happens before that promise chain is even established
// and breaks the actor's command queue instead of producing a clean
// `{ rejected: true }` result. Confirmed directly against consequent's
// source after a real hang in this pilot's own tests -- not a hypothetical.
function rejectSuspend() {
  return Promise.reject(new Error('tenant must be active to be suspended'))
}

// `_admin`'s own auto-provisioning (ADR 0067, `routes/provisioning.ts`)
// only ever calls this once per tenant -- guarded by its own
// fetch-before-create check on the `application` actor itself, so this
// command never sees a second call for the same slug from that path, and
// the reject-on-duplicate guard below never fires for it. For
// `routes/applications.ts`'s general creation route, Story 004 wants a real
// rejection ("Rejects if slug already exists under this tenant... checked
// against tenant.applications at command-handling time") rather than a
// silent no-op, so the check belongs on this command rather than only as a
// pre-check in the route.
//
// **Correction**: this guard alone is *not* actually race-free against
// concurrent creates, despite `consequent`'s per-actor command queue --
// confirmed directly against `dispatch.js`/`manager.js`, not assumed:
// `handle()` fetches+replays this actor's current state *before* entering
// the queue, so two concurrent `handle()` calls for the same tenant can
// each see the same pre-write `tenant.applications` and both pass this
// guard. Reproduced directly (10 concurrent duplicate-slug calls, all
// "succeeded"). `routes/applications.ts`'s own `appMutex` (see
// `src/lib/mutex.ts`) is what actually closes this, by serializing
// concurrent requests for the same tenant at the route layer before either
// ever reaches this command -- this guard is real defense-in-depth for a
// caller that bypasses the route (or a future one), not the sole
// correctness mechanism it was originally described as.
function slugNotTaken(tenant: TenantState, command: AddApplicationCommand) {
  return !tenant.applications.some((a) => a.slug === command.slug)
}

function addApplication(_tenant: TenantState, command: AddApplicationCommand) {
  return { type: 'tenant.application-added', slug: command.slug, name: command.name }
}

function rejectDuplicateApplication() {
  return Promise.reject(new Error('application slug already exists for this tenant'))
}

// Story 004: "Rejects if name already exists (active or removed) under
// this tenant -- a removed provider's name isn't reusable, since its key
// must stay a stable historical reference." `tenant.providers` is
// append-only (never pruned on removal, same as `tenant.applications`), so
// checking every entry ever added -- not just currently-active ones --
// correctly captures "active or removed" in one check.
function providerNameNotTaken(tenant: TenantState, command: AddProviderCommand) {
  return !tenant.providers.some((p) => p.name === command.name)
}

function addProvider(_tenant: TenantState, command: AddProviderCommand) {
  return { type: 'tenant.provider-added', name: command.name }
}

function rejectDuplicateProvider() {
  return Promise.reject(new Error('provider name already exists for this tenant'))
}

function markSecretsProvisioned(_tenant: TenantState, _command: MarkSecretsProvisionedCommand) {
  return { type: 'tenant.secrets-provisioned' }
}

function markPortcullisRegistered(_tenant: TenantState, _command: MarkPortcullisRegisteredCommand) {
  return { type: 'tenant.portcullis-registered' }
}

// Called after the patch that wrote the generation to portcullis's config
// succeeded, never before.
function recordKeyGeneration(_tenant: TenantState, command: RecordKeyGenerationCommand) {
  return {
    type: 'tenant.key-generation-recorded',
    field: command.field,
    version: command.version,
    effectiveFrom: command.effectiveFrom,
  }
}

// Called after the patch that removed the generations from portcullis's
// config succeeded, never before.
function pruneKeyGenerations(_tenant: TenantState, command: PruneKeyGenerationsCommand) {
  return { type: 'tenant.key-generations-pruned', field: command.field, versions: command.versions }
}

function created(tenant: TenantState, event: { slug: string, name: string, domain: string | null, cookieDomain: string, adminContactId: string, createdBy: string }) {
  tenant.slug = event.slug
  tenant.name = event.name
  tenant.domain = event.domain
  tenant.adminContactId = event.adminContactId
  tenant.status = 'active'
  tenant.cookie = {
    domain: event.cookieDomain,
    path: '/',
    maxAge: 604_800,
    httpOnly: true,
    secure: true,
  }
  tenant.branding = { name: '', logoUrl: '', primaryColor: '' }
  tenant.applications = []
  tenant.providers = []
  tenant.createdAt = new Date(0).toISOString() // replaced by consequent's own event timestamp on read
  tenant.createdBy = event.createdBy
  tenant.secretsProvisioned = false
}

function updated(tenant: TenantState, event: { name?: string, cookie?: Partial<TenantCookie> }) {
  if (event.name !== undefined) {
    tenant.name = event.name
  }
  if (event.cookie) {
    // `httpOnly` is never accepted here -- stays fixed at `true`, not a
    // configuration choice at all, not even for the operator (ADR 0062).
    tenant.cookie = { ...tenant.cookie, ...event.cookie, httpOnly: true }
  }
}

function suspended(tenant: TenantState) {
  tenant.status = 'suspended'
}

function applicationAdded(tenant: TenantState, event: { slug: string, name: string }) {
  if (tenant.applications.some((a) => a.slug === event.slug)) return
  tenant.applications = [...tenant.applications, { slug: event.slug, name: event.name }]
}

function providerAdded(tenant: TenantState, event: { name: string }) {
  if (tenant.providers.some((p) => p.name === event.name)) return
  tenant.providers = [...tenant.providers, { name: event.name }]
}

function secretsProvisioned(tenant: TenantState) {
  tenant.secretsProvisioned = true
}

function portcullisRegistered(tenant: TenantState) {
  tenant.portcullisRegistered = true
}

function domainSet(tenant: TenantState, event: { domain: string }) {
  tenant.domain = event.domain
}

function keyGenerationRecorded(tenant: TenantState, event: { field: KeyGenerationsField, version: number, effectiveFrom: string }) {
  const current = recordedKeyGenerations(tenant, event.field)
  if (current.some((g) => g.version === event.version)) return
  tenant.keyGenerations = {
    ...emptyKeyGenerations(),
    ...tenant.keyGenerations,
    [event.field]: [...current, { version: event.version, effectiveFrom: event.effectiveFrom }],
  }
}

function keyGenerationsPruned(tenant: TenantState, event: { field: KeyGenerationsField, versions: number[] }) {
  const pruned = new Set(event.versions)
  tenant.keyGenerations = {
    ...emptyKeyGenerations(),
    ...tenant.keyGenerations,
    [event.field]: recordedKeyGenerations(tenant, event.field).filter((g) => !pruned.has(g.version)),
  }
}

export default function tenantActor() {
  return {
    actor: {
      namespace: 'tower',
      type: 'tenant',
      identifiedBy: 'slug',
      searchableBy: ['status', 'domain'],
      aggregateFrom: ['application', 'provider'],
    },
    state: {
      slug: '',
      name: '',
      domain: null,
      adminContactId: '',
      status: 'active',
      cookie: { domain: '', path: '/', maxAge: 604_800, httpOnly: true, secure: true },
      branding: { name: '', logoUrl: '', primaryColor: '' },
      applications: [],
      providers: [],
      createdAt: '',
      createdBy: '',
      secretsProvisioned: false,
      portcullisRegistered: false,
      keyGenerations: emptyKeyGenerations(),
    },
    commands: {
      create,
      update,
      suspend: [
        { when: isActive, then: suspend },
        rejectSuspend,
      ],
      'add-application': [
        { when: slugNotTaken, then: addApplication },
        rejectDuplicateApplication,
      ],
      'add-provider': [
        { when: providerNameNotTaken, then: addProvider },
        rejectDuplicateProvider,
      ],
      'mark-secrets-provisioned': markSecretsProvisioned,
      'mark-portcullis-registered': markPortcullisRegistered,
      'set-domain': [
        { when: domainNotYetSet, then: setDomain },
        rejectDomainAlreadySet,
      ],
      'record-key-generation': recordKeyGeneration,
      'prune-key-generations': pruneKeyGenerations,
    },
    events: {
      created,
      updated,
      suspended,
      'application-added': applicationAdded,
      'provider-added': providerAdded,
      'secrets-provisioned': secretsProvisioned,
      'portcullis-registered': portcullisRegistered,
      'domain-set': domainSet,
      'key-generation-recorded': keyGenerationRecorded,
      'key-generations-pruned': keyGenerationsPruned,
    },
  }
}
