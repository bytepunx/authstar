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
// Run: node --test scripts/harness-config.test.mjs
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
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
