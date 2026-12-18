import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { request as httpRequest, STATUS_CODES, type IncomingHttpHeaders, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo, Socket } from 'node:net'
import { after, describe, test } from 'node:test'
import { createAdaptorServer } from '@hono/node-server'
import { Hono as Hono5 } from 'hono'
import { SignJWT, exportJWK, generateKeyPair, calculateJwkThumbprint, type JWK } from 'jose'
import { AuthstarJwtError, staticKeyProvider } from '@bytepunx/authstar-core'
import { authstarHono, getAuthstarClaims, type AuthstarEnv, type AuthstarHonoOptions } from './middleware.js'

// Core 2.1.0's AuthstarJwtError, as a consumer imports it from the published core beside
// this package: another class than the copy this package uses, and with no brand (I-0111).
class PublishedAuthstarJwtError extends Error {
  readonly reason = 'key-resolution-failed'
  constructor(message: string) {
    super(message)
    this.name = 'AuthstarJwtError'
  }
}

// Hono 4 is installed beside Hono 5 under the alias `hono4`. Its API is the one these tests
// use in both majors, so it is typed as Hono 5's.
const Hono4 = (await import('hono4')).Hono as unknown as typeof Hono5

const majors: [string, () => Hono5<AuthstarEnv>][] = [
  ['Hono 4', () => new Hono4<AuthstarEnv>()],
  ['Hono 5', () => new Hono5<AuthstarEnv>()],
]

async function generateTestKey() {
  const { publicKey, privateKey } = await generateKeyPair('ES256', { extractable: true })
  const publicJwk = await exportJWK(publicKey)
  const kid = await calculateJwkThumbprint(publicJwk)
  const jwk: JWK = { ...publicJwk, kid, alg: 'ES256', use: 'sig' }
  return { getKey: staticKeyProvider({ keys: [jwk] }), kid, privateKey }
}

async function signInternalToken(
  privateKey: CryptoKey,
  kid: string,
  claims: Record<string, unknown> = {},
  expiresInSeconds = 60,
): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  return new SignJWT({
    sub: 'admin@example.com',
    idp: 'dex',
    identityHash: 'abc123',
    enrichmentStatus: 'ok',
    roles: ['admin'],
    ...claims,
  })
    .setProtectedHeader({ alg: 'ES256', kid, tenant: 'acme' })
    .setIssuedAt(now - 120)
    .setExpirationTime(now + expiresInSeconds)
    .sign(privateKey)
}

const WEBSOCKET_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'
const ACCEPT_UPGRADE = 'x-test-accept-upgrade'

const servers: Server[] = []
after(async () => {
  await Promise.all(servers.map((s) => new Promise((resolve) => s.close(resolve))))
})

// Hands an upgrade request to the app as @hono/node-ws does: a Request with the upgrade's
// own headers through app.fetch, so the middleware sees it as it sees any other request.
// When the route accepts it, the handshake completes with 101; otherwise the app's answer
// is written back on the socket as an HTTP response.
async function answerUpgrade(app: Hono5<AuthstarEnv>, port: number, req: IncomingMessage, socket: Socket) {
  const headers = new Headers()
  for (const [name, value] of Object.entries(req.headers)) {
    if (typeof value === 'string') headers.set(name, value)
  }
  const res = await app.fetch(new Request(`http://127.0.0.1:${port}${req.url}`, { headers }))
  if (res.headers.get(ACCEPT_UPGRADE) !== null) {
    const accept = createHash('sha1').update(`${req.headers['sec-websocket-key']}${WEBSOCKET_GUID}`).digest('base64')
    socket.end(
      'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${accept}\r\nX-Authstar-Sub: ${res.headers.get('x-authstar-sub') ?? ''}\r\n\r\n`,
    )
    return
  }
  const body = await res.text()
  let head = `HTTP/1.1 ${res.status} ${STATUS_CODES[res.status] ?? ''}\r\n`
  res.headers.forEach((value, name) => (head += `${name}: ${value}\r\n`))
  head += `content-length: ${Buffer.byteLength(body)}\r\nconnection: close\r\n\r\n`
  socket.end(head + body)
}

// Starts the app on a real Node server, through @hono/node-server, on a free port.
async function listen(app: Hono5<AuthstarEnv>): Promise<number> {
  const server = createAdaptorServer({ fetch: app.fetch }) as Server
  servers.push(server)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const port = (server.address() as AddressInfo).port
  server.on('upgrade', (req: IncomingMessage, socket: Socket) => {
    answerUpgrade(app, port, req, socket).catch(() => socket.destroy())
  })
  return port
}

function makeApp(create: () => Hono5<AuthstarEnv>, options: AuthstarHonoOptions): Hono5<AuthstarEnv> {
  const app = create()
  app.use(authstarHono(options))
  app.get('/', (c) => c.json({ authstar: getAuthstarClaims(c), hasAuthstar: c.get('authstar') !== undefined }))
  // Accepts the WebSocket upgrade once the middleware let the request through, naming the
  // caller in a header so the test can see the claims reached it.
  app.get('/ws', (c) => {
    if (c.req.header('upgrade') !== 'websocket') return c.text('expected an upgrade', 426)
    return c.body(null, 200, { [ACCEPT_UPGRADE]: '1', 'x-authstar-sub': c.get('authstar')?.sub ?? '' })
  })
  return app
}

async function get(port: number, token?: string) {
  const res = await fetch(`http://127.0.0.1:${port}/`, {
    headers: token === undefined ? {} : { authorization: `Bearer ${token}` },
  })
  return { status: res.status, challenge: res.headers.get('www-authenticate'), body: (await res.json()) as Record<string, any> }
}

function upgrade(port: number, token?: string): Promise<{ status: number; headers: IncomingHttpHeaders; body: string }> {
  return new Promise((resolve, reject) => {
    const req = httpRequest({
      host: '127.0.0.1',
      port,
      path: '/ws',
      headers: {
        connection: 'Upgrade',
        upgrade: 'websocket',
        'sec-websocket-key': randomBytes(16).toString('base64'),
        'sec-websocket-version': '13',
        ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
      },
    })
    req.on('upgrade', (res, socket) => {
      socket.destroy()
      resolve({ status: res.statusCode ?? 0, headers: res.headers, body: '' })
    })
    req.on('response', (res) => {
      let body = ''
      res.setEncoding('utf8')
      res.on('data', (chunk: string) => (body += chunk))
      res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body }))
    })
    req.on('error', reject)
    req.end()
  })
}

for (const [name, create] of majors) {
  describe(name, () => {
    test('accepts a valid token and sets its claims in the context', async () => {
      const { getKey, kid, privateKey } = await generateTestKey()
      const port = await listen(makeApp(create, { getKeyForRequest: () => getKey }))
      const res = await get(port, await signInternalToken(privateKey, kid))
      assert.equal(res.status, 200)
      assert.equal(res.body.authstar.sub, 'admin@example.com')
      assert.deepEqual(res.body.authstar.roles, ['admin'])
      assert.equal(res.body.authstar.tenant, 'acme')
    })

    test('passes a degraded token on to the handler with its claims', async () => {
      const { getKey, kid, privateKey } = await generateTestKey()
      const port = await listen(makeApp(create, { getKeyForRequest: () => getKey }))
      const res = await get(port, await signInternalToken(privateKey, kid, { enrichmentStatus: 'degraded', roles: [] }))
      assert.equal(res.status, 200)
      assert.equal(res.body.authstar.enrichmentStatus, 'degraded')
      assert.deepEqual(res.body.authstar.roles, [])
    })

    test('refuses an expired token with 401, expired, and a Bearer challenge', async () => {
      const { getKey, kid, privateKey } = await generateTestKey()
      const port = await listen(makeApp(create, { getKeyForRequest: () => getKey }))
      const res = await get(port, await signInternalToken(privateKey, kid, {}, -60))
      assert.equal(res.status, 401)
      assert.equal(res.challenge, 'Bearer')
      assert.deepEqual(res.body, { error: 'unauthorized', reason: 'expired' })
    })

    test('refuses a token for another tenant with 401, wrong-tenant, and a Bearer challenge', async () => {
      const { getKey, kid, privateKey } = await generateTestKey()
      const port = await listen(
        makeApp(create, { getKeyForRequest: () => getKey, expectedTenantForRequest: () => 'globex' }),
      )
      const res = await get(port, await signInternalToken(privateKey, kid))
      assert.equal(res.status, 401)
      assert.equal(res.challenge, 'Bearer')
      assert.equal(res.body.reason, 'wrong-tenant')
    })

    test('accepts a token for the expected tenant', async () => {
      const { getKey, kid, privateKey } = await generateTestKey()
      const port = await listen(
        makeApp(create, { getKeyForRequest: () => getKey, expectedTenantForRequest: async () => 'acme' }),
      )
      const res = await get(port, await signInternalToken(privateKey, kid))
      assert.equal(res.status, 200)
      assert.equal(res.body.authstar.tenant, 'acme')
    })

    test('refuses a request with no token with 401, malformed, and a Bearer challenge', async () => {
      const { getKey } = await generateTestKey()
      const port = await listen(makeApp(create, { getKeyForRequest: () => getKey }))
      const res = await get(port)
      assert.equal(res.status, 401)
      assert.equal(res.challenge, 'Bearer')
      assert.equal(res.body.reason, 'malformed')
    })

    test('refuses a token from an unknown key with 401, unknown-kid', async () => {
      const { getKey } = await generateTestKey()
      const other = await generateTestKey()
      const port = await listen(makeApp(create, { getKeyForRequest: () => getKey }))
      const res = await get(port, await signInternalToken(other.privateKey, other.kid))
      assert.equal(res.status, 401)
      assert.equal(res.body.reason, 'unknown-kid')
    })

    test('answers 503 without a Bearer challenge when the keys cannot be read', async () => {
      const { kid, privateKey } = await generateTestKey()
      const port = await listen(
        makeApp(create, {
          getKeyForRequest: () => async () => {
            throw new AuthstarJwtError('key-resolution-failed', 'JWKS unreachable')
          },
        }),
      )
      const res = await get(port, await signInternalToken(privateKey, kid))
      assert.equal(res.status, 503)
      assert.equal(res.challenge, null)
      assert.equal(res.body.reason, 'key-resolution-failed')
    })

    test('answers 503 when the key provider throws an AuthstarJwtError from another copy of core', async () => {
      const { kid, privateKey } = await generateTestKey()
      const port = await listen(
        makeApp(create, {
          getKeyForRequest: () => async () => {
            throw new PublishedAuthstarJwtError('JWKS unreachable')
          },
        }),
      )
      const res = await get(port, await signInternalToken(privateKey, kid))
      assert.equal(res.status, 503)
      assert.equal(res.challenge, null)
      assert.equal(res.body.reason, 'key-resolution-failed')
    })

    test('required: false lets a request with no token through with no claims', async () => {
      const { getKey } = await generateTestKey()
      const port = await listen(makeApp(create, { getKeyForRequest: () => getKey, required: false }))
      const res = await get(port)
      assert.equal(res.status, 200)
      assert.equal(res.body.hasAuthstar, false)
    })

    test('verifies a WebSocket upgrade request: a valid token reaches the handler', async () => {
      const { getKey, kid, privateKey } = await generateTestKey()
      const port = await listen(makeApp(create, { getKeyForRequest: () => getKey }))
      const res = await upgrade(port, await signInternalToken(privateKey, kid))
      assert.equal(res.status, 101)
      assert.equal(res.headers['x-authstar-sub'], 'admin@example.com')
    })

    test('refuses a WebSocket upgrade request with no token with 401 and a Bearer challenge', async () => {
      const { getKey } = await generateTestKey()
      const port = await listen(makeApp(create, { getKeyForRequest: () => getKey }))
      const res = await upgrade(port)
      assert.equal(res.status, 401)
      assert.equal(res.headers['www-authenticate'], 'Bearer')
      assert.equal((JSON.parse(res.body) as { reason: string }).reason, 'malformed')
    })
  })
}
