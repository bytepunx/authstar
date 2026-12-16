// Runs every vector of clients/conformance, the contract every authstar client keeps,
// minted by portcullis's own sign_internal (clients/conformance/README.md). Each vector is
// verified at its own time, never the clock, against the tenant it names, and its claims
// or its reason compared as the README says.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import type { JSONWebKeySet } from 'jose'
import { staticKeyProvider } from './key-providers.js'
import { verifyInternalJwt } from './verify.js'
import { AuthstarJwtError } from './errors.js'
import type { InternalClaims } from './types.js'

interface Vector {
  name: string
  description: string
  token: string
  at: number
  tenant: string
  claims?: Record<string, unknown>
  reason?: string
}

// Both src/ and dist/ sit three levels below clients/, so the path holds for either.
const conformance = new URL('../../../conformance/', import.meta.url)
const jwks = JSON.parse(readFileSync(new URL('jwks.json', conformance), 'utf8')) as JSONWebKeySet
const { vectors } = JSON.parse(readFileSync(new URL('vectors.json', conformance), 'utf8')) as { vectors: Vector[] }
const getKey = staticKeyProvider(jwks)

// The README's comparison form: every contract claim by portcullis's name, an absent
// optional as null.
function asContractClaims(claims: InternalClaims): Record<string, unknown> {
  return {
    sub: claims.sub,
    idp: claims.idp,
    identityHash: claims.identityHash,
    tenant: claims.tenant,
    enrichmentStatus: claims.enrichmentStatus,
    accountId: claims.accountId ?? null,
    organizationMemberships: claims.organizationMemberships,
    roles: claims.roles,
    permissions: claims.permissions,
    usage: claims.usage ?? null,
    isNewAccount: claims.isNewAccount ?? null,
    apiKeyId: claims.apiKeyId ?? null,
    iat: claims.iat,
    exp: claims.exp,
  }
}

test('the conformance vectors are read', () => {
  assert.ok(vectors.length > 0, 'clients/conformance/vectors.json holds no vectors')
})

for (const vector of vectors) {
  test(`conformance: ${vector.name}`, async () => {
    const verifying = verifyInternalJwt(vector.token, getKey, {
      currentDate: new Date(vector.at * 1000),
      expectedTenant: vector.tenant,
    })
    if (vector.reason !== undefined) {
      await assert.rejects(verifying, (err: unknown) => {
        assert.ok(err instanceof AuthstarJwtError, `expected an AuthstarJwtError, got ${String(err)}`)
        assert.equal(err.reason, vector.reason, `${vector.description}: ${err.message}`)
        return true
      })
      return
    }
    assert.deepEqual(asContractClaims(await verifying), vector.claims, vector.description)
  })
}
