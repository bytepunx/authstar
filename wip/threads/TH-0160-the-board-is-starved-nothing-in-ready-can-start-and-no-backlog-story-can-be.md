---
id: TH-0160
title: "The board is starved: nothing in ready can start and no backlog story can be promoted"
anchor:
  path: wip/kanban/board.md
status: resolved
participants: [flai serve]
created: 2026-12-06T05:54:06Z
updated: 2026-12-06T07:37:48Z
---

# TH-0160 The board is starved: nothing in ready can start and no backlog story can be promoted

On wip/kanban/board.md.

## Entries

### 2026-12-06T05:54:06Z flai serve
No story in ready can start, no backlog story can be promoted, and 1 in-progress lane stands idle. flai serve adds an entry here when the list below changes, at most once every 15 minutes, and resolves this thread once a story has been able to start, or be promoted, for 15 minutes.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0079 flai kluster deploy reads kluster.components from main's manifest, so a story that adds a component cannot build or load it before acceptance: a draft; finalize it. It waits on TH-0146 Where I-0072's fix lives: in flai (system-flow) or in authstar's deploy script.
- S-0081 Herald crash-loops at boot after its signet-coordinated restart: consequent's dispatch throws reading 'actor' of null in seedBuiltInTemplates, so golden-path step 5's restart wait times out: a draft; finalize it. It waits on TH-0155 Plan for S-0081: give herald tower's pg pool, and retry its boot store and seeding within a bound.
- S-0082 Portcullis's answers_502_when_the_upstream_is_unreachable reuses a freed port, so another test's listener can take it and the test gets 404: a draft; finalize it.
- S-0083 Portcullis begins no signet-coordinated restart after tower's identity-hash rotation changes its bundle: a draft; finalize it. It waits on TH-0158 Plan for S-0083: name I-0061's cause live, then fix it and require portcullis's restart in golden-path step 6b.
- S-0084 chronicle and portcullis still exit their containers on a signet restart, so the kubelet can back off a second one within minutes: a draft; finalize it. It waits on TH-0156 Plan for S-0084: give chronicle and portcullis ADR-0117's restart supervisor.
- S-0085 portcullis's answers_502_when_the_upstream_is_unreachable can get 404: the port it frees can be taken by a parallel test's server: a draft; finalize it. It waits on TH-0151 Plan for S-0085: a shared helper holds a refused port for portcullis's three unreachable-upstream tests.
- S-0086 keep's slow-request-log spec fails under host load: a /fast request crosses its 50 ms threshold and is logged as slow: a draft; finalize it. It waits on TH-0149 Plan for S-0086: judge keep's fast slow-request case on a fake clock, then close I-0066.
- S-0087 Herald's RabbitMQ integration spec failed once at main and passed six runs after: a draft; finalize it. It waits on TH-0152 Plan for S-0087: reproduce herald's RabbitMQ setup failure, then make the spec wait until the broker takes a handshake.
- S-0088 Chart 0.1.0's default images for portcullis, steward, web, and the hook cannot be pulled from Docker Hub, so the published chart does not install: a draft; finalize it. It waits on TH-0157 Plan for S-0088: make the chart release's image guard run, publish the three missing images, open the hook's repository.
- S-0089 After the k3d API port moves, flai kluster deploy's flai-agent ServiceAccount step uses the stale kept kubeconfig and fails a deploy that passed: a draft; finalize it. It waits on TH-0150 Where I-0074's fix lives: flai heals its own kept kubeconfig, or authstar's deploy script writes it.
- S-0090 The golden path's admin account in a long-lived namespace keeps the grants of its first login, so authstar's acme accounts held none and billing and analytics steps failed: a draft; finalize it. It waits on TH-0154 Plan for S-0090: the golden path tops up its admin's grants from the accepted first-admin invite.
- S-0091 Keep's and tower's signet write clients hold the workload SVID they fetched at startup, so after it expires every Stripe-config push or tenant-secret push fails with "bad certificate": a draft; finalize it. It waits on TH-0153 Plan for S-0091: keep, tower, and herald dial their signet GitOps writes per write.
- S-0092 With two kluster agent namespaces held by other stories, a story cannot deploy before review: a draft; finalize it.
- S-0093 flai test has no time limit, so a harness test that leaves a socket open holds the call until the MCP tool times out: a draft; finalize it.
- S-0094 A story's agent cannot write or remove a file under a .cargo folder in its worktree without an operator's approval: a draft; finalize it.
- S-0095 Keep's permission check does not compare the token's tenant with the route's tenantSlug: a draft; finalize it.
- S-0096 No test tier type-checks web or steward: scripts/test.sh runs vitest only, never svelte-check: a draft; finalize it.

### 2026-12-06T07:37:48Z flai serve
Resolved: Every in-progress lane is taken, so the board is no longer starved.
