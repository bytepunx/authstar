---
id: I-0110
title: "@bytepunx/authstar-core's jwksKeyProvider accepts an http:// JWKS URL, which the client contract's HTTPS-only rule forbids"
class: defect
status: closed
count: 1
cost: 5m
first_reported: 2026-12-16T07:06:53Z
last_reported: 2026-12-16T07:06:53Z
updated: 2026-12-18T00:32:52Z
---

# I-0110 @bytepunx/authstar-core's jwksKeyProvider accepts an http:// JWKS URL, which the client contract's HTTPS-only rule forbids

## Description
@bytepunx/authstar-core's jwksKeyProvider accepts an http:// JWKS URL, which the client contract's HTTPS-only rule forbids

## Instances

### 2026-12-16T07:06:53Z
Story: S-0127.
S-0127 wrote the client contract in clients/conformance/README.md: the JWKS key source is HTTPS only, refused when the source is made. The TypeScript core's jwksKeyProvider still accepts http://. S-0127 left it, since refusing it changes behaviour for a caller that passes an http URL, and noted it in clients/README.md § TypeScript. Remedy: refuse a non-https URL in jwksKeyProvider in a release that may break, or behind an option first, and add a test.

## Remediation

Story S-0138 remediates this issue, created from it at 2026-12-16T08:40:59Z.
Closed 2026-12-18T00:32:52Z: Fixed by S-0138 (T-0580, commit edfabec): `jwksKeyProvider` in `clients/typescript/core/src/key-providers.ts` now refuses a JWKS URL that is not `https://` when the provider is made, throwing `AuthstarJwtError` with reason `key-resolution-failed` before any fetch, as the contract's JWKS key source and the Rust crate's `JwksKeys::new` do. `key-providers.test.ts` reproduces the old acceptance and fails against main's provider. The commit is breaking for `core`, so release-please cuts `@bytepunx/authstar-core` 3.0.0.
