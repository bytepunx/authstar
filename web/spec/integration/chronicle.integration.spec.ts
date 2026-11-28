import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { createFakeChronicleServer, type RecordedRequest } from '../fixtures/fake-chronicle-server'
import { ChronicleRequestError, createChronicleClient } from '../../src/lib/server/clients/chronicle'

// Integration tier: web's real chronicle client against a real HTTP server,
// proving it forwards the session's internal JWT as a bearer token, builds
// each report's path and query, and parses what chronicle answers.

describe('chronicle client -- integration (real HTTP client against a real server)', () => {
	let server: Server
	let baseUrl: string
	const internalJwt = 'session-internal-jwt'

	beforeAll(async () => {
		server = createFakeChronicleServer()
		await new Promise<void>((resolve) => server.listen(0, resolve))
		const { port } = server.address() as AddressInfo
		baseUrl = `http://127.0.0.1:${port}`
	})

	afterAll(async () => {
		await new Promise<void>((resolve) => server.close(() => resolve()))
	})

	afterEach(async () => {
		await fetch(`${baseUrl}/__reset`, { method: 'POST' })
	})

	async function recorded(): Promise<RecordedRequest[]> {
		return (await (await fetch(`${baseUrl}/__requests`)).json()) as RecordedRequest[]
	}

	function client(authorization: string | null = internalJwt) {
		return createChronicleClient({ baseUrl, authorization, fetch })
	}

	it('getActiveUsers sends the internal JWT and parses the active-users report', async () => {
		const report = await client().getActiveUsers('acme', {
			from: '2026-11-01',
			to: '2026-11-30',
			granularity: 'week',
			application: 'demo-app',
		})

		expect(report.granularity).toBe('week')
		expect(report.buckets).toEqual([
			{ bucket: '2026-11-01', uniqueUsers: 12 },
			{ bucket: '2026-11-02', uniqueUsers: 15 },
			{ bucket: '2026-11-03', uniqueUsers: 9 },
		])
		expect(await recorded()).toEqual([
			{
				path: '/tenants/acme/analytics/reports/active-users',
				query: { from: '2026-11-01', to: '2026-11-30', granularity: 'week', application: 'demo-app' },
				authorization: `Bearer ${internalJwt}`,
			},
		])
	})

	it('getActiveUsers leaves the application out of the query when none is given', async () => {
		await client().getActiveUsers('acme', { from: '2026-11-01', to: '2026-11-30', granularity: 'day' })
		const [request] = await recorded()
		expect(request.query).toEqual({ from: '2026-11-01', to: '2026-11-30', granularity: 'day' })
	})

	it('getAuthFunnel sends the internal JWT and parses the auth-funnel report', async () => {
		const report = await client().getAuthFunnel('acme', { from: '2026-11-01', to: '2026-11-30' })

		expect(report.byProvider).toEqual([
			{ idp: 'google', succeeded: 40, failed: 3 },
			{ idp: 'github', succeeded: 22, failed: 5 },
		])
		expect(report.failureReasons).toHaveLength(2)
		expect(report.signupConversion.logins).toBe(62)
		expect(report.inviteRedemptions.count).toBe(2)
		expect(await recorded()).toEqual([
			{
				path: '/tenants/acme/analytics/reports/auth-funnel',
				query: { from: '2026-11-01', to: '2026-11-30' },
				authorization: `Bearer ${internalJwt}`,
			},
		])
	})

	it('raises a ChronicleRequestError naming the route and status when chronicle fails', async () => {
		await fetch(`${baseUrl}/__fail?status=503`, { method: 'POST' })
		const failure = client().getAuthFunnel('acme', { from: '2026-11-01', to: '2026-11-30' })
		await expect(failure).rejects.toBeInstanceOf(ChronicleRequestError)
		await expect(failure).rejects.toMatchObject({
			status: 503,
			message: 'chronicle: GET /tenants/acme/analytics/reports/auth-funnel -> 503',
		})
	})

	it('sends no authorization header without a session token, which chronicle refuses', async () => {
		await expect(
			client(null).getActiveUsers('acme', { from: '2026-11-01', to: '2026-11-30', granularity: 'day' }),
		).rejects.toMatchObject({ status: 401 })
		const [request] = await recorded()
		expect(request.authorization).toBeNull()
	})
})
