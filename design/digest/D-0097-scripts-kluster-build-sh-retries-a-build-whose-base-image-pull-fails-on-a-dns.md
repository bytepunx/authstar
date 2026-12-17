---
id: D-0097
title: scripts/kluster-build.sh retries a build whose base-image pull fails on a DNS lookup (no such host, Temporary failure in name resolution, server misbehaving), within KLUSTER_BUILD_ATTEMPTS, so a passing resolver outage no longer fails a kluster deploy (I-0053, fixed by S-0062)
kind: cause
sources: [I-0053, I-0052, S-0062, T-0258]
topics: [kluster, deployment, integration]
paths: [scripts/kluster-build.sh, scripts/test-kluster-build.sh, scripts/README.md, design/issues/I-0053-kluster-build-sh-does-not-retry-a-base-image-pull-that-fails-on-a-dns-lookup-no.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: [S-0119]
---

# D-0097 scripts/kluster-build.sh retries a build whose base-image pull fails on a DNS lookup (no such host, Temporary failure in name resolution, server misbehaving), within KLUSTER_BUILD_ATTEMPTS, so a passing resolver outage no longer fails a kluster deploy (I-0053, fixed by S-0062)

On 2026-11-28 two review deploys, S-0048's and S-0043's, failed at build-portcullis when Docker could not resolve `gcr.io`: "dial tcp: lookup gcr.io: no such host". `scripts/kluster-build.sh` logged "not a transient registry failure; not retrying", because its transient pattern (I-0026) listed no DNS failure. Minutes later `gcr.io` resolved. Two agents filed the same fault, I-0052 and I-0053; I-0052 was closed as I-0053's duplicate.

I-0053's recorded fix: "S-0062 (T-0258, 4a7ed87) added the resolver's failure lines (no such host, Temporary failure in name resolution, server misbehaving) to the transient pattern in scripts/kluster-build.sh, so a base-image pull that fails on a DNS lookup is retried within KLUSTER_BUILD_ATTEMPTS." The case "DNS lookup fails (no such host), then a pass" in `scripts/test-kluster-build.sh` reproduces it. `scripts/README.md` gives the attempts (default 3) and the delays (5 s, then doubled).

S-0062's narrative records the cost it accepted: "a real `no such host`, such as a mistyped registry, is now retried too: it costs at most the remaining attempts (5s then 10s by default)." So a build that still fails on `no such host` after its attempts names a registry that does not resolve, or an outage longer than the retries, not a flaky first lookup. Record an instance of I-0053 or a new issue for it, rather than file the fault a third time.

Source: I-0053, I-0052, S-0062, T-0258.
