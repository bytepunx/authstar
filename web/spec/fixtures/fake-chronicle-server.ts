import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { fakeActiveUsersReport, fakeAuthFunnelReport } from './fake-chronicle-client'

// A small, real HTTP stand-in for chronicle's two reporting routes (ADR 0036),
// plain `node:http` like fake-tower-server.ts, so the integration tier proves
// web's chronicle client over a real socket: URL and query construction, the
// forwarded bearer token, JSON parsing, and status-code errors.
//
// Test-only routes:
// - `GET /__requests` answers every report request it has seen, each with its
//   path, query, and `authorization` header.
// - `POST /__fail?status=<n>` makes every report route answer that status.
// - `POST /__reset` clears both.

export interface RecordedRequest {
	path: string
	query: Record<string, string>
	authorization: string | null
}

const REPORT_PATH = /^\/tenants\/([^/]+)\/analytics\/reports\/(active-users|auth-funnel)$/

export function createFakeChronicleServer(): Server {
	let requests: RecordedRequest[] = []
	let failStatus: number | null = null

	function send(res: ServerResponse, status: number, body: unknown) {
		res.writeHead(status, { 'content-type': 'application/json' })
		res.end(JSON.stringify(body))
	}

	return createServer((req: IncomingMessage, res: ServerResponse) => {
		const url = new URL(req.url ?? '/', 'http://localhost')

		if (req.method === 'GET' && url.pathname === '/__requests') return send(res, 200, requests)
		if (req.method === 'POST' && url.pathname === '/__fail') {
			failStatus = Number(url.searchParams.get('status') ?? 500)
			return send(res, 200, { ok: true })
		}
		if (req.method === 'POST' && url.pathname === '/__reset') {
			requests = []
			failStatus = null
			return send(res, 200, { ok: true })
		}

		const match = req.method === 'GET' ? REPORT_PATH.exec(url.pathname) : null
		if (!match) return send(res, 404, { error: 'not found' })

		requests.push({
			path: url.pathname,
			query: Object.fromEntries(url.searchParams),
			authorization: req.headers.authorization ?? null,
		})
		if (failStatus !== null) return send(res, failStatus, { error: 'fake failure' })
		if (!req.headers.authorization?.startsWith('Bearer ')) return send(res, 401, { error: 'unauthorized' })

		const from = url.searchParams.get('from')
		const to = url.searchParams.get('to')
		if (!from || !to) return send(res, 400, { error: 'from and to are required' })

		if (match[2] === 'active-users') {
			const granularity = url.searchParams.get('granularity')
			if (granularity !== 'day' && granularity !== 'week' && granularity !== 'month') {
				return send(res, 400, { error: 'granularity must be day, week, or month' })
			}
			return send(res, 200, fakeActiveUsersReport({ granularity }))
		}
		return send(res, 200, fakeAuthFunnelReport())
	})
}
