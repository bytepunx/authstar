import { createServer, type IncomingMessage, type ServerResponse, type Server } from 'node:http'
import type { RevenueSummary } from '../../src/lib/server/clients/keep'

// A small, real HTTP stand-in for keep's billing reads, after
// fake-tower-server.ts: plain `node:http`, so the integration tier proves
// web's keep client (src/lib/server/clients/keep.ts) over a real socket.
// It serves only what the Overview reads, `GET /tenants/:tenant/revenue-summary`.

const EMPTY_SUMMARY: RevenueSummary = { mrr: 0, activeCount: 0, byStatus: {}, byPlan: {} }

export function createFakeKeepServer(): Server {
	const summaries = new Map<string, RevenueSummary>()
	const failures = new Map<string, number>()
	let lastRequest: { method: string; path: string; authorization: string | null } | null = null

	function send(res: ServerResponse, status: number, body?: unknown) {
		res.writeHead(status, { 'content-type': 'application/json' })
		res.end(body === undefined ? undefined : JSON.stringify(body))
	}

	async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
		const chunks: Buffer[] = []
		for await (const chunk of req) chunks.push(chunk as Buffer)
		const raw = Buffer.concat(chunks).toString('utf8')
		return raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
	}

	return createServer(async (req, res) => {
		const url = new URL(req.url ?? '/', 'http://fake-keep.local')
		const segments = url.pathname.split('/').filter(Boolean)

		// Test-only: reset in-memory state between tests.
		if (req.method === 'POST' && url.pathname === '/__reset') {
			summaries.clear()
			failures.clear()
			lastRequest = null
			send(res, 204)
			return
		}

		// Test-only: what one tenant's revenue summary answers.
		if (req.method === 'POST' && url.pathname === '/__seed/revenue-summary') {
			const body = (await readJsonBody(req)) as { tenant?: string; summary?: RevenueSummary }
			summaries.set(String(body.tenant ?? ''), body.summary ?? EMPTY_SUMMARY)
			send(res, 204)
			return
		}

		// Test-only: make one route answer `status` until the next `/__reset`.
		if (req.method === 'POST' && url.pathname === '/__fail') {
			const body = (await readJsonBody(req)) as { method?: string; path?: string; status?: number }
			failures.set(`${String(body.method ?? 'GET').toUpperCase()} ${String(body.path ?? '')}`, Number(body.status ?? 500))
			send(res, 204)
			return
		}

		// Test-only: the method, path, and Authorization header of the last
		// request outside `/__*`.
		if (req.method === 'GET' && url.pathname === '/__last-request') {
			send(res, 200, lastRequest)
			return
		}

		lastRequest = { method: req.method ?? 'GET', path: url.pathname, authorization: req.headers.authorization ?? null }

		const failStatus = failures.get(`${req.method} ${url.pathname}`)
		if (failStatus !== undefined) {
			send(res, failStatus, { error: 'fake keep failure' })
			return
		}

		if (req.method === 'GET' && segments[0] === 'tenants' && segments[1] && segments[2] === 'revenue-summary' && segments.length === 3) {
			send(res, 200, summaries.get(segments[1]) ?? EMPTY_SUMMARY)
			return
		}

		send(res, 404, { error: 'not found' })
	})
}
