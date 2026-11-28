// Regression test for I-0014: a checkout's change to the harness's signet
// config reaches its bundle, both as a story namespace's deploy pushes it
// (scripts/kluster-signet.sh) and as integration/scripts/provision.sh pushes
// the default namespace (push_bundles in integration/scripts/lib.sh), and no
// harness script registers a git repository with signet again. Also guards
// I-0042: no SOPS file is committed under integration/, and no harness script
// reads one.
//
// It copies what the push reads into a temporary tree laid out like the
// repository, adds a field the checkout's portcullis.yaml lacks, and runs the
// push with KLUSTER_DRY_RUN=1, which prints each bundle's config and secret
// names, never a secret's value, and touches no cluster and no network.
//
// It also reproduces I-0032: a curl that cannot connect inside a golden-path
// step, run under integration/scripts/lib.sh's trap_step_failure, ends in a
// FAIL line naming the step and curl's exit code, where the scenario used to
// exit with no FAIL line at all. It runs curl against a closed port on the
// loopback, and checks that scenario-golden-path.sh installs the trap.
// Run: node --test scripts/harness-config.test.mjs
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { createServer } from 'node:net'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const self = fileURLToPath(import.meta.url)

// What the push and push_bundles read, relative to the repository's root.
const copied = [
  'scripts/kluster-signet-push.mjs',
  'integration/config/authstar',
  'integration/scripts/lib.sh',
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

test("a story namespace's push carries the checkout's portcullis.yaml change", () => {
  const ns = 's-0000'
  const state = join(tree, 'state')
  mkdirSync(state, { recursive: true })
  writeFileSync(join(state, 'amqp-url'), 'amqp://test@rabbitmq.rabbitmq.svc.cluster.local:5672/s-0000\n')
  const out = execFileSync('node', [join(tree, 'scripts/kluster-signet-push.mjs')], {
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
  assert.ok(printedConfig(out, ns, 'portcullis').split('\n').includes(probe), 'the pushed portcullis config lacks the checkout\'s added field')
})

test("provision.sh's push carries the checkout's portcullis.yaml as it stands", () => {
  const out = execFileSync(
    'bash',
    ['-c', 'source "$1"; push_bundles localhost:8444 /nonexistent', 'harness-config', join(tree, 'integration/scripts/lib.sh')],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: process.env.PATH, KLUSTER_DRY_RUN: '1' } },
  )
  const config = printedConfig(out, 'authstar', 'portcullis')
  assert.ok(config.split('\n').includes(probe), 'the pushed portcullis config lacks the checkout\'s added field')
  assert.equal(config, readFileSync(join(tree, 'integration/config/authstar/portcullis.yaml'), 'utf8'))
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
