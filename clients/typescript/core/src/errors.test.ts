// Each framework package bundles its own copy of core, so an AuthstarJwtError a key
// provider throws may come from another copy than the one that maps it (I-0111). A
// second import of errors.js under a query string is a second module instance, so its
// class is another copy's, branded as this one is. `PublishedAuthstarJwtError` stands
// for core 2.1.0's class, which carries no brand.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AuthstarJwtError, isAuthstarJwtError } from './errors.js'

type ErrorsModule = typeof import('./errors.js')

async function anotherCopy(): Promise<ErrorsModule> {
  const copy = (await import(new URL('./errors.js?another-copy', import.meta.url).href)) as ErrorsModule
  assert.notEqual(copy.AuthstarJwtError, AuthstarJwtError, 'expected a second copy of the class')
  return copy
}

class PublishedAuthstarJwtError extends Error {
  readonly reason: string

  constructor(reason: string, message: string) {
    super(message)
    this.name = 'AuthstarJwtError'
    this.reason = reason
  }
}

test('isAuthstarJwtError recognises an error of this copy', () => {
  assert.equal(isAuthstarJwtError(new AuthstarJwtError('expired', 'token has expired')), true)
})

test('isAuthstarJwtError and instanceof recognise an error of another branded copy', async () => {
  const copy = await anotherCopy()
  const err = new copy.AuthstarJwtError('key-resolution-failed', 'JWKS unreachable')
  assert.equal(isAuthstarJwtError(err), true)
  assert.ok(err instanceof AuthstarJwtError)
  assert.ok(new AuthstarJwtError('malformed', 'x') instanceof copy.AuthstarJwtError)
  assert.equal(copy.isAuthstarJwtError(new AuthstarJwtError('malformed', 'x')), true)
})

test('isAuthstarJwtError and instanceof recognise an unbranded copy by its name and reason', () => {
  const err = new PublishedAuthstarJwtError('key-resolution-failed', 'JWKS unreachable')
  assert.equal(isAuthstarJwtError(err), true)
  assert.ok(err instanceof AuthstarJwtError)
})

test('isAuthstarJwtError refuses what is not an AuthstarJwtError', () => {
  assert.equal(isAuthstarJwtError(new Error('boom')), false)
  assert.equal(isAuthstarJwtError(new PublishedAuthstarJwtError('not-a-reason', 'x')), false)
  assert.equal(isAuthstarJwtError({ name: 'AuthstarJwtError' }), false)
  assert.equal(isAuthstarJwtError({ [Symbol.for('@bytepunx/authstar-core/AuthstarJwtError')]: true, reason: 'nope' }), false)
  assert.equal(isAuthstarJwtError(null), false)
  assert.equal(isAuthstarJwtError(undefined), false)
  assert.equal(isAuthstarJwtError('AuthstarJwtError'), false)
  assert.ok(!(new Error('boom') instanceof AuthstarJwtError))
})

test('instanceof a subclass keeps the prototype-chain check', () => {
  class Narrower extends AuthstarJwtError {}
  assert.ok(new Narrower('expired', 'x') instanceof Narrower)
  assert.ok(new Narrower('expired', 'x') instanceof AuthstarJwtError)
  assert.ok(!(new AuthstarJwtError('expired', 'x') instanceof Narrower))
})
