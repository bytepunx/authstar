---
id: ADR-0119
title: "The chart provisions no RabbitMQ vhost or users: they are an install prerequisite, which the hook checks before it writes any bundle"
status: accepted
date: 2026-12-02
supersedes: []
superseded_by: []
refines: [ADR-0012]
topics: [hook, rabbitmq, helm, release]
---

# ADR-0119 The chart provisions no RabbitMQ vhost or users: they are an install prerequisite, which the hook checks before it writes any bundle

## Context

[ADR-0012](0012-rabbitmq-user-provisioning-job.md) planned a post-install Job in the authstar chart that makes each service's RabbitMQ user through the Messaging Topology Operator's `User` and `Permission` CRDs, under a signet identity of its own, with a daily rotation CronJob. It was never built in this repository. The chart makes no RabbitMQ vhost or user today. kluster makes them with `rabbitmqctl` in `scripts/kluster-deploy.sh`, and with `rabbitmq-provisioner-bootstrap` outside this repository.

Five services read a `rabbitmqUrl` from their secrets and connect at startup: chronicle, herald, keep, lookout, and tower. When the vhost or a user is missing, the install succeeds and the service crash-loops on a refused connection, which tells the operator little.

Building ADR-0012's Job in the chart needs the Topology Operator's CRDs, which a consumer's cluster may not have, and a provisioner identity of its own in signet. S-0070 weighed it and left it out.

## Decision

The chart provisions no RabbitMQ vhost or users. They are a named prerequisite of an install, made by the operator before `helm install`:

- one vhost, shared by the five services, since they share the `authstar` and `analytics` exchanges
- one user per service that reads a `rabbitmqUrl`, with the permissions below on that vhost
- that user's URL, `amqp://<user>:<password>@<host>:<port>/<vhost>`, in `values.<service>.secrets.rabbitmqUrl`

The permissions each user needs follow from what the service declares, publishes, and consumes. Declaring an exchange or queue needs configure on it, publishing needs write on the exchange, binding needs write on the queue and read on the exchange, and consuming needs read on the queue.

| Service | Declares | Publishes to | Consumes from | Configure | Write | Read |
|---------|----------|--------------|---------------|-----------|-------|------|
| tower | exchange `authstar`; queues `tower.entitlement`, `tower.contact-purge-ack` | `authstar` | `tower.entitlement`, `tower.contact-purge-ack` | `^(authstar\|tower\..*)$` | `^(authstar\|tower\..*)$` | `^(authstar\|tower\..*)$` |
| keep | exchange `authstar`; queue `keep.role-reference` | `authstar` | `keep.role-reference` | `^(authstar\|keep\..*)$` | `^(authstar\|keep\..*)$` | `^(authstar\|keep\..*)$` |
| herald | exchange `authstar`; queues `herald.comms`, `herald.contact-lifecycle` | `authstar` | `herald.comms`, `herald.contact-lifecycle` | `^(authstar\|herald\..*)$` | `^(authstar\|herald\..*)$` | `^(authstar\|herald\..*)$` |
| lookout | exchange `analytics` | `analytics` | nothing | `^analytics$` | `^analytics$` | `^$` |
| chronicle | exchange `analytics`; queue `chronicle.analytics` | nothing | `chronicle.analytics` | `^(analytics\|chronicle\..*)$` | `^chronicle\..*$` | `^(analytics\|chronicle\..*)$` |

Sources: `tower/src/server.ts` (exchange and queues, lines 174 to 184), `keep/src/server.ts` (lines 132 and 163 to 165), `herald/src/server.ts` (line 196), `herald/src/lib/build-comms-consumer.ts` and `build-contact-lifecycle-consumer.ts`, `lookout/src/lib/amqp-publisher.ts`, and `chronicle/src/consumer/build-consumer.ts`. Each service asserts its own exchange and queues at startup, so each needs configure on them; a user without it is refused at its first assert. A service that gains a queue or exchange changes this table.

The chart's pre-install hook checks the prerequisite before it writes any bundle. With `hook.checks.rabbitmq` on, the default, it opens an AMQP connection with each of the five services' `rabbitmqUrl` and closes it. On the first that fails it fails the Job, and so the install, naming the service, the host, the vhost, and the broker's reason, never the password. A service of the five whose secrets hold no `rabbitmqUrl` is reported missing, not skipped. With every connection made it provisions the bundles as before. The check proves the user can log in to the vhost; it does not prove the permissions, which only the service's own asserts exercise.

This amends ADR-0012 and does not supersede it. Its post-install provisioning Job, the Topology Operator CRDs it writes, its signet identity, and its rotation CronJob are not built in this chart. They stay a possible later option of the chart, which a story can add, after which the hook's check still holds: it then finds the users the Job made.

## Consequences

- An install against a broker without the vhost, a user, or a URL fails in the hook, naming the service, before any service starts. No bundle is written.
- The operator makes and rotates the RabbitMQ users. Rotation is out of the chart until ADR-0012's Job is built.
- `hook.checks.rabbitmq: false` skips the check, for a broker the hook's pod cannot reach though the services can.
- kluster and the integration harness keep making their vhost and users themselves. The harness shares one user between herald and tower, and one between lookout and chronicle; the check accepts that, since it checks each URL, not that the users differ.

## Alternatives considered

- Build ADR-0012's Job in the chart: needs the Topology Operator's CRDs in the consumer's cluster and a provisioner identity in signet.
- Make the users from the hook with the broker's management API: needs an administrator credential for the broker in the chart's values, which the prerequisite keeps out.
- Leave the check out: the failure stays a crash-looping service with a connection error in its log.
