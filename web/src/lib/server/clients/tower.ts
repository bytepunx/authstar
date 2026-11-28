// Server-side tower client -- every call `_admin`'s Applications screens
// (Story 003) make against tower's application routes (tower Story 004),
// forwarding the same internal JWT the request itself carried, per Story
// 001 ("`web` calls tower ... exclusively server-side ... using the
// forwarded internal JWT"). Injected onto `event.locals.clients.tower` in
// hooks.server.ts (real HTTP) so route code never imports this factory
// directly -- behavior-tier tests substitute a fake object satisfying this
// same interface instead, integration-tier tests point `baseUrl` at a real
// (fake) HTTP server and exercise this file's actual fetch/parsing code.

export interface ApplicationSummary {
	slug: string
	name: string
	hosts: string[]
	status: 'active' | 'suspended' | 'deleted'
}

export interface UsageCredentialSummary {
	credentialId: string
	status: 'active' | 'revoked'
	createdAt: string
}

export interface ApplicationDetail {
	slug: string
	name: string
	status: 'active' | 'suspended' | 'deleted'
	hosts: string[]
	primaryHost: string
	publicUrl: string
	upstream: {
		baseUrl: string
		prefixRoutes: string[]
		timeout: number
	}
	cors: {
		allowedOrigins: string[]
	}
	exemptPaths: string[]
	loginUrl: string
	exposedProviders: string[]
	usageCredentials: UsageCredentialSummary[]
}

export interface ApplicationInput {
	slug: string
	name: string
	hosts: string[]
	primaryHost: string
	upstream: {
		baseUrl: string
		prefixRoutes: string[]
		timeout: number
	}
	cors: {
		allowedOrigins: string[]
	}
	exemptPaths: string[]
	exposedProviders: string[]
}

export interface ApplicationUpdateInput {
	name?: string
	hosts?: string[]
	primaryHost?: string
	upstream?: {
		baseUrl: string
		prefixRoutes: string[]
		timeout: number
	}
	cors?: {
		allowedOrigins: string[]
	}
	exemptPaths?: string[]
	exposedProviders?: string[]
	status?: 'active' | 'suspended' | 'deleted'
}

// ADR 0100 (design/adrs/0100-organization-membership-and-open-role-
// catalog.md, supersedes ADR 0090). `grantedRoles`/`seatLimit` are
// populated only by keep's entitlement events, never by any route here
// directly -- read-only in this client, same as tower itself treats them.
export interface Organization {
	organizationId: string
	tenant: string
	name: string
	grantedRoles: Array<{ application: string; role: string }>
	seatLimit: number | null
	// design/adrs/0101-api-keys.md -- same keep entitlement pipeline as
	// `seatLimit` above.
	apiKeyLimit: number | null
	apiKeyRateLimit: ApiKeyRateLimit | null
}

// One (account, organization) membership record -- the roster
// `listOrganizationMembers` returns. `roles` is the open, catalog-
// validated org-role vocabulary (`listOrganizationRoleCatalog`), always
// including 'member'; `successorAccountId` is only meaningful while
// 'manager' is among `roles`, and is self-service-only in tower (no
// tenant-admin override -- "a manager cannot set another manager's
// successor" -- this admin surface can view who's designated, never
// change it).
export interface OrganizationMembership {
	membershipId: string
	tenant: string
	accountId: string
	organizationId: string
	roles: string[]
	successorAccountId: string | null
}

export interface OrganizationRoleDefinition {
	name: string
	scope: 'organization'
	status: 'active' | 'retired'
	description?: string
}

export interface OrganizationInvite {
	token: string
	tenant: string
	contactId: string
	organizationId: string | null
	organizationRole: string | null
	status: 'pending' | 'accepted' | 'revoked' | 'expired'
	createdAt: string
	expiresAt: string | null
}

// design/adrs/0101-api-keys.md's own `RoleGrant` shape (tower's
// account_actor.ts) -- `scope: 'tenant'` grants apply to every application,
// `{application}` grants apply to just that one. Used here only for the
// "which roles can I currently grant to a key" checklist -- callers filter
// this list down to the one application a key-creation form is for
// themselves (`filterRolesForApplication`'s own client-side equivalent),
// same reasoning tower's own `/enrich` filters for.
export interface AccountRoleGrant {
	name: string
	scope: 'tenant' | { application: string }
}

// The subset of tower's `account` actor's own fields this admin surface
// needs to read -- `GET .../accounts/{accountId}` is self-accessible
// (`requireSelfOrPermission`), so an ordinary logged-in account can fetch
// its own record this way, not just a tenant admin fetching someone else's.
export interface AccountDetail {
	accountId: string
	tenant: string
	status: 'active' | 'suspended' | 'deleted'
	grantedRoles: AccountRoleGrant[]
	apiKeyLimit: number | null
	apiKeyRateLimit: ApiKeyRateLimit | null
}

export interface ApiKeyRateLimit {
	requestsPerMinute: number
	burst?: number
}

// design/adrs/0101-api-keys.md. `grantedRoles` here is plain role-name
// strings (not `AccountRoleGrant`'s `{name, scope}` shape) -- a key is
// already pinned to one `application`, so no per-role scope wrapper is
// needed, matching tower's own `apiKeyActor` state shape exactly.
export interface ApiKeySummary {
	apiKeyId: string
	tenant: string
	application: string
	name: string
	owner: { account: string } | { organization: string }
	grantedRoles: string[]
	createdBy: string
	secretPreview: string
	status: 'active' | 'revoked'
	createdAt: string
}

// The one and only response shape that ever carries the full secret --
// returned once, at creation, by `create{Personal,Organization}ApiKey`
// alone. Every other call (list, and revoke's own response) uses
// `ApiKeySummary`, which never includes it.
export interface ApiKeyCreated extends ApiKeySummary {
	secret: string
}

export interface ApiKeyCreateInput {
	name: string
	grantedRoles: string[]
}

// tower's `GET /tenants/{tenantSlug}/activity` (ADR 0060), newest first.
// `actingAs` names the operator an operator-driven action was taken by,
// and is null otherwise.
export interface ActivityEntry {
	timestamp: string
	actorType: string
	actorId: string
	eventType: string
	summary: string
	actingAs: string | null
}

export interface ActivityPage {
	data: ActivityEntry[]
	/** Pass back as `cursor` for the next page; null on the last page. */
	nextCursor: string | null
}

export interface ListActivityOptions {
	/** Entries per page, 1 to 200; tower defaults to 50. */
	limit?: number
	cursor?: string
}

export class TowerRequestError extends Error {
	constructor(
		message: string,
		public readonly status: number,
		public readonly body?: unknown,
	) {
		super(message)
	}
}

export class TowerNotFoundError extends Error {}

export interface TowerClient {
	listApplications(tenantSlug: string): Promise<ApplicationSummary[]>
	getApplication(tenantSlug: string, slug: string): Promise<ApplicationDetail>
	createApplication(tenantSlug: string, input: ApplicationInput): Promise<ApplicationDetail>
	updateApplication(tenantSlug: string, slug: string, input: ApplicationUpdateInput): Promise<ApplicationDetail>
	deleteApplication(tenantSlug: string, slug: string): Promise<void>
	listProviders(tenantSlug: string): Promise<{ name: string; label: string }[]>
	issueUsageCredential(tenantSlug: string, slug: string): Promise<{ credentialId: string; secret: string }>
	revokeUsageCredential(tenantSlug: string, slug: string, credentialId: string): Promise<void>
	listOrganizations(tenantSlug: string): Promise<Organization[]>
	getOrganization(tenantSlug: string, organizationId: string): Promise<Organization>
	listOrganizationMembers(tenantSlug: string, organizationId: string): Promise<OrganizationMembership[]>
	listOrganizationRoleCatalog(tenantSlug: string): Promise<OrganizationRoleDefinition[]>
	grantOrganizationRole(tenantSlug: string, organizationId: string, accountId: string, role: string): Promise<OrganizationMembership>
	revokeOrganizationRole(tenantSlug: string, organizationId: string, accountId: string, role: string): Promise<OrganizationMembership>
	removeOrganizationMember(tenantSlug: string, organizationId: string, accountId: string): Promise<void>
	setOrganizationSuccessor(tenantSlug: string, organizationId: string, accountId: string, successorAccountId: string): Promise<OrganizationMembership>
	clearOrganizationSuccessor(tenantSlug: string, organizationId: string, accountId: string): Promise<OrganizationMembership>
	createOrganizationInvite(
		tenantSlug: string,
		organizationId: string,
		input: { contactId?: string; email?: string; organizationRole: string; expiresAt?: string | null },
	): Promise<OrganizationInvite>
	getAccount(tenantSlug: string, accountId: string): Promise<AccountDetail>
	createPersonalApiKey(tenantSlug: string, appSlug: string, input: ApiKeyCreateInput): Promise<ApiKeyCreated>
	listPersonalApiKeys(tenantSlug: string, appSlug: string): Promise<ApiKeySummary[]>
	revokePersonalApiKey(tenantSlug: string, appSlug: string, apiKeyId: string): Promise<void>
	createOrganizationApiKey(tenantSlug: string, organizationId: string, appSlug: string, input: ApiKeyCreateInput): Promise<ApiKeyCreated>
	listOrganizationApiKeys(tenantSlug: string, organizationId: string, appSlug: string): Promise<ApiKeySummary[]>
	revokeOrganizationApiKey(tenantSlug: string, organizationId: string, appSlug: string, apiKeyId: string): Promise<void>
	/** One page of the tenant's activity feed, newest first; needs `activity:read`. */
	listActivity(tenantSlug: string, options?: ListActivityOptions): Promise<ActivityPage>
}

export interface CreateTowerClientOptions {
	baseUrl: string
	authorization: string | null
	fetch: typeof globalThis.fetch
}

export function createTowerClient(options: CreateTowerClientOptions): TowerClient {
	const { baseUrl, authorization, fetch: fetchImpl } = options

	async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
		const response = await fetchImpl(`${baseUrl}${path}`, {
			method,
			headers: {
				'content-type': 'application/json',
				...(authorization ? { authorization: `Bearer ${authorization}` } : {}),
			},
			body: body === undefined ? undefined : JSON.stringify(body),
		})

		if (response.status === 404) {
			throw new TowerNotFoundError(`tower: ${method} ${path} -> 404`)
		}
		if (!response.ok) {
			let parsedBody: unknown
			try {
				parsedBody = await response.json()
			} catch {
				parsedBody = undefined
			}
			throw new TowerRequestError(`tower: ${method} ${path} -> ${response.status}`, response.status, parsedBody)
		}
		if (response.status === 204) {
			return undefined as T
		}
		return (await response.json()) as T
	}

	return {
		listApplications(tenantSlug) {
			return request('GET', `/tenants/${tenantSlug}/applications`)
		},
		getApplication(tenantSlug, slug) {
			return request('GET', `/tenants/${tenantSlug}/applications/${slug}`)
		},
		createApplication(tenantSlug, input) {
			return request('POST', `/tenants/${tenantSlug}/applications`, input)
		},
		updateApplication(tenantSlug, slug, input) {
			return request('PATCH', `/tenants/${tenantSlug}/applications/${slug}`, input)
		},
		async deleteApplication(tenantSlug, slug) {
			await request('DELETE', `/tenants/${tenantSlug}/applications/${slug}`)
		},
		listProviders(tenantSlug) {
			return request('GET', `/tenants/${tenantSlug}/providers`)
		},
		issueUsageCredential(tenantSlug, slug) {
			return request('POST', `/tenants/${tenantSlug}/applications/${slug}/usage-credentials`)
		},
		async revokeUsageCredential(tenantSlug, slug, credentialId) {
			await request('DELETE', `/tenants/${tenantSlug}/applications/${slug}/usage-credentials/${credentialId}`)
		},
		listOrganizations(tenantSlug) {
			return request('GET', `/tenants/${tenantSlug}/organizations`)
		},
		getOrganization(tenantSlug, organizationId) {
			return request('GET', `/tenants/${tenantSlug}/organizations/${organizationId}`)
		},
		listOrganizationMembers(tenantSlug, organizationId) {
			return request('GET', `/tenants/${tenantSlug}/organizations/${organizationId}/members`)
		},
		listOrganizationRoleCatalog(tenantSlug) {
			return request('GET', `/tenants/${tenantSlug}/role-definitions?scope=organization&status=active`)
		},
		grantOrganizationRole(tenantSlug, organizationId, accountId, role) {
			return request('POST', `/tenants/${tenantSlug}/organizations/${organizationId}/members/${accountId}/roles`, { role })
		},
		revokeOrganizationRole(tenantSlug, organizationId, accountId, role) {
			return request('DELETE', `/tenants/${tenantSlug}/organizations/${organizationId}/members/${accountId}/roles/${encodeURIComponent(role)}`)
		},
		async removeOrganizationMember(tenantSlug, organizationId, accountId) {
			await request('DELETE', `/tenants/${tenantSlug}/organizations/${organizationId}/members/${accountId}`)
		},
		setOrganizationSuccessor(tenantSlug, organizationId, accountId, successorAccountId) {
			return request('PUT', `/tenants/${tenantSlug}/organizations/${organizationId}/members/${accountId}/successor`, { successorAccountId })
		},
		clearOrganizationSuccessor(tenantSlug, organizationId, accountId) {
			return request('DELETE', `/tenants/${tenantSlug}/organizations/${organizationId}/members/${accountId}/successor`)
		},
		createOrganizationInvite(tenantSlug, organizationId, input) {
			return request('POST', `/tenants/${tenantSlug}/organizations/${organizationId}/invites`, input)
		},
		getAccount(tenantSlug, accountId) {
			return request('GET', `/tenants/${tenantSlug}/accounts/${accountId}`)
		},
		createPersonalApiKey(tenantSlug, appSlug, input) {
			return request('POST', `/tenants/${tenantSlug}/applications/${appSlug}/api-keys`, input)
		},
		listPersonalApiKeys(tenantSlug, appSlug) {
			return request('GET', `/tenants/${tenantSlug}/applications/${appSlug}/api-keys`)
		},
		async revokePersonalApiKey(tenantSlug, appSlug, apiKeyId) {
			await request('DELETE', `/tenants/${tenantSlug}/applications/${appSlug}/api-keys/${apiKeyId}`)
		},
		createOrganizationApiKey(tenantSlug, organizationId, appSlug, input) {
			return request('POST', `/tenants/${tenantSlug}/organizations/${organizationId}/applications/${appSlug}/api-keys`, input)
		},
		listOrganizationApiKeys(tenantSlug, organizationId, appSlug) {
			return request('GET', `/tenants/${tenantSlug}/organizations/${organizationId}/applications/${appSlug}/api-keys`)
		},
		async revokeOrganizationApiKey(tenantSlug, organizationId, appSlug, apiKeyId) {
			await request('DELETE', `/tenants/${tenantSlug}/organizations/${organizationId}/applications/${appSlug}/api-keys/${apiKeyId}`)
		},
		listActivity(tenantSlug, options = {}) {
			const query = new URLSearchParams()
			if (options.limit !== undefined) query.set('limit', String(options.limit))
			if (options.cursor !== undefined) query.set('cursor', options.cursor)
			const suffix = query.size > 0 ? `?${query}` : ''
			return request('GET', `/tenants/${tenantSlug}/activity${suffix}`)
		},
	}
}
