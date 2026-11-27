---
id: I-0013
title: npm 12 blocks dependency install scripts, so farmhash is never built and herald's and keep's tests fail after make install
class: blocker
status: closed
count: 2
cost: 18m
first_reported: 2026-11-09T07:03:53Z
last_reported: 2026-11-09T07:42:37Z
updated: 2026-11-27T23:36:42Z
---

# I-0013 npm 12 blocks dependency install scripts, so farmhash is never built and herald's and keep's tests fail after make install

## Description
npm 12 blocks dependency install scripts, so farmhash is never built and herald's and keep's tests fail after make install

## Instances

### 2026-11-09T07:03:53Z
Story: S-0008.
On 2026-11-06 `make install` in S-0008's worktree built every native module, and the close-out's test tier passed. On 2026-11-09 the host's npm is 12.2.2 (node 24.21.0). That npm blocks a dependency's install scripts unless the project's `allowScripts` covers them. `make install` then exits 0 but warns that scripts are blocked in every npm project except clients/typescript: farmhash (herald, keep), esbuild, protobufjs, cpu-features, and ssh2. herald's suites now fail with `Cannot find module './build/Debug/farmhash.node'`. keep uses farmhash too. So `flai test` and every story's close-out stop at the test tier after any reinstall. `npm rebuild` is blocked the same way. No project's package.json has `allowScripts`. `npm install-scripts approve <pkg>` records an approval per project; a dry run in keep would add farmhash@3.3.1 and farmhash@5.0.1. The agent did not run the blocked scripts by hand, because that would bypass npm's supply-chain check.

### 2026-11-09T07:42:37Z
Story: S-0008.
The fix suggested on TH-0030, `npm install-scripts approve farmhash esbuild protobufjs` in every project, fails. npm 12.2.2 answers `ENOMATCH No installed packages match: farmhash` in a project that does not install every package named. Only herald and keep install farmhash, and it is the only blocked script the tests need: chart/hook, chronicle, and clients passed with esbuild and protobufjs still blocked. Also, `npm install-scripts approve … --dry-run` is not a dry run. In keep it wrote `allowScripts` entries to `package.json`: farmhash@3.3.1, farmhash@5.0.1, esbuild@0.28.1, and protobufjs@7.6.5. S-0008 reverted that write. Working command: `npm install-scripts approve farmhash`, run in herald and in keep only.

## Remediation
Closed 2026-11-27T23:36:42Z: Duplicate of I-0016, closed on main by S-0021: S-0020's allowScripts approvals of farmhash in herald and keep fixed the cause, and scripts/check-install-scripts.sh fails make install on a recurrence (TH-0030).
