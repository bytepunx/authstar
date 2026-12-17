---
id: D-0188
title: "A client whose JWT library reads only the system clock checks exp itself (exp + 5 < now) so it can verify at a conformance vector's at, as authstar-client's verify_internal_jwt_at does beside jsonwebtoken"
kind: decision
sources: [S-0127, T-0518]
topics: [authstar-client, rust, jwt, clients, testing]
paths: [clients/rust/src/verify.rs, clients/rust/tests/conformance.rs, clients/conformance/README.md]
date: 2026-12-16
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0188 A client whose JWT library reads only the system clock checks exp itself (exp + 5 < now) so it can verify at a conformance vector's at, as authstar-client's verify_internal_jwt_at does beside jsonwebtoken

S-0127 made every client pass the conformance vectors in `clients/conformance/vectors.json`. Each vector gives `at`, the time to verify at in Unix seconds, and its tokens expired long ago by the clock, so a client must verify at a given time. Rust's `jsonwebtoken` reads only its own clock for `exp`.

S-0127's narrative's Decisions, for T-0518: "verify_internal_jwt_at(token, keys, tenant, SystemTime) beside the unchanged verify_internal_jwt; the crate checks exp itself (exp + 5 < now) because jsonwebtoken reads only its own clock. The drift guard requires every minted claim to be carried with a value by some vector."

So `authstar-client` turns off the library's `exp` check and refuses a token as `expired` once `exp + 5` is before the time it verifies at, the contract's 5 seconds of leeway (`clients/conformance/README.md` § The token). The TypeScript core takes the time as `currentDate` instead, since `jose` accepts one. A new client whose JWT library cannot be given a time does the same as the Rust crate, keeping the default verify at the clock unchanged beside it. S-0131 extends the same crate, and S-0132 to S-0137 add the Go, Python, Java, .NET, Ruby, and Elixir clients.

Source: S-0127 (`wip/archive/agents/S-0127.md` § Decisions), T-0518.
