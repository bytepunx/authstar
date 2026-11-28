---
id: D-0088
title: "A spec of a wrong-key RSA-OAEP unwrap accepts either error: Node fails it as an OAEP decoding error or as 'data too large for modulus', depending on the random keys"
kind: decision
sources: [S-0032, T-0199]
topics: [testing, tower, herald, node]
paths: [tower/spec/behavior/herald-payload-crypto.spec.ts, tower/src/lib/herald-payload-crypto.ts]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0088 A spec of a wrong-key RSA-OAEP unwrap accepts either error: Node fails it as an OAEP decoding error or as 'data too large for modulus', depending on the random keys

S-0032's T-0199 wrote a spec reproducing I-0027: herald unwrapping an invite's payload key with a key it does not hold (D-0050). The spec first expected only the OAEP decoding error the golden path logged, and failed on some runs.

S-0032's narrative records under Decisions: "Fixed T-0199's reproduction spec to accept either RSA unwrap error: a wrong-key unwrap fails as an OAEP decoding error or as 'data too large for modulus', depending on the random keys."

So a spec that unwraps with a wrong RSA key, generated per run, asserts that the unwrap fails, and matches either message, not one alone. A spec that matches one message is flaky.

Source: S-0032, T-0199.
