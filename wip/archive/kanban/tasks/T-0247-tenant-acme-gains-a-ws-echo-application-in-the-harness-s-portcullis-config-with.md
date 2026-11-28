---
id: T-0247
type: task
nature: feature
title: Tenant acme gains a ws-echo application in the harness's portcullis config, with its host and cors.origin
status: done
parent: S-0058
owner: bytepunx
created: 2026-11-28T04:47:50Z
updated: 2026-11-28T22:15:33Z
transitions:
  - to: ready
    at: 2026-11-28T22:10:07Z
    by: agent-S-0058
  - to: in-progress
    at: 2026-11-28T22:10:07Z
    by: agent-S-0058
  - to: done
    at: 2026-11-28T22:15:33Z
    by: agent-S-0058
stream: S-0058
tags: [portcullis, integration]
touches: [integration/config/authstar/portcullis.yaml]
usage:
  source: log
  seconds: 326
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 9
      output: 61
      cache_read: 575875
      cache_write: 18029
      cost: 0.2291
---
# T-0247 Tenant acme gains a ws-echo application in the harness's portcullis config, with its host and cors.origin

## Work

In `integration/config/authstar/portcullis.yaml`, add an application `wsecho` to tenant `acme` with host `ws.acme.authstar.app`, its `server.publicUrl`, an upstream at the `ws-echo` Service, `cors.origin: https://acme.authstar.app`, and the `dex` provider, shaped like the `chronicle` entry. Setting acme's domain makes tower patch portcullis's config for acme (D-0041, TH-0047); check that the patch keeps the new application, as it keeps chronicle's, and follow the workaround the golden path uses if it does not.

This task waits for none: it is the first layer.

## Done when

- The harness tier's config test accepts the file
- A provisioned namespace's portcullis bundle holds the `wsecho` application after step 1's domain patch, shown in the task's Notes

## Notes
