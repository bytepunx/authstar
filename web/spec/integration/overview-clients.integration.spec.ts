import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { createFakeKeepServer } from '../fixtures/fake-keep-server'
import { createFakeTowerServer } from '../fixtures/fake-tower-server'
import { createKeepClient, KeepRequestError } from '../../src/lib/server/clients/keep'
import { createTowerClient, TowerRequestError, type ActivityEntry } from '../../src/lib/server/clients/tower'

// The Overview's keep and tower reads over real HTTP: the revenue summary
// (keep) and the activity feed (tower), each with the session's internal
// JWT forwarded as a bearer token.

async function listen(server: Server): Promise<string> {
	await new Promise<void>((resolve) => server.listen(0, resolve))
	const { port } = server.address() as AddressInfo
	return `http://127.0.0.1:${port}`
}

async function close(server: Server): Promise<void> {
	await new Promise<void>((resolve) => server.close(() => resolve()))
}

async function post(url: string, body: unknown): Promise<void> {
	await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
}

function entry(n: number, overrides: Partial<ActivityEntry> = {}): ActivityEntry {
	return {
		timestamp: `2026-01-0${n}T00:00:00.000Z`,
		actorType: 'account',
		actorId: `acct-${n}`,
		eventType: 'account.created',
		summary: 'Account created',
		actingAs: null,
		...overrides,
	}
}

describe('keep revenue summary -- integration (real HTTP client against a real server)', () => {
	let server: Server
	let baseUrl: string

	beforeAll(async () => {
		server = createFakeKeepServer()
		baseUrl = await listen(server)
	})
	afterAll(() => close(server))
	afterEach(() => post(`${baseUrl}/__reset`, {}))

	it('forwards the bearer token and parses the summary', async () => {
		const summary = { mrr: 4900, activeCount: 2, byStatus: { active: 2, past_due: 1 }, byPlan: { Growth: 3 } }
		await post(`${baseUrl}/__seed/revenue-summary`, { tenant: 'acme', summary })
		const keep = createKeepClient({ baseUrl, authorization: 'session-internal-jwt', fetch })

		await expect(keep.getRevenueSummary('acme')).resolves.toEqual(summary)

		const seen = await (await fetch(`${baseUrl}/__last-request`)).json()
		expect(seen).toEqual({ method: 'GET', path: '/tenants/acme/revenue-summary', authorization: 'Bearer session-internal-jwt' })
	})

	it('throws KeepRequestError with the status when keep fails', async () => {
		await post(`${baseUrl}/__fail`, { method: 'GET', path: '/tenants/acme/revenue-summary', status: 503 })
		const keep = createKeepClient({ baseUrl, authorization: 'session-internal-jwt', fetch })

		const error = await keep.getRevenueSummary('acme').catch((err: unknown) => err)
		expect(error).toBeInstanceOf(KeepRequestError)
		expect((error as KeepRequestError).status).toBe(503)
	})
})

describe('tower activity feed -- integration (real HTTP client against a real server)', () => {
	let server: Server
	let baseUrl: string

	beforeAll(async () => {
		server = createFakeTowerServer()
		baseUrl = await listen(server)
	})
	afterAll(() => close(server))
	afterEach(() => post(`${baseUrl}/__reset`, {}))

	it('forwards the bearer token, sends the limit, and parses the page with its acting-as label', async () => {
		const entries = [entry(3, { actingAs: 'operator-1', summary: "Role 'admin' granted (tenant-wide)" }), entry(2), entry(1)]
		await post(`${baseUrl}/__seed/activity`, { tenant: 'acme', entries })
		const tower = createTowerClient({ baseUrl, authorization: 'session-internal-jwt', fetch })

		await expect(tower.listActivity('acme', { limit: 2 })).resolves.toEqual({ data: entries.slice(0, 2), nextCursor: '2' })

		const seen = await (await fetch(`${baseUrl}/__last-request`)).json()
		expect(seen).toEqual({
			method: 'GET',
			path: '/tenants/acme/activity',
			search: '?limit=2',
			authorization: 'Bearer session-internal-jwt',
		})
	})

	it('pages on with the cursor tower answered', async () => {
		const entries = [entry(3), entry(2), entry(1)]
		await post(`${baseUrl}/__seed/activity`, { tenant: 'acme', entries })
		const tower = createTowerClient({ baseUrl, authorization: 'session-internal-jwt', fetch })

		await expect(tower.listActivity('acme', { limit: 2, cursor: '2' })).resolves.toEqual({ data: [entries[2]], nextCursor: null })
	})

	it('sends no query string without options', async () => {
		const tower = createTowerClient({ baseUrl, authorization: 'session-internal-jwt', fetch })

		await expect(tower.listActivity('acme')).resolves.toEqual({ data: [], nextCursor: null })
		const seen = await (await fetch(`${baseUrl}/__last-request`)).json()
		expect(seen.search).toBe('')
	})

	it('throws TowerRequestError with the status when tower fails', async () => {
		await post(`${baseUrl}/__fail`, { method: 'GET', path: '/tenants/acme/activity', status: 500 })
		const tower = createTowerClient({ baseUrl, authorization: 'session-internal-jwt', fetch })

		const error = await tower.listActivity('acme').catch((err: unknown) => err)
		expect(error).toBeInstanceOf(TowerRequestError)
		expect((error as TowerRequestError).status).toBe(500)
	})
})
