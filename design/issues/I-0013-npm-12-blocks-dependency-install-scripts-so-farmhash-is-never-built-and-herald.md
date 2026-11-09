---
id: I-0013
title: npm 12 blocks dependency install scripts, so farmhash is never built and herald's and keep's tests fail after make install
class: blocker
status: open
count: 1
cost: 20m
first_reported: 2026-11-09T07:03:53Z
last_reported: 2026-11-09T07:03:53Z
updated: 2026-11-09T07:03:53Z
---

# I-0013 npm 12 blocks dependency install scripts, so farmhash is never built and herald's and keep's tests fail after make install

## Description
npm 12 blocks dependency install scripts, so farmhash is never built and herald's and keep's tests fail after make install

## Instances

### 2026-11-09T07:03:53Z
Story: S-0008.
On 2026-11-06 `make install` in S-0008's worktree built every native module, and the close-out's test tier passed. On 2026-11-09 the host's npm is 12.2.2 (node 24.21.0). That npm blocks a dependency's install scripts unless the project's `allowScripts` covers them. `make install` then exits 0 but warns that scripts are blocked in every npm project except clients/typescript: farmhash (herald, keep), esbuild, protobufjs, cpu-features, and ssh2. herald's suites now fail with `Cannot find module './build/Debug/farmhash.node'`. keep uses farmhash too. So `flai test` and every story's close-out stop at the test tier after any reinstall. `npm rebuild` is blocked the same way. No project's package.json has `allowScripts`. `npm install-scripts approve <pkg>` records an approval per project; a dry run in keep would add farmhash@3.3.1 and farmhash@5.0.1. The agent did not run the blocked scripts by hand, because that would bypass npm's supply-chain check.

## Remediation
