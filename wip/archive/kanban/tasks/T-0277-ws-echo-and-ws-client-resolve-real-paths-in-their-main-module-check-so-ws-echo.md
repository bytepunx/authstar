---
id: T-0277
type: task
nature: feature
title: ws-echo and ws-client resolve real paths in their main-module check, so ws-echo listens from its ConfigMap mount
status: done
parent: S-0058
owner: alex
created: 2026-11-28T23:09:03Z
updated: 2026-11-28T23:09:08Z
transitions:
  - to: ready
    at: 2026-11-28T23:09:03Z
    by: agent-S-0058
  - to: in-progress
    at: 2026-11-28T23:09:03Z
    by: agent-S-0058
  - to: done
    at: 2026-11-28T23:09:08Z
    by: agent-S-0058
stream: S-0058
tags: []
touches: [integration/scripts/ws-echo-upstream.mjs, integration/scripts/ws-client.mjs, scripts/harness-config.test.mjs]
usage:
  source: log
  seconds: 5
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 1
      output: 2
      cache_read: 126780
      cache_write: 546
      cost: 0.0491
---
# T-0277 ws-echo and ws-client resolve real paths in their main-module check, so ws-echo listens from its ConfigMap mount

## Work

S-0058's first kluster deploy failed: `deployment/ws-echo` crash-looped with no log line. A ConfigMap mounts each key as a symlink into a `..data` folder, and Node gives a module its real path, so `import.meta.url` never equalled `pathToFileURL(process.argv[1])` and the script exited 0 without listening. `isMain`, exported from `ws-echo-upstream.mjs` and used by `ws-client.mjs` too, compares the real paths. A harness-tier test runs ws-echo through a ConfigMap-style symlink and fails on the old script. Found by T-0275's deploy, which waits for this fix.

## Done when

- ws-echo listens when run through a symlink, shown by the harness tier's test, which fails on the old script
- The harness tier passes with `flai test` on the paths changed

## Notes
