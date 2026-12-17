---
id: T-0580
type: task
nature: remediation
title: "jwksKeyProvider refuses a JWKS URL that is not https:// when it is made, with a test, and clients/README.md says so"
status: backlog
parent: S-0138
owner: bytepunx
created: 2026-12-16T08:44:08Z
updated: 2026-12-16T08:44:08Z
transitions: []
stream: S-0138
tags: [clients, typescript]
touches: [clients/typescript/core/src/key-providers.ts, clients/typescript/core/src/key-providers.test.ts, clients/README.md]
---
# T-0580 jwksKeyProvider refuses a JWKS URL that is not https:// when it is made, with a test, and clients/README.md says so

## Work

This task waits for nothing.

- In `clients/typescript/core/src/key-providers.ts`, make `jwksKeyProvider` check the parsed URL's protocol before it calls `createRemoteJWKSet`. When it is not `https:`, throw `AuthstarJwtError` with reason `key-resolution-failed` and a message naming the URL and asking for the tenant's `https://` JWKS URL. This is what `JwksKeys::new` in `clients/rust/src/jwks.rs` does, and what `clients/conformance/README.md` § The JWKS key source asks for. Add no option to turn the check off: the contract names none.
- Update the function's doc comment: it fetches over HTTPS and refuses any other scheme.
- In `clients/typescript/core/src/key-providers.test.ts`, add tests: an `http://` URL throws `key-resolution-failed` when the provider is made, before any fetch; an `https://` URL makes a provider.
- In `clients/README.md` § TypeScript, replace the paragraph saying `jwksKeyProvider` still accepts `http://` with one saying it refuses a URL that is not `https://`, as the contract asks.
- Mark the commit breaking for the `core` component: a `!` after the type and scope, and a `BREAKING CHANGE:` footer saying an `http://` JWKS URL is now refused. release-please then cuts `@bytepunx/authstar-core` 3.0.0. Leave `CHANGELOG.md` and the package's `version` to release-please, and leave the Fastify plugin's `^2.0.0` dependency as it is.

## Done when

- `jwksKeyProvider('http://…')` throws `AuthstarJwtError` with reason `key-resolution-failed`, and a test shows it.
- `flai test clients/typescript/core/src/key-providers.ts` passes.
- `clients/README.md` no longer says `jwksKeyProvider` accepts `http://`.
- The commit is marked breaking for `core`.

## Notes
