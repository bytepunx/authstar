import { describe, it, expect } from 'vitest'
import { resolveProvisioningConfig } from '../../src/lib/signet-bundle-config.js'

// ADR 0102 / Story 016: tower is always in Signet-Configured Mode (its
// bootstrap coordinates -- SIGNET_ADDR/SIGNET_NAMESPACE/SIGNET_TRUST_DOMAIN
// -- are `requireEnv`'d unconditionally in server.ts, no Env-Only Mode
// exists for tower). A field resolveProvisioningConfig expects that's
// missing from the fetched bundle must fail startup naming the exact
// missing field/secret -- never a silent `?? false` / `?? ''` / `?? {...}`
// hardcoded literal, and never an env-var fallback.
//
// ADR 0103 / Story 017 removed this file's other resident,
// resolveSignetAdminToken (and its tests below) -- tower no longer resolves
// a signetAdminToken secret at all. See signet-admin.spec.ts for coverage
// of the SPIFFE-mTLS dial path that replaced it.

const validProvisioning = {
  selfServiceEnabled: true,
  defaultProvider: {
    name: 'acme-oidc',
    clientId: 'client-abc',
    discoveryUrl: 'https://idp.example.test/.well-known/openid-configuration',
    scope: ['openid', 'email'],
  },
  adminUpstreamBase: 'http://web.other-ns.svc.cluster.local:3000',
}

const validSecrets: Record<string, string> = {
  operatorToken: 'op-tok',
  'default-provider-client-secret': 'provider-secret',
}

describe('resolveProvisioningConfig', () => {
  it('returns the expected config object for full valid input', () => {
    const result = resolveProvisioningConfig({ provisioning: validProvisioning }, validSecrets)
    expect(result).toEqual({
      selfServiceEnabled: true,
      operatorToken: 'op-tok',
      defaultProvider: validProvisioning.defaultProvider,
      defaultProviderClientSecret: 'provider-secret',
      adminUpstreamBase: 'http://web.other-ns.svc.cluster.local:3000',
    })
  })

  it('throws naming "provisioning" when the whole block is missing from the bundle', () => {
    expect(() => resolveProvisioningConfig({}, validSecrets)).toThrow(/provisioning/)
  })

  it('throws naming "selfServiceEnabled" when it is missing', () => {
    const { selfServiceEnabled: _drop, ...rest } = validProvisioning
    expect(() => resolveProvisioningConfig({ provisioning: rest }, validSecrets)).toThrow(/selfServiceEnabled/)
  })

  it('accepts an explicit false selfServiceEnabled as valid, not "missing"', () => {
    const result = resolveProvisioningConfig(
      { provisioning: { ...validProvisioning, selfServiceEnabled: false } },
      validSecrets,
    )
    expect(result.selfServiceEnabled).toBe(false)
  })

  it('throws naming "operatorToken" when the secret is missing', () => {
    const { operatorToken: _drop, ...secretsWithoutOperatorToken } = validSecrets
    expect(() => resolveProvisioningConfig({ provisioning: validProvisioning }, secretsWithoutOperatorToken))
      .toThrow(/operatorToken/)
  })

  it('throws naming "defaultProvider" when it is missing', () => {
    const { defaultProvider: _drop, ...rest } = validProvisioning
    expect(() => resolveProvisioningConfig({ provisioning: rest }, validSecrets)).toThrow(/defaultProvider/)
  })

  it('names the specific missing sub-field(s) when defaultProvider is present but incomplete', () => {
    const incomplete = {
      ...validProvisioning,
      defaultProvider: { name: 'acme-oidc', clientId: '', discoveryUrl: 'https://idp.example.test', scope: [] as string[] },
    }
    expect(() => resolveProvisioningConfig({ provisioning: incomplete }, validSecrets))
      .toThrow(/defaultProvider\.clientId/)
  })

  it('names multiple missing sub-fields together when more than one is absent', () => {
    const incomplete = {
      ...validProvisioning,
      defaultProvider: { name: '', clientId: '', discoveryUrl: 'https://idp.example.test', scope: ['openid'] },
    }
    try {
      resolveProvisioningConfig({ provisioning: incomplete }, validSecrets)
      expect.unreachable()
    } catch (err) {
      expect((err as Error).message).toMatch(/defaultProvider\.name/)
      expect((err as Error).message).toMatch(/defaultProvider\.clientId/)
    }
  })

  it('throws naming "default-provider-client-secret" when that secret is missing', () => {
    const { 'default-provider-client-secret': _drop, ...secretsWithoutClientSecret } = validSecrets
    expect(() => resolveProvisioningConfig({ provisioning: validProvisioning }, secretsWithoutClientSecret))
      .toThrow(/default-provider-client-secret/)
  })

  // I-0073: the `_admin` upstream is configuration, never a literal host.
  it('throws naming "provisioning.adminUpstreamBase" when it is missing', () => {
    const { adminUpstreamBase: _drop, ...rest } = validProvisioning
    expect(() => resolveProvisioningConfig({ provisioning: rest }, validSecrets))
      .toThrow(/provisioning\.adminUpstreamBase/)
  })

  it('throws naming "provisioning.adminUpstreamBase" when it is empty', () => {
    expect(() => resolveProvisioningConfig(
      { provisioning: { ...validProvisioning, adminUpstreamBase: '' } },
      validSecrets,
    )).toThrow(/provisioning\.adminUpstreamBase/)
  })
})
