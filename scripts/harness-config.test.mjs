// Regression test for I-0014: a checkout's change to the harness's signet
// config reaches its bundle as a kluster namespace's deploy builds it
// (scripts/kluster-signet-push.mjs, whose chart values the kluster deploy's
// hook writes), and no harness script registers a git repository with signet
// again. Also guards
// I-0042: no SOPS file is committed under integration/, and no harness script
// reads one.
//
// It copies what the push reads into a temporary tree laid out like the
// repository, adds a field the checkout's portcullis.yaml lacks, and runs the
// push with KLUSTER_DRY_RUN=1, which prints each bundle's config and secret
// names, never a secret's value, and touches no cluster and no network.
// From that dry run it also reproduces I-0092: the push wrote portcullis's
// identity-hash key, which tower's provisioning owns. The teardown's dry run
// checks that a teardown still deletes that key.
//
// It also reproduces I-0032: a curl that cannot connect inside a golden-path
// step, run under integration/scripts/lib.sh's trap_step_failure, ends in a
// FAIL line naming the step and curl's exit code, where the scenario used to
// exit with no FAIL line at all. It runs curl against a closed port on the
// loopback, and checks that scenario-golden-path.sh installs the trap.
//
// It also tests the harness's WebSocket echo upstream (S-0058): its token checks
// against a JWKS, its frame codec, and one real handshake on the loopback.
// Run: node --test scripts/harness-config.test.mjs
import assert from 'node:assert/strict'
import { execFile, execFileSync, spawnSync } from 'node:child_process'
import { generateKeyPairSync, randomBytes, sign as cryptoSign } from 'node:crypto'
import { get as httpGet } from 'node:http'
import { connect, createServer } from 'node:net'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const self = fileURLToPath(import.meta.url)

// What the push reads, relative to the repository's root.
const copied = [
  'scripts/kluster-signet-push.mjs',
  'scripts/kluster-signet-remove.mjs',
  'integration/config/authstar',
  'integration/scripts/lib-secrets.sh',
]

let tree
let probe

before(() => {
  tree = mkdtempSync(join(tmpdir(), 'harness-config-'))
  for (const p of copied) cpSync(join(root, p), join(tree, p), { recursive: true })
  // A field main's portcullis.yaml lacks, as keepUpstream was on S-0006's branch.
  probe = `harnessConfigProbe: ${randomBytes(8).toString('hex')}`
  const file = join(tree, 'integration/config/authstar/portcullis.yaml')
  writeFileSync(file, readFileSync(file, 'utf8').replace(/\n*$/, '\n') + probe + '\n')
})

after(() => rmSync(tree, { recursive: true, force: true }))

// The config the dry run printed for <ns>/<svc>.
function printedConfig(out, ns, svc) {
  const start = out.indexOf(`--- bundle ${ns}/${svc}\n`)
  assert.notEqual(start, -1, `the dry run printed no bundle ${ns}/${svc}`)
  const header = `config/${ns}/${svc}.yaml:\n`
  const from = out.indexOf(header, start)
  const to = out.indexOf(`+ SyncBundle ${ns}/${svc} `, start)
  assert.ok(from !== -1 && from < to, `the dry run printed no config for ${ns}/${svc}`)
  return out.slice(from + header.length, to)
}

// The push's dry run for story namespace s-0000, from the temporary tree.
function pushDryRun() {
  const ns = 's-0000'
  const state = join(tree, 'state')
  mkdirSync(state, { recursive: true })
  writeFileSync(join(state, 'amqp-url'), 'amqp://test@rabbitmq.rabbitmq.svc.cluster.local:5672/s-0000\n')
  return execFileSync('node', [join(tree, 'scripts/kluster-signet-push.mjs')], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      PATH: process.env.PATH,
      KLUSTER_DRY_RUN: '1',
      FLAI_KLUSTER_NAMESPACE: ns,
      FLAI_KLUSTER_PREFIX: 's_0000_',
      FLAI_KLUSTER_STATE: state,
      TOWER_OPERATOR_TOKEN: 'test-tower-token',
      HERALD_OPERATOR_TOKEN: 'test-herald-token',
    },
  })
}

test("a story namespace's push carries the checkout's portcullis.yaml change", () => {
  assert.ok(printedConfig(pushDryRun(), 's-0000', 'portcullis').split('\n').includes(probe), 'the pushed portcullis config lacks the checkout\'s added field')
})

// I-0092: tower's provisioning writes portcullis's identity-hash key once, and
// the admin's identity is hashed with it. A push that writes the key again
// replaces it on every in-place redeploy, and the next login makes a second
// admin account with no grants.
test('the push writes no identity-hash key for portcullis (I-0092)', () => {
  const out = pushDryRun()
  const start = out.indexOf('--- bundle s-0000/portcullis\n')
  assert.notEqual(start, -1, 'the dry run printed no bundle s-0000/portcullis')
  const line = out.slice(start).split('\n')[1]
  assert.match(line, /^secrets: /, 'the dry run printed no secrets line for portcullis')
  const keys = line.slice('secrets: '.length).split(', ').filter((n) => /identity-hash-key/.test(n))
  assert.deepEqual(keys, [], `the push writes ${keys.join(', ')}, which tower's provisioning owns (I-0092)`)
})

test("a teardown still deletes the identity-hash key tower's provisioning wrote (I-0092)", () => {
  const out = execFileSync('node', [join(tree, 'scripts/kluster-signet-remove.mjs')], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      PATH: process.env.PATH,
      KLUSTER_DRY_RUN: '1',
      FLAI_KLUSTER_NAMESPACE: 's-0000',
      FLAI_KLUSTER_PREFIX: 's_0000_',
    },
  })
  assert.ok(
    out.split('\n').includes('+ DeleteSecret s-0000/portcullis/tenant-acme-identity-hash-key-1'),
    'the teardown no longer deletes portcullis/tenant-acme-identity-hash-key-1',
  )
})

// Every file under dir, but node_modules.
function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === 'node_modules') return []
    const p = join(dir, name)
    return statSync(p).isDirectory() ? filesUnder(p) : [p]
  })
}

test('no harness script registers a git repository with signet', () => {
  const pattern = /signet\s+repo\s+(add|sync)\b|authstar-integration\.git/
  const found = []
  for (const dir of ['integration/scripts', 'scripts']) {
    for (const file of filesUnder(join(root, dir))) {
      // Scripts only: a README may name what the scripts no longer do.
      if (file === self || file.endsWith('.md')) continue
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          if (/^\s*(#|\/\/)/.test(line)) return
          if (pattern.test(line)) found.push(`${relative(root, file)}:${i + 1}`)
        })
    }
  }
  assert.deepEqual(found, [], 'a script registers or syncs a git repository with signet (I-0014)')
})

// I-0042: the push takes every secret from lib-secrets.sh, so a committed SOPS
// file under integration/ is one nothing reads, and its value drifts from the
// one that reaches the cluster.
test('no SOPS file is committed under integration/', () => {
  const found = filesUnder(join(root, 'integration'))
    .filter((file) => /(^|\/)\.sops\.yaml$/.test(file) || /^sops:\s*$/m.test(readFileSync(file, 'utf8')))
    .map((file) => relative(root, file))
  assert.deepEqual(found, [], 'a SOPS file is committed under integration/, which no harness script reads (I-0042)')
})

test('no harness script reads a SOPS file from the checkout', () => {
  const pattern = /\.sops\.yaml|secrets\/authstar\//
  const found = []
  for (const dir of ['integration/scripts', 'scripts']) {
    for (const file of filesUnder(join(root, dir))) {
      if (file === self || file.endsWith('.md')) continue
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          if (/^\s*(#|\/\/)/.test(line)) return
          if (pattern.test(line)) found.push(`${relative(root, file)}:${i + 1}`)
        })
    }
  }
  assert.deepEqual(found, [], 'a script reads .sops.yaml or secrets/authstar/ from the checkout (I-0042)')
})

// A loopback port nothing listens on: bound, then closed.
async function closedPort() {
  const server = createServer()
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  await new Promise((resolve) => server.close(resolve))
  return port
}

// The first command on PATH of those named that is missing, or none.
function missing(...commands) {
  return commands.find((c) => spawnSync('sh', ['-c', 'command -v "$1"', 'sh', c], { stdio: 'ignore' }).status !== 0)
}

// runStep runs body in bash under set -euo pipefail, with lib's step and
// trap_step_failure in place, and answers its exit status and stderr.
function runStep(lib, body, env) {
  const script = `set -euo pipefail\nsource "$1"\ntrap_step_failure\nstep "1/6: tenant provisioning"\n${body}\necho unreached >&2\n`
  const run = spawnSync('bash', ['-c', script, 'golden-path-probe', lib], {
    encoding: 'utf8',
    timeout: 20000,
    env: { PATH: process.env.PATH, ...env },
  })
  assert.equal(run.error, undefined, `bash did not run: ${run.error}`)
  return { status: run.status, stderr: run.stderr }
}

const lib = join(root, 'integration/scripts/lib.sh')
const noCurl = missing('bash', 'curl')

test('a curl that cannot connect inside a step ends in a FAIL line naming the step and exit code 7 (I-0032)', { skip: noCurl && `${noCurl} is not on PATH` }, async () => {
  const port = await closedPort()
  // As step 1 calls tower: a command substitution at the script's top level.
  const { status, stderr } = runStep(
    lib,
    `provision_response="$(curl -sk --max-time 5 "https://127.0.0.1:$PORT/tenants" -w '\\n%{http_code}')"`,
    { PORT: String(port) },
  )
  assert.equal(status, 7, `the run exited ${status}, not curl's 7; stderr:\n${stderr}`)
  const fails = stderr.split('\n').filter((l) => l.includes('FAIL:'))
  assert.equal(fails.length, 1, `want one FAIL line; stderr:\n${stderr}`)
  assert.match(fails[0], /FAIL: 1\/6: tenant provisioning: provision_response=.*curl .* exited 7 \(line \d+\)$/)
  assert.ok(!stderr.includes('unreached'), 'the run went on past the failed curl')
})

test('a failed curl inside a function logs its command as written, never a token it sends (I-0032)', { skip: noCurl && `${noCurl} is not on PATH` }, async () => {
  const port = await closedPort()
  const token = `probe-${randomBytes(12).toString('hex')}`
  const { status, stderr } = runStep(
    lib,
    `call_tower() { local out; out="$(curl -sk --max-time 5 -H "Authorization: Bearer \${TOKEN}" "https://127.0.0.1:$PORT/accounts")"; }\ncall_tower`,
    { PORT: String(port), TOKEN: token },
  )
  assert.equal(status, 7, `the run exited ${status}, not curl's 7; stderr:\n${stderr}`)
  const fails = stderr.split('\n').filter((l) => l.includes('FAIL:'))
  assert.equal(fails.length, 1, `want one FAIL line; stderr:\n${stderr}`)
  assert.match(fails[0], /FAIL: 1\/6: tenant provisioning: out=.*\$\{TOKEN\}.* exited 7 \(line \d+\)$/)
  assert.ok(!stderr.includes(token), 'the FAIL line printed the token')
  assert.ok(!stderr.includes('unreached'), 'the run went on past the failed curl')
})

test('scenario-golden-path.sh installs the step trap and names every step through step (I-0032)', () => {
  const lines = readFileSync(join(root, 'integration/scripts/scenario-golden-path.sh'), 'utf8').split('\n')
  const code = (l) => !/^\s*#/.test(l)
  const strict = lines.findIndex((l) => code(l) && /^\s*set -euo pipefail\b/.test(l))
  const trap = lines.findIndex((l) => code(l) && /^\s*trap_step_failure\s*$/.test(l))
  assert.notEqual(trap, -1, 'scenario-golden-path.sh does not call trap_step_failure')
  assert.ok(strict !== -1 && strict < trap, 'scenario-golden-path.sh calls trap_step_failure before set -euo pipefail')
  const headings = lines.flatMap((l, i) => (code(l) && /^\s*log\s+"step /.test(l) ? [`line ${i + 1}`] : []))
  assert.deepEqual(headings, [], 'a step heading is logged with log rather than step, so a failure in it names the step before')
  assert.ok(lines.some((l) => /^step "1\/6: /.test(l)), 'scenario-golden-path.sh names no step 1/6 through step')
})

// The harness's WebSocket echo upstream (S-0058, integration/scripts/ws-echo-upstream.mjs):
// it accepts a handshake only with an internal JWT that verifies against the tenant's JWKS,
// as portcullis's sign_internal mints it, and echoes frames after it.
const wsEcho = await import(pathToFileURL(join(root, 'integration/scripts/ws-echo-upstream.mjs')).href)

const wsKeys = generateKeyPairSync('ec', { namedCurve: 'P-256' })
const wsJwks = [{ ...wsKeys.publicKey.export({ format: 'jwk' }), kid: 'acme-internal-1', use: 'sig', alg: 'ES256' }]

// internalToken signs a token shaped as jwt/internal.rs's sign_internal makes it.
function internalToken({ kid = 'acme-internal-1', tenant = 'acme', exp = Math.floor(Date.now() / 1000) + 60, key = wsKeys.privateKey } = {}) {
  const enc = (v) => Buffer.from(JSON.stringify(v)).toString('base64url')
  const signed = `${enc({ typ: 'JWT', alg: 'ES256', kid, tenant })}.${enc({ sub: 'admin@example.com', enrichmentStatus: 'ok', iat: exp - 60, exp })}`
  const sig = cryptoSign('sha256', Buffer.from(signed), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')
  return `${signed}.${sig}`
}

test('ws-echo accepts an internal JWT that verifies against the tenant JWKS', () => {
  const result = wsEcho.verifyToken(internalToken(), wsJwks, { tenant: 'acme' })
  assert.equal(result.ok, true)
  assert.equal(result.claims.sub, 'admin@example.com')
  assert.equal(result.header.tenant, 'acme')
})

test('ws-echo refuses a bad signature, an unknown kid, a wrong tenant, an expired token, and no token', () => {
  const other = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey
  const cases = [
    [internalToken({ key: other }), 'signature'],
    [internalToken({ kid: 'nobody' }), 'unknown-kid'],
    [internalToken({ tenant: 'globex' }), 'tenant'],
    [internalToken({ exp: Math.floor(Date.now() / 1000) - 1 }), 'expired'],
    [wsEcho.bearerToken(undefined), 'no-token'],
    [wsEcho.bearerToken('Basic abc'), 'no-token'],
    ['not.a-token', 'malformed'],
  ]
  for (const [token, reason] of cases) {
    assert.deepEqual(wsEcho.verifyToken(token, wsJwks, { tenant: 'acme' }), { ok: false, reason })
  }
})

test('ws-echo decodes a masked client frame of each length form and encodes one back', () => {
  for (const size of [5, 300, 70000]) {
    const payload = randomBytes(size)
    const frame = wsEcho.encodeFrame(wsEcho.OP.binary, payload, randomBytes(4))
    assert.equal(wsEcho.decodeFrame(frame.subarray(0, frame.length - 1)), null)
    const decoded = wsEcho.decodeFrame(frame)
    assert.equal(decoded.masked, true)
    assert.equal(decoded.opcode, wsEcho.OP.binary)
    assert.equal(decoded.length, frame.length)
    assert.deepEqual(decoded.payload, payload)
  }
  assert.deepEqual(wsEcho.decodeFrame(wsEcho.encodeFrame(wsEcho.OP.text, 'hi')).payload, Buffer.from('hi'))
})

test('ws-echo completes a real handshake, says hello with the sub, echoes, and counts a refused one', async () => {
  const server = wsEcho.createEchoServer({ tenant: 'acme', loadKeys: async () => wsJwks, logger: () => {} })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  try {
    // handshake opens a raw connection and resolves the status line and the frames that follow.
    const handshake = (authorization, send) => new Promise((resolve, reject) => {
      const socket = connect(port, '127.0.0.1')
      let buf = Buffer.alloc(0)
      let status = null
      const frames = []
      socket.on('error', reject)
      socket.on('close', () => resolve({ status, frames }))
      socket.on('data', (chunk) => {
        buf = Buffer.concat([buf, chunk])
        if (status === null) {
          const end = buf.indexOf('\r\n\r\n')
          if (end < 0) return
          status = buf.subarray(0, buf.indexOf('\r\n')).toString()
          buf = buf.subarray(end + 4)
          if (status.includes(' 101 ')) socket.write(wsEcho.encodeFrame(wsEcho.OP.text, send, randomBytes(4)))
        }
        for (let f = wsEcho.decodeFrame(buf); f; f = wsEcho.decodeFrame(buf)) {
          buf = buf.subarray(f.length)
          frames.push(f.payload.toString())
          if (frames.length === 2) socket.end(wsEcho.encodeFrame(wsEcho.OP.close, '', randomBytes(4)))
        }
      })
      socket.write(`GET / HTTP/1.1\r\nHost: ws.acme.authstar.app\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n` +
        `Sec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${randomBytes(16).toString('base64')}\r\n` +
        (authorization ? `Authorization: ${authorization}\r\n` : '') + '\r\n')
    })

    const good = await handshake(`Bearer ${internalToken()}`, 'ping-from-test')
    assert.match(good.status, / 101 /)
    assert.deepEqual(JSON.parse(good.frames[0]), { type: 'hello', sub: 'admin@example.com', tenant: 'acme' })
    assert.equal(good.frames[1], 'ping-from-test')

    const refused = await handshake(undefined, '')
    assert.match(refused.status, / 401 /)
    assert.deepEqual(refused.frames, [])

    const stats = await new Promise((resolve, reject) => {
      httpGet(`http://127.0.0.1:${port}/stats`, (res) => {
        let body = ''
        res.on('data', (c) => { body += c })
        res.on('end', () => resolve(JSON.parse(body)))
      }).on('error', reject)
    })
    assert.deepEqual(stats, { accepted: 1, refused: 1 })
  } finally {
    server.close()
  }
})

// Golden-path step 2b's client (S-0058, integration/scripts/ws-client.mjs), against ws-echo
// behind a stand-in for portcullis that, as the gate does for a good session, swaps the
// session cookie for the internal JWT as Authorization: Bearer and relays the bytes.
const wsClient = await import(pathToFileURL(join(root, 'integration/scripts/ws-client.mjs')).href)

async function echoBehindStandIn() {
  const echo = wsEcho.createEchoServer({ tenant: 'acme', loadKeys: async () => wsJwks, logger: () => {} })
  await new Promise((resolve) => echo.listen(0, '127.0.0.1', resolve))
  // Every socket either side holds, destroyed by close, so no half-open pair keeps the run alive.
  const sockets = new Set()
  const track = (s) => { sockets.add(s); s.on('close', () => sockets.delete(s)); return s }
  echo.on('upgrade', (_req, socket) => track(socket))
  const front = createServer((client) => {
    track(client)
    let head = Buffer.alloc(0)
    const onData = (chunk) => {
      head = Buffer.concat([head, chunk])
      const end = head.indexOf('\r\n\r\n')
      if (end < 0) return
      client.off('data', onData)
      const lines = head.subarray(0, end).toString('latin1').split('\r\n')
        .map((l) => l.replace(/^Cookie: jwt=(.*)$/i, 'Authorization: Bearer $1'))
      const upstream = track(connect(echo.address().port, '127.0.0.1'))
      upstream.on('error', () => client.destroy())
      client.on('error', () => upstream.destroy())
      upstream.write(Buffer.concat([Buffer.from(`${lines.join('\r\n')}\r\n\r\n`, 'latin1'), head.subarray(end + 4)]))
      client.pipe(upstream)
      upstream.pipe(client)
    }
    client.on('data', onData)
  })
  await new Promise((resolve) => front.listen(0, '127.0.0.1', resolve))
  return {
    echo,
    port: front.address().port,
    close: () => {
      for (const s of sockets) s.destroy()
      front.close()
      echo.close()
    },
  }
}

test('ws-client opens a WebSocket with the session, reads the hello with its sub, and checks the echo', async () => {
  const stand = await echoBehindStandIn()
  try {
    const opts = { port: stand.port, host: 'ws.acme.authstar.app', origin: 'https://acme.authstar.app', timeoutMs: 5000 }
    const opened = await wsClient.openAndEcho({ ...opts, sessionJwt: internalToken() })
    assert.deepEqual(opened, { status: 101, sub: 'admin@example.com', tenant: 'acme', echoed: true })
    await assert.rejects(wsClient.openAndEcho(opts), /expected 101 Switching Protocols, got "HTTP\/1\.1 401/)
    assert.deepEqual(await wsClient.expectRefused(opts), { status: 401, location: '' })
    await assert.rejects(wsClient.expectRefused({ ...opts, sessionJwt: internalToken() }), /expected the handshake refused, got 101/)
    assert.deepEqual(stand.echo.stats, { accepted: 2, refused: 2 })
  } finally {
    stand.close()
  }
})

test('ws-client as a command prints one JSON line and exits 0 when its expectation holds, 1 otherwise', async () => {
  const stand = await echoBehindStandIn()
  const client = join(root, 'integration/scripts/ws-client.mjs')
  // run is asynchronous, so this process's servers answer while the command runs.
  const run = (args, env = {}) => new Promise((resolve) => {
    execFile(process.execPath, [client, ...args], { env: { ...process.env, ...env }, timeout: 10000 }, (err, stdout, stderr) =>
      resolve({ code: err ? err.code : 0, stdout, stderr }))
  })
  try {
    const common = ['--port', String(stand.port), '--host', 'ws.acme.authstar.app', '--timeout-ms', '5000']
    const token = internalToken()
    const opened = await run(['open', ...common], { WS_SESSION_JWT: token })
    assert.equal(opened.code, 0, opened.stderr)
    assert.equal(JSON.parse(opened.stdout).sub, 'admin@example.com')
    assert.ok(!opened.stdout.includes(token) && !opened.stderr.includes(token), 'the client printed the session JWT')
    const refused = await run(['refuse', ...common])
    assert.equal(refused.code, 0, refused.stderr)
    assert.deepEqual(JSON.parse(refused.stdout), { status: 401, location: '' })
    const wrong = await run(['refuse', ...common], { WS_SESSION_JWT: token })
    assert.equal(wrong.code, 1)
    assert.match(wrong.stderr, /^ws-client: expected the handshake refused, got 101/)
  } finally {
    stand.close()
  }
})

test('ws-echo listens when run through a ConfigMap-style symlink, as manifests/18-ws-echo.yaml mounts it (S-0058)', () => {
  // A ConfigMap mounts each key as a symlink into a ..data folder. Node gives
  // the module its real path, so a main-module check on argv[1] as given never
  // matched there, and the pod exited 0 at once, crash-looping with no log.
  const dir = mkdtempSync(join(tmpdir(), 'ws-echo-cm-'))
  try {
    mkdirSync(join(dir, '..data'))
    cpSync(join(root, 'integration/scripts/ws-echo-upstream.mjs'), join(dir, '..data/ws-echo-upstream.mjs'))
    symlinkSync('..data/ws-echo-upstream.mjs', join(dir, 'ws-echo-upstream.mjs'))
    const run = spawnSync(process.execPath, [join(dir, 'ws-echo-upstream.mjs')], {
      env: { ...process.env, PORT: '0' },
      timeout: 2000,
      encoding: 'utf8',
    })
    // It is still listening when the timeout stops it; an exit of its own is the defect.
    assert.equal(run.error?.code, 'ETIMEDOUT', `ws-echo exited ${run.status} instead of listening: ${run.stderr}`)
    assert.match(run.stdout, /"msg":"ws echo listening"/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
