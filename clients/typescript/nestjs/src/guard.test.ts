import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { request as httpRequest, ServerResponse, type IncomingHttpHeaders, type IncomingMessage, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, describe, test } from 'node:test'
import { Controller, Get, Module, Req, Res, UseGuards, type INestApplication, type Type } from '@nestjs/common'
import { APP_GUARD, NestFactory } from '@nestjs/core'
import { ExpressAdapter } from '@nestjs/platform-express'
import { FastifyAdapter } from '@nestjs/platform-fastify'
import { SignJWT, exportJWK, generateKeyPair, calculateJwkThumbprint, type JWK } from 'jose'
import { AuthstarJwtError as PublishedAuthstarJwtError, type InternalClaims } from '@bytepunx/authstar-core'
import * as source from './index.js'

type Build = typeof source

// The suite runs twice: on the TypeScript compiler's output, and on the published build in
// dist, which esbuild bundles with no decorator metadata, so that Nest's injection of the
// guard's options is shown to work without it.
const dist = (await import(new URL('../dist/index.js', import.meta.url).href)) as Build

const builds: [string, Build][] = [
  ['source', source],
  ['dist', dist],
]
const platforms: [string, () => ExpressAdapter | FastifyAdapter][] = [
  ['Express platform', () => new ExpressAdapter()],
  ['Fastify platform', () => new FastifyAdapter()],
]

// Each build's key provider and error class are its own: dist bundles a copy of core. A
// consumer may take them from the package or from @bytepunx/authstar-core, whose
// AuthstarJwtError the guard recognises from either build (I-0111).
async function generateTestKey(build: Build) {
  const { publicKey, privateKey } = await generateKeyPair('ES256', { extractable: true })
  const publicJwk = await exportJWK(publicKey)
  const kid = await calculateJwkThumbprint(publicJwk)
  const jwk: JWK = { ...publicJwk, kid, alg: 'ES256', use: 'sig' }
  return { getKey: build.staticKeyProvider({ keys: [jwk] }), kid, privateKey }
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

const apps: INestApplication[] = []
after(async () => {
  await Promise.all(apps.map((app) => app.close()))
})

// The controllers, built against one build's guard and decorator. `global` applies the guard
// to every route as APP_GUARD; otherwise the controller names it with @UseGuards.
function makeModule(build: Build, options: source.AuthstarNestOptions, global: boolean): Type<unknown> {
  @Controller()
  class TestController {
    @Get()
    root(@build.AuthstarClaims() claims: InternalClaims | undefined) {
      return { authstar: claims, hasAuthstar: claims !== undefined }
    }

    // Completes the WebSocket handshake once the guard let the request through, naming the
    // caller in a header so the test can see the claims reached it.
    @Get('ws')
    ws(
      @Req() req: { raw?: IncomingMessage } & IncomingMessage,
      @Res() res: { hijack?: () => void },
      @build.AuthstarClaims() claims: InternalClaims | undefined,
    ) {
      res.hijack?.()
      const raw = req.raw ?? req
      const accept = createHash('sha1')
        .update(`${raw.headers['sec-websocket-key']}${WEBSOCKET_GUID}`)
        .digest('base64')
      raw.socket.write(
        'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n' +
          `Sec-WebSocket-Accept: ${accept}\r\nX-Authstar-Sub: ${claims?.sub ?? ''}\r\n\r\n`,
      )
      raw.socket.end()
    }
  }
  if (!global) UseGuards(build.AuthstarGuard)(TestController)

  @Module({
    imports: [build.AuthstarModule.forRoot(options)],
    controllers: [TestController],
    providers: global ? [{ provide: APP_GUARD, useExisting: build.AuthstarGuard }] : [],
  })
  class TestModule {}
  return TestModule
}

// Starts the app on a free port. An upgrade request is handed to the platform's own request
// handler with a ServerResponse bound to the upgrade's socket, as express-ws and
// @fastify/websocket hand it on, so the guard sees it as it sees any other request, and a
// refusal is written back as an HTTP answer.
async function listen(
  build: Build,
  adapter: () => ExpressAdapter | FastifyAdapter,
  options: source.AuthstarNestOptions,
  global = false,
): Promise<number> {
  const app = await NestFactory.create(makeModule(build, options, global), adapter(), { logger: false })
  apps.push(app)
  await app.listen(0, '127.0.0.1')
  const server = app.getHttpServer() as Server
  server.on('upgrade', (req: IncomingMessage, socket) => {
    const res = new ServerResponse(req)
    res.assignSocket(socket as never)
    res.on('finish', () => socket.end())
    server.emit('request', req, res)
  })
  return (server.address() as AddressInfo).port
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

for (const [buildName, build] of builds) {
  for (const [platformName, adapter] of platforms) {
    describe(`${platformName}, ${buildName}`, () => {
      test('accepts a valid token and hands its claims to the handler', async () => {
        const { getKey, kid, privateKey } = await generateTestKey(build)
        const port = await listen(build, adapter, { getKeyForRequest: () => getKey })
        const res = await get(port, await signInternalToken(privateKey, kid))
        assert.equal(res.status, 200)
        assert.equal(res.body.authstar.sub, 'admin@example.com')
        assert.deepEqual(res.body.authstar.roles, ['admin'])
        assert.equal(res.body.authstar.tenant, 'acme')
      })

      test('accepts a valid token with the guard applied globally as APP_GUARD', async () => {
        const { getKey, kid, privateKey } = await generateTestKey(build)
        const port = await listen(build, adapter, { getKeyForRequest: () => getKey }, true)
        const ok = await get(port, await signInternalToken(privateKey, kid))
        assert.equal(ok.status, 200)
        assert.equal(ok.body.authstar.sub, 'admin@example.com')
        const refused = await get(port)
        assert.equal(refused.status, 401)
        assert.equal(refused.challenge, 'Bearer')
      })

      test('passes a degraded token on to the handler with its claims', async () => {
        const { getKey, kid, privateKey } = await generateTestKey(build)
        const port = await listen(build, adapter, { getKeyForRequest: () => getKey })
        const res = await get(port, await signInternalToken(privateKey, kid, { enrichmentStatus: 'degraded', roles: [] }))
        assert.equal(res.status, 200)
        assert.equal(res.body.authstar.enrichmentStatus, 'degraded')
        assert.deepEqual(res.body.authstar.roles, [])
      })

      test('refuses an expired token with 401, expired, and a Bearer challenge', async () => {
        const { getKey, kid, privateKey } = await generateTestKey(build)
        const port = await listen(build, adapter, { getKeyForRequest: () => getKey })
        const res = await get(port, await signInternalToken(privateKey, kid, {}, -60))
        assert.equal(res.status, 401)
        assert.equal(res.challenge, 'Bearer')
        assert.deepEqual(res.body, { error: 'unauthorized', reason: 'expired' })
      })

      test('refuses a token for another tenant with 401, wrong-tenant, and a Bearer challenge', async () => {
        const { getKey, kid, privateKey } = await generateTestKey(build)
        const port = await listen(build, adapter, { getKeyForRequest: () => getKey, expectedTenantForRequest: () => 'globex' })
        const res = await get(port, await signInternalToken(privateKey, kid))
        assert.equal(res.status, 401)
        assert.equal(res.challenge, 'Bearer')
        assert.equal(res.body.reason, 'wrong-tenant')
      })

      test('accepts a token for the expected tenant', async () => {
        const { getKey, kid, privateKey } = await generateTestKey(build)
        const port = await listen(build, adapter, {
          getKeyForRequest: () => getKey,
          expectedTenantForRequest: async () => 'acme',
        })
        const res = await get(port, await signInternalToken(privateKey, kid))
        assert.equal(res.status, 200)
        assert.equal(res.body.authstar.tenant, 'acme')
      })

      test('refuses a request with no token with 401, malformed, and a Bearer challenge', async () => {
        const { getKey } = await generateTestKey(build)
        const port = await listen(build, adapter, { getKeyForRequest: () => getKey })
        const res = await get(port)
        assert.equal(res.status, 401)
        assert.equal(res.challenge, 'Bearer')
        assert.deepEqual(res.body, { error: 'unauthorized', reason: 'malformed' })
      })

      test('refuses a token from an unknown key with 401, unknown-kid', async () => {
        const { getKey } = await generateTestKey(build)
        const other = await generateTestKey(build)
        const port = await listen(build, adapter, { getKeyForRequest: () => getKey })
        const res = await get(port, await signInternalToken(other.privateKey, other.kid))
        assert.equal(res.status, 401)
        assert.equal(res.body.reason, 'unknown-kid')
      })

      test('answers 503 without a Bearer challenge when the keys cannot be read', async () => {
        const { kid, privateKey } = await generateTestKey(build)
        const port = await listen(build, adapter, {
          getKeyForRequest: () => async () => {
            throw new build.AuthstarJwtError('key-resolution-failed', 'JWKS unreachable')
          },
        })
        const res = await get(port, await signInternalToken(privateKey, kid))
        assert.equal(res.status, 503)
        assert.equal(res.challenge, null)
        assert.deepEqual(res.body, { error: 'unauthorized', reason: 'key-resolution-failed' })
      })

      test('answers 503 when the key provider throws the published core AuthstarJwtError', async () => {
        const { kid, privateKey } = await generateTestKey(build)
        const port = await listen(build, adapter, {
          getKeyForRequest: () => async () => {
            throw new PublishedAuthstarJwtError('key-resolution-failed', 'JWKS unreachable')
          },
        })
        const res = await get(port, await signInternalToken(privateKey, kid))
        assert.equal(res.status, 503)
        assert.equal(res.challenge, null)
        assert.deepEqual(res.body, { error: 'unauthorized', reason: 'key-resolution-failed' })
      })

      test('required: false lets a request with no token through with no claims', async () => {
        const { getKey } = await generateTestKey(build)
        const port = await listen(build, adapter, { getKeyForRequest: () => getKey, required: false })
        const res = await get(port)
        assert.equal(res.status, 200)
        assert.equal(res.body.hasAuthstar, false)
      })

      test('verifies a WebSocket upgrade request: a valid token reaches the handler', async () => {
        const { getKey, kid, privateKey } = await generateTestKey(build)
        const port = await listen(build, adapter, { getKeyForRequest: () => getKey })
        const res = await upgrade(port, await signInternalToken(privateKey, kid))
        assert.equal(res.status, 101)
        assert.equal(res.headers['x-authstar-sub'], 'admin@example.com')
      })

      test('refuses a WebSocket upgrade request with no token with 401 and a Bearer challenge', async () => {
        const { getKey } = await generateTestKey(build)
        const port = await listen(build, adapter, { getKeyForRequest: () => getKey })
        const res = await upgrade(port)
        assert.equal(res.status, 401)
        assert.equal(res.headers['www-authenticate'], 'Bearer')
        assert.equal((JSON.parse(res.body) as { reason: string }).reason, 'malformed')
      })
    })
  }
}
