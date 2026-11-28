// WebSocket echo upstream for the integration harness (S-0058): an application
// of tenant acme behind portcullis (config/authstar/portcullis.yaml, `wsecho`),
// run by manifests/18-ws-echo.yaml from ConfigMap ws-echo, which the deploys
// make from this file. Dependency-free, so it runs on any Node 22 or later.
//
// On each handshake it verifies the internal JWT portcullis forwards as
// Authorization: Bearer (jwt/internal.rs's sign_internal): ES256, the key its
// `kid` names in the tenant's JWKS, the protected header's `tenant` (ADR 0089),
// and `exp`. A token that does not verify is answered 401 without upgrading.
// On a good one it sends one text frame first, {"type":"hello","sub":...,
// "tenant":...}, then echoes every frame it receives. GET /stats answers the
// handshakes it accepted and refused, so a scenario can show a refused
// handshake never reached it.
//
// It reads the JWKS over plain HTTP from portcullis's Service with Host set
// to a tenant host: portcullis serves the tenant's JWKS on any host of its
// active applications (endpoints/jwks.rs), so no TLS front is needed.
//
// Environment:
//   PORT       listen port (default 8080)
//   TENANT     the tenant a token's protected header must name (default acme)
//   JWKS_URL   where the JWKS is read (default http://portcullis:3710/.well-known/jwks.json)
//   JWKS_HOST  the Host sent with that read (default authstar.acme.authstar.app)
import { createHash, createPublicKey, verify } from 'node:crypto'
import { realpathSync } from 'node:fs'
import http from 'node:http'
import { fileURLToPath } from 'node:url'

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'

/**
 * Whether the module at `metaUrl` is the one node was started with. Node gives
 * a module its real path, so argv[1] is resolved too: a ConfigMap mounts each
 * key as a symlink into a ..data folder, and comparing the paths as given would
 * never match there, so the script would exit without listening.
 */
export function isMain(metaUrl) {
  if (!process.argv[1]) return false
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(metaUrl))
  } catch {
    return false
  }
}

export const OP = Object.freeze({ continuation: 0x0, text: 0x1, binary: 0x2, close: 0x8, ping: 0x9, pong: 0xa })

/** The Sec-WebSocket-Accept value for a handshake's Sec-WebSocket-Key (RFC 6455 §4.2.2). */
export function acceptKey(key) {
  return createHash('sha1').update(key + WS_GUID).digest('base64')
}

/** One final frame of `opcode` carrying `payload`, masked with `maskKey` (4 bytes) when given, as a client sends. */
export function encodeFrame(opcode, payload, maskKey) {
  const body = Buffer.isBuffer(payload) ? payload : Buffer.from(payload ?? '')
  const maskBit = maskKey ? 0x80 : 0
  let head
  if (body.length < 126) {
    head = Buffer.from([0x80 | opcode, maskBit | body.length])
  } else if (body.length < 65536) {
    head = Buffer.alloc(4)
    head[0] = 0x80 | opcode
    head[1] = maskBit | 126
    head.writeUInt16BE(body.length, 2)
  } else {
    head = Buffer.alloc(10)
    head[0] = 0x80 | opcode
    head[1] = maskBit | 127
    head.writeBigUInt64BE(BigInt(body.length), 2)
  }
  if (!maskKey) return Buffer.concat([head, body])
  const masked = Buffer.alloc(body.length)
  for (let i = 0; i < body.length; i++) masked[i] = body[i] ^ maskKey[i % 4]
  return Buffer.concat([head, Buffer.from(maskKey), masked])
}

/**
 * The first frame in `buf`: { fin, opcode, masked, payload (unmasked), length (bytes it used) },
 * or null while `buf` does not yet hold all of it.
 */
export function decodeFrame(buf) {
  if (buf.length < 2) return null
  const fin = (buf[0] & 0x80) !== 0
  const opcode = buf[0] & 0x0f
  const masked = (buf[1] & 0x80) !== 0
  let len = buf[1] & 0x7f
  let offset = 2
  if (len === 126) {
    if (buf.length < 4) return null
    len = buf.readUInt16BE(2)
    offset = 4
  } else if (len === 127) {
    if (buf.length < 10) return null
    len = Number(buf.readBigUInt64BE(2))
    offset = 10
  }
  const maskKey = masked ? buf.subarray(offset, offset + 4) : null
  if (masked) offset += 4
  if (buf.length < offset + len) return null
  const payload = Buffer.from(buf.subarray(offset, offset + len))
  if (maskKey) for (let i = 0; i < payload.length; i++) payload[i] ^= maskKey[i % 4]
  return { fin, opcode, masked, payload, length: offset + len }
}

/** The bearer token in an Authorization header, or null when there is none. */
export function bearerToken(authorization) {
  const m = /^Bearer\s+(\S+)\s*$/i.exec(authorization ?? '')
  return m ? m[1] : null
}

function b64urlJson(part) {
  return JSON.parse(Buffer.from(part, 'base64url').toString('utf8'))
}

/**
 * Verifies an internal JWT against `keys`, the JWKS's `keys`, for `tenant` at `now` (seconds):
 * { ok: true, header, claims }, or { ok: false, reason } with reason one of no-token, malformed,
 * alg, unknown-kid, signature, tenant, expired.
 */
export function verifyToken(token, keys, { tenant, now = Math.floor(Date.now() / 1000) }) {
  if (!token) return { ok: false, reason: 'no-token' }
  const parts = token.split('.')
  if (parts.length !== 3) return { ok: false, reason: 'malformed' }
  let header
  let claims
  try {
    header = b64urlJson(parts[0])
    claims = b64urlJson(parts[1])
  } catch {
    return { ok: false, reason: 'malformed' }
  }
  if (header.alg !== 'ES256') return { ok: false, reason: 'alg' }
  const jwk = (keys ?? []).find((k) => k.kid === header.kid)
  if (!jwk) return { ok: false, reason: 'unknown-kid' }
  let key
  try {
    key = createPublicKey({ key: { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y }, format: 'jwk' })
  } catch {
    return { ok: false, reason: 'unknown-kid' }
  }
  const signed = Buffer.from(`${parts[0]}.${parts[1]}`)
  const signature = Buffer.from(parts[2], 'base64url')
  if (!verify('sha256', signed, { key, dsaEncoding: 'ieee-p1363' }, signature)) {
    return { ok: false, reason: 'signature' }
  }
  if (header.tenant !== tenant) return { ok: false, reason: 'tenant' }
  if (typeof claims.exp !== 'number' || claims.exp <= now) return { ok: false, reason: 'expired' }
  return { ok: true, header, claims }
}

/** Reads the JWKS at `url` with Host `host`, over plain HTTP; resolves its `keys`. */
export function fetchJwks(url, host) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { headers: { host, accept: 'application/json' }, timeout: 5000 }, (res) => {
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => {
        if (res.statusCode !== 200) {
          reject(new Error(`JWKS read answered HTTP ${res.statusCode}`))
          return
        }
        try {
          resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')).keys ?? [])
        } catch (err) {
          reject(new Error(`JWKS read answered no JSON: ${err.message}`))
        }
      })
    })
    req.on('timeout', () => req.destroy(new Error('JWKS read timed out')))
    req.on('error', reject)
  })
}

function log(level, msg, fields = {}) {
  process.stdout.write(`${JSON.stringify({ ts: new Date().toISOString(), level, component: 'ws-echo', msg, ...fields })}\n`)
}

function refuse(socket, status, reason) {
  socket.end(`HTTP/1.1 ${status} ${reason}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
  socket.destroy()
}

/**
 * The echo server: `loadKeys(refresh)` resolves the JWKS's keys, read again when `refresh` is
 * true (once per handshake whose `kid` is unknown). Its `stats` counts the handshakes.
 */
export function createEchoServer({ tenant, loadKeys, logger = log }) {
  const stats = { accepted: 0, refused: 0 }
  const server = http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/stats') {
      res.writeHead(200, { 'content-type': 'application/json' })
      res.end(JSON.stringify(stats))
      return
    }
    res.writeHead(404, { 'content-type': 'application/json' })
    res.end('{"error":"not found"}')
  })

  server.on('upgrade', async (req, socket, head) => {
    socket.on('error', (err) => logger('debug', 'socket error', { err: String(err) }))
    const key = req.headers['sec-websocket-key']
    if (!key || String(req.headers.upgrade ?? '').toLowerCase() !== 'websocket') {
      stats.refused++
      logger('warn', 'handshake refused', { reason: 'not-a-websocket-handshake' })
      refuse(socket, 400, 'Bad Request')
      return
    }
    const token = bearerToken(req.headers.authorization)
    let result
    try {
      result = verifyToken(token, await loadKeys(false), { tenant })
      if (!result.ok && result.reason === 'unknown-kid') {
        result = verifyToken(token, await loadKeys(true), { tenant })
      }
    } catch (err) {
      stats.refused++
      logger('error', 'jwks read failed', { err: String(err) })
      refuse(socket, 503, 'Service Unavailable')
      return
    }
    if (!result.ok) {
      stats.refused++
      logger('warn', 'handshake refused', { reason: result.reason })
      refuse(socket, 401, 'Unauthorized')
      return
    }

    stats.accepted++
    logger('info', 'handshake accepted', { tenant: result.header.tenant })
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
        'Upgrade: websocket\r\n' +
        'Connection: Upgrade\r\n' +
        `Sec-WebSocket-Accept: ${acceptKey(key)}\r\n\r\n`,
    )
    socket.write(encodeFrame(OP.text, JSON.stringify({ type: 'hello', sub: result.claims.sub, tenant: result.header.tenant })))

    // `head` holds any bytes the client sent after its handshake in the same read.
    let pending = Buffer.from(head ?? [])
    const onData = (chunk) => {
      pending = Buffer.concat([pending, chunk])
      for (let frame = decodeFrame(pending); frame; frame = decodeFrame(pending)) {
        pending = pending.subarray(frame.length)
        if (!frame.masked) {
          // RFC 6455 §5.1: a server closes on an unmasked client frame (1002, protocol error).
          socket.end(encodeFrame(OP.close, Buffer.from([0x03, 0xea])))
          return
        }
        if (frame.opcode === OP.close) {
          socket.end(encodeFrame(OP.close, frame.payload))
          return
        }
        if (frame.opcode === OP.ping) socket.write(encodeFrame(OP.pong, frame.payload))
        else if (frame.opcode !== OP.pong) socket.write(encodeFrame(frame.opcode, frame.payload))
      }
    }
    socket.on('data', onData)
    // The http server keeps a socket half open once the client ends its side
    // (allowHalfOpen): end ours too, so a client that leaves without a close
    // frame does not hold the socket open.
    socket.on('end', () => socket.end())
    if (pending.length > 0) onData(Buffer.alloc(0))
  })

  server.stats = stats
  return server
}

if (isMain(import.meta.url)) {
  const port = Number(process.env.PORT ?? '8080')
  const tenant = process.env.TENANT ?? 'acme'
  const jwksUrl = process.env.JWKS_URL ?? 'http://portcullis:3710/.well-known/jwks.json'
  const jwksHost = process.env.JWKS_HOST ?? 'authstar.acme.authstar.app'
  let cached = null
  const loadKeys = async (refresh) => {
    if (refresh || !cached) cached = await fetchJwks(jwksUrl, jwksHost)
    return cached
  }
  const server = createEchoServer({ tenant, loadKeys })
  server.on('error', (err) => {
    log('fatal', 'ws echo cannot listen', { port, err: String(err) })
    process.exit(1)
  })
  server.listen(port, () => log('info', 'ws echo listening', { port, tenant, jwks_url: jwksUrl, jwks_host: jwksHost }))
  // As PID 1 node gets no default signal handlers: exit on the kubelet's SIGTERM.
  process.on('SIGTERM', () => process.exit(0))
}
