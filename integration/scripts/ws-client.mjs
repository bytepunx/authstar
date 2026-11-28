// WebSocket client for golden-path step 2b (S-0058): opens a WebSocket through
// portcullis to tenant acme's `wsecho` application (manifests/18-ws-echo.yaml)
// over a raw node:net connection, since Node's built-in WebSocket can set
// neither Cookie nor Origin and hides a refused handshake's status. The frame
// codec is ws-echo-upstream.mjs's own, imported, so client and upstream share it.
//
// Usage: node ws-client.mjs <open|refuse> --port <n> --host <Host header>
//          [--address 127.0.0.1] [--path /] [--origin <Origin>] [--timeout-ms 10000]
// The session JWT, when there is one, comes from WS_SESSION_JWT and is sent as
// Cookie: jwt=<it>, so it never sits in argv.
//
//   open    expects a 101 with the right Sec-WebSocket-Accept, the upstream's
//           unprompted hello frame, and the echo of a nonce it sends; prints
//           {"status":101,"sub":...,"tenant":...,"echoed":true}
//   refuse  expects any answer but a 101; prints {"status":<code>,"location":...}
//
// It prints one JSON line on stdout and exits 0 when the expectation holds, and
// otherwise prints what it expected and what came on stderr and exits 1.
import { randomBytes } from 'node:crypto'
import { connect } from 'node:net'
import { pathToFileURL } from 'node:url'
import { OP, acceptKey, decodeFrame, encodeFrame } from './ws-echo-upstream.mjs'

/** Masks a client frame with a fresh key, as RFC 6455 §5.3 requires of every client frame. */
const clientFrame = (opcode, payload) => encodeFrame(opcode, payload, randomBytes(4))

/**
 * Opens a connection and sends a WebSocket handshake. Resolves once the answer's head has come:
 * { status, statusLine, headers (lower-cased names), key, conn }, where conn reads frames with
 * conn.next() and writes with conn.send(opcode, payload), each bounded by timeoutMs.
 */
export function handshake({ address = '127.0.0.1', port, host, path = '/', origin, sessionJwt, timeoutMs = 10000 }) {
  return new Promise((resolve, reject) => {
    const key = randomBytes(16).toString('base64')
    const socket = connect(port, address)
    let buf = Buffer.alloc(0)
    let head = null
    let waiter = null
    let ended = false
    const timer = setTimeout(() => {
      socket.destroy()
      reject(new Error(`no answer to the handshake within ${timeoutMs}ms`))
    }, timeoutMs)

    const settleWaiter = () => {
      if (!waiter) return
      const frame = decodeFrame(buf)
      if (frame) {
        buf = buf.subarray(frame.length)
        const w = waiter
        waiter = null
        clearTimeout(w.timer)
        w.resolve(frame)
      } else if (ended) {
        const w = waiter
        waiter = null
        clearTimeout(w.timer)
        w.reject(new Error('the connection closed before the next frame'))
      }
    }

    const conn = {
      next() {
        return new Promise((res, rej) => {
          waiter = {
            resolve: res,
            reject: rej,
            timer: setTimeout(() => {
              waiter = null
              rej(new Error(`no frame within ${timeoutMs}ms`))
            }, timeoutMs),
          }
          settleWaiter()
        })
      },
      send(opcode, payload) {
        socket.write(clientFrame(opcode, payload))
      },
      // close ends the connection. After a 101 it sends a close frame first, so the upstream
      // closes its side too rather than hold a half-open socket.
      close() {
        if (head?.status === 101 && !ended) socket.end(clientFrame(OP.close, Buffer.from([0x03, 0xe8])))
        else socket.destroy()
        setTimeout(() => socket.destroy(), 1000).unref()
      },
    }

    socket.on('error', (err) => {
      clearTimeout(timer)
      if (head === null) reject(new Error(`handshake connection failed: ${err.message}`))
    })
    socket.on('close', () => {
      ended = true
      if (head === null) {
        clearTimeout(timer)
        reject(new Error('the connection closed before the handshake was answered'))
      }
      settleWaiter()
    })
    socket.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk])
      if (head === null) {
        const end = buf.indexOf('\r\n\r\n')
        if (end < 0) return
        const lines = buf.subarray(0, end).toString('latin1').split('\r\n')
        buf = buf.subarray(end + 4)
        const statusLine = lines[0]
        const headers = {}
        for (const line of lines.slice(1)) {
          const i = line.indexOf(':')
          if (i > 0) headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim()
        }
        const status = Number(/^HTTP\/1\.[01] (\d{3})/.exec(statusLine)?.[1] ?? 0)
        head = { status, statusLine, headers, key, conn }
        clearTimeout(timer)
        resolve(head)
      }
      settleWaiter()
    })

    socket.write(
      `GET ${path} HTTP/1.1\r\n` +
        `Host: ${host}\r\n` +
        'Connection: Upgrade\r\n' +
        'Upgrade: websocket\r\n' +
        'Sec-WebSocket-Version: 13\r\n' +
        `Sec-WebSocket-Key: ${key}\r\n` +
        (origin ? `Origin: ${origin}\r\n` : '') +
        (sessionJwt ? `Cookie: jwt=${sessionJwt}\r\n` : '') +
        '\r\n',
    )
  })
}

/** open mode: a 101, the hello frame, and the echo of a nonce; resolves { status, sub, tenant, echoed }. */
export async function openAndEcho(opts) {
  const head = await handshake(opts)
  const { conn } = head
  try {
    if (head.status !== 101) throw new Error(`expected 101 Switching Protocols, got "${head.statusLine}"`)
    const accept = head.headers['sec-websocket-accept']
    if (accept !== acceptKey(head.key)) {
      throw new Error(`expected Sec-WebSocket-Accept ${acceptKey(head.key)}, got ${accept ?? 'none'}`)
    }
    const hello = await conn.next()
    let greeting
    try {
      greeting = JSON.parse(hello.payload.toString('utf8'))
    } catch {
      throw new Error(`expected the upstream's hello frame as JSON, got "${hello.payload.toString('utf8').slice(0, 200)}"`)
    }
    if (hello.opcode !== OP.text || greeting.type !== 'hello') {
      throw new Error(`expected a text frame {"type":"hello",...} first, got opcode ${hello.opcode}: ${JSON.stringify(greeting)}`)
    }
    const nonce = `echo-${randomBytes(8).toString('hex')}`
    conn.send(OP.text, nonce)
    const echo = await conn.next()
    const echoed = echo.payload.toString('utf8')
    if (echo.opcode !== OP.text || echoed !== nonce) {
      throw new Error(`expected the echo "${nonce}", got opcode ${echo.opcode}: "${echoed.slice(0, 200)}"`)
    }
    return { status: 101, sub: greeting.sub ?? '', tenant: greeting.tenant ?? '', echoed: true }
  } finally {
    conn.close()
  }
}

/** refuse mode: any answer but a 101; resolves { status, location }. */
export async function expectRefused(opts) {
  const head = await handshake(opts)
  head.conn.close()
  if (head.status === 101) throw new Error('expected the handshake refused, got 101 Switching Protocols')
  if (head.status === 0) throw new Error(`expected an HTTP status line, got "${head.statusLine}"`)
  return { status: head.status, location: head.headers.location ?? '' }
}

function parseArgs(argv) {
  const [mode, ...rest] = argv
  const opts = {}
  for (let i = 0; i < rest.length; i += 2) {
    const name = rest[i]
    const value = rest[i + 1]
    if (!name?.startsWith('--') || value === undefined) throw new Error(`expected --<option> <value>, got "${name ?? ''}"`)
    opts[name.slice(2)] = value
  }
  return { mode, opts }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { mode, opts } = parseArgs(process.argv.slice(2))
    if (!opts.port || !opts.host) throw new Error('--port and --host are required')
    const run = { open: openAndEcho, refuse: expectRefused }[mode]
    if (!run) throw new Error(`mode must be open or refuse, got "${mode ?? ''}"`)
    const result = await run({
      address: opts.address,
      port: Number(opts.port),
      host: opts.host,
      path: opts.path,
      origin: opts.origin,
      sessionJwt: process.env.WS_SESSION_JWT || undefined,
      timeoutMs: Number(opts['timeout-ms'] ?? '10000'),
    })
    process.stdout.write(`${JSON.stringify(result)}\n`)
  } catch (err) {
    process.stderr.write(`ws-client: ${err.message}\n`)
    process.exit(1)
  }
}
