---
id: S-0070
type: story
nature: feature
title: An install whose RabbitMQ vhost or service users are missing fails in the chart's hook, naming the service, before any service starts
status: done
parent: E-0007
owner: bytepunx
created: 2026-11-29T13:40:16Z
updated: 2026-12-02T20:30:09Z
transitions:
  - to: ready
    at: 2026-12-02T19:09:27Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-02T19:16:05Z
    by: agent-S-0070
  - to: review
    at: 2026-12-02T19:36:32Z
    by: agent-S-0070
  - to: done
    at: 2026-12-02T20:30:09Z
    by: bytepunx
tags: [hook]
topics: [release, helm, rabbitmq, node]
touches: [chart/hook/src/rabbitmq-check.ts, chart/hook/src/rabbitmq-check.test.ts, chart/hook/src/runner.ts, chart/hook/src/runner.test.ts, chart/hook/src/config.ts, chart/hook/package.json, chart/hook/package-lock.json, chart/templates/hook-configmap.yaml, chart/values.yaml, chart/README.md, design/adrs, design/adrs/README.md, chart/hook/src/config.test.ts, chart/hook/src/index.ts, design/system/overview.md, design/tech/tech-stack.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1240
  priced_by: harness
  turns:
    - day: 2026-12-02
      ceremony: 4
      hand_edits: 1
      work: 53
  models:
    - model: claude-opus-5-5
      input: 214
      output: 51648
      cache_read: 15996827
      cache_write: 268067
      cost: 6.2036
  strategic:
    - kind: orchestrator
      seconds: 70
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 40
          output: 255
          cache_read: 1187735
          cache_write: 161504
          cost: 1.4361
cost_of_delay:
  value: 41.38
  by: planner-E-0007
  at: 2026-11-29T13:43:49Z
forecast:
  duration: 1h
  delivery: 2026-12-03T02:17:00Z
  basis: "Its own forecast of 1h; 5th in the pull order with an in-progress limit of 2, behind S-0065, S-0066, S-0067, S-0068 and S-0069."
  by: flai
  at: 2026-12-02T19:02:51Z
finalized:
  by: bytepunx
  at: 2026-12-02T18:54:03Z
---
# S-0070 An install whose RabbitMQ vhost or service users are missing fails in the chart's hook, naming the service, before any service starts

## Goal

A consumer who installs the chart against a RabbitMQ that lacks the vhost or a service's user learns it from the install, which fails with the service and what is missing, not from tower, keep, herald, lookout, or chronicle crash-looping on a refused connection. The chart provisions no RabbitMQ users today: kluster makes the vhost and user with `rabbitmqctl` (`scripts/kluster-deploy.sh`) and a `rabbitmq-provisioner-bootstrap` outside this repository, and ADR-0012's provisioning Job was never built here.

## Acceptance criteria
- [x] The RabbitMQ vhost and one user per service that uses it, with the URL in that service's secrets, are a named prerequisite of the chart, recorded in an ADR that says how it amends ADR-0012's post-install provisioning Job
- [x] Before it writes any bundle, the hook opens an AMQP connection with each `rabbitmqUrl` in the services' secrets input and fails the Job on the first that is refused, naming the service, the host and vhost (never the password), and the broker's reason; with all connecting, it goes on as before
- [x] `chart/values.yaml` can turn the check off (`hook.checks.rabbitmq`), and a service whose secrets hold no `rabbitmqUrl` is reported as missing, not skipped
- [x] `chart/hook/src/rabbitmq-check.test.ts` covers every URL connecting, a refused login, an unknown vhost, an unreachable host, and a missing URL, and the `hook` test tier runs it
- [x] `chart/README.md` names the prerequisite, the users and permissions each service needs, and the check

## Tasks
- T-0302 An ADR makes the RabbitMQ vhost and per-service users a named prerequisite of the chart, amending ADR-0012's provisioning Job
- T-0303 chart/hook/src/rabbitmq-check.ts connects with each service's rabbitmqUrl and names the first refused, with its tests
- T-0304 The hook's config reads hook.checks.rabbitmq from the chart's values, on by default
- T-0305 The hook runs the RabbitMQ check before it writes any bundle, and stops the install on its failure
- T-0306 chart/README.md names the RabbitMQ prerequisite, each service's user and permissions, and the hook's check
- T-0323 design/system/overview.md and design/tech/tech-stack.md record ADR-0119 and the hook's amqplib

## Notes

- Services that read a `rabbitmqUrl` today: tower, keep, herald, lookout, chronicle (`integration/config/authstar/*.yaml`, `integration/scripts/lib-secrets.sh`).
- Building ADR-0012's provisioning Job in the chart was weighed and left out: it needs the Messaging Topology Operator's CRDs, which a consumer's cluster may not have, and a provisioner identity of its own in signet. A story can add it later as an option; this one makes the missing prerequisite loud.
- The ADR's file is named when it is written, so the story keeps the `design/adrs` folder touch; the folder is in `claims.shared`.

### Planning

Touches, each a file but one:

| Touch | Source | Why |
|-------|--------|-----|
| `chart/hook/src/rabbitmq-check.ts`, `chart/hook/src/rabbitmq-check.test.ts` | layout (criteria 2 to 4) | The check beside `provision.ts`, with its test |
| `chart/hook/src/runner.ts`, `chart/hook/src/runner.test.ts` | layout | Runs the check before the bundles |
| `chart/hook/src/config.ts` | layout | Reads the switch |
| `chart/hook/package.json`, `chart/hook/package-lock.json` | layout | An AMQP client (`amqplib`, which tower, keep, herald, lookout, and chronicle already use) |
| `chart/templates/hook-configmap.yaml`, `chart/values.yaml` | design (criterion 3) | `hook.checks.rabbitmq` |
| `chart/README.md` | design (criterion 5) | The prerequisite |
| `design/adrs`, `design/adrs/README.md` | design (criterion 1) | The amending ADR and its index row |

`design/adrs` stays a folder touch: `flai adr new` names the ADR's file when it writes it, so no task can name it now, and the folder is in `claims.shared`. `flai touches suggest` lists `design/system/overview.md` (4 of 19 commits) and keep's and web's files from unrelated commits; none is changed. No `after`: the check reads the services' secrets input the hook already loads, not S-0066's globals. S-0069 also changes `runner.ts`; a trial merge judges that, not an order.

Forecast: `flai forecast` gave 39m (154 s per unit of size over 5 done feature stories, size 15). Raised to 1h: a new dependency goes through `design/tech/npm.md`'s install-script approval, and the test needs a fake or containerised broker for four failure kinds. Delivery 2026-11-30T02:52:00Z is flai's, moved by the 21m added.

Cost of delay: `flai cod` gives 41.38 USD a week, this story's share (1h of 14h30m) of E-0007's 600 USD a week from the operator's 4h-a-week input. It stands.
